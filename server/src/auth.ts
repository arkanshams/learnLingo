import { createHash, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto'
import type { Db } from './db.ts'

// Each check needs 64 MB, so they run one at a time: the server has little memory to spare.
let queue: Promise<unknown> = Promise.resolve()
const derive = (password: string, salt: Buffer, length: number, o: ScryptOptions): Promise<Buffer> => {
  const result = queue.then(() => new Promise<Buffer>((ok, fail) =>
    scrypt(password.normalize('NFKC'), salt, length, { ...o, maxmem: 256 * 1024 * 1024 }, (e, k) => (e ? fail(e) : ok(k)))))
  queue = result.catch(() => {})
  return result
}

/** scrypt:N:r:p:salt:key. No "$", so it is safe in env files. */
export async function hashPassword(password: string, N = 65536): Promise<string> {
  const [r, p] = [8, 1]
  const salt = randomBytes(16)
  const key = await derive(password, salt, 32, { N, r, p })
  return ['scrypt', N, r, p, salt.toString('base64url'), key.toString('base64url')].join(':')
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, N, r, p, salt, key] = stored.split(':')
  if (kind !== 'scrypt' || !salt || !key) return false
  const expected = Buffer.from(key, 'base64url')
  const actual = await derive(password, Buffer.from(salt, 'base64url'), expected.length, { N: Number(N), r: Number(r), p: Number(p) })
  return timingSafeEqual(actual, expected)
}

/** Counts hits per key in a sliding window. Kept in memory: a restart forgives everyone. */
export class Limiter {
  private readonly hits = new Map<string, number[]>()
  constructor(private readonly max: number, private readonly windowMs: number, private readonly now = Date.now) {}

  /** Records a hit; returns the seconds to wait if the key is over the limit, else 0. */
  take(key: string): number {
    const now = this.now()
    if (this.hits.size > 5000) for (const [k, l] of this.hits) if (l.at(-1)! <= now - this.windowMs) this.hits.delete(k)
    const list = (this.hits.get(key) ?? []).filter((t) => t > now - this.windowMs)
    if (list.length >= this.max) return Math.ceil((list[0]! + this.windowMs - now) / 1000)
    this.hits.set(key, [...list, now])
    return 0
  }

  clear(key: string): void {
    this.hits.delete(key)
  }
}

export const SESSION_DAYS = 30
const hashToken = (t: string) => createHash('sha256').update(t).digest('hex')

export class AdminSessions {
  constructor(private readonly db: Db) {}

  create(): string {
    this.db.prepare('DELETE FROM admin_sessions WHERE expires_at <= ?').run(Date.now())
    const token = randomBytes(32).toString('base64url')
    this.db.prepare('INSERT INTO admin_sessions VALUES (?, ?)').run(hashToken(token), Date.now() + SESSION_DAYS * 86_400_000)
    return token
  }

  valid(token: string | undefined): boolean {
    return token !== undefined
      && this.db.prepare('SELECT 1 FROM admin_sessions WHERE token_hash = ? AND expires_at > ?').get(hashToken(token), Date.now()) !== undefined
  }

  remove(token: string): void {
    this.db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashToken(token))
  }

  /** Changing the password signs every device out. */
  bindToPassword(passwordHash: string): void {
    const mark = hashToken(passwordHash)
    this.db.transaction(() => {
      const old = this.db.prepare("SELECT value FROM meta WHERE key = 'password_mark'").pluck().get()
      if (old === mark) return
      this.db.prepare('DELETE FROM admin_sessions').run()
      this.db.prepare("INSERT INTO meta VALUES ('password_mark', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(mark)
    })()
  }
}
