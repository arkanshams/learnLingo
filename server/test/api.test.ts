import type { ImportItem, SyncResponse } from '@learn-lingo/shared'
import type { FastifyInstance } from 'fastify'
import { beforeEach, describe, expect, it } from 'vitest'
import { buildApp } from '../src/app.ts'
import { hashPassword } from '../src/auth.ts'
import { migrate, openDb, type Db } from '../src/db.ts'
import type { Fetch } from '../src/pronunciation.ts'

const passwordHash = await hashPassword('correct horse', 1024)
let db: Db
let app: FastifyInstance
let cookie: string
let upstream: Fetch

const session = (number = 1) => ({ number, title: null, date: '2026-12-31' })
const create = (words: string[], meaningFa: string, separateFrom: string[] = []): ImportItem => ({ action: 'create', words, meaningFa, separateFrom })
const admin = (method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: object) =>
  app.inject({ method, url: `/api/admin${url}`, headers: { cookie }, ...(payload && { payload }) })
const sync = async (from?: Pick<SyncResponse, 'version' | 'epoch'>) =>
  (await app.inject(from ? `/api/sync?since=${from.version}&epoch=${from.epoch}` : '/api/sync')).json<SyncResponse>()
const importInto = async (number: number, ...items: ImportItem[]) => {
  const r = await admin('POST', '/import', { session: { create: session(number) }, items })
  expect(r.statusCode, r.body).toBe(201)
  return r.json<{ sessionId: string }>().sessionId
}

beforeEach(async () => {
  db = openDb(':memory:')
  upstream = async () => { throw new Error('no network in tests') }
  app = await buildApp({ db, passwordHash, fetch: ((...a) => upstream(...a)) as Fetch })
  const r = await app.inject({ method: 'POST', url: '/api/admin/login', payload: { password: 'correct horse' } })
  cookie = String(r.headers['set-cookie']).split(';')[0]!
})

describe('login', () => {
  const login = (password: string, ip = '10.0.0.1') =>
    app.inject({ method: 'POST', url: '/api/admin/login', payload: { password }, remoteAddress: ip })

  it('sets a protected cookie', async () => {
    const r = await login('correct horse')
    expect(r.statusCode).toBe(204)
    expect(r.headers['set-cookie']).toMatch(/HttpOnly/)
    expect(r.headers['set-cookie']).toMatch(/Secure/)
    expect(r.headers['set-cookie']).toMatch(/SameSite=Strict/)
  })

  it('blocks an address after five wrong tries, even with the right password', async () => {
    const tries = await Promise.all(Array.from({ length: 7 }, () => login('nope')))
    expect(tries.map((r) => r.statusCode).sort()).toEqual([401, 401, 401, 401, 401, 429, 429])
    expect((await login('correct horse')).statusCode).toBe(429)
    expect((await login('correct horse', '10.0.0.2')).statusCode).toBe(204)
  })

  it('believes X-Forwarded-For only from this machine', async () => {
    const spoof = (n: number, ip: string) => app.inject({
      method: 'POST', url: '/api/admin/login', payload: { password: 'nope' }, remoteAddress: ip, headers: { 'x-forwarded-for': `9.9.9.${n}` },
    })
    const outside = []
    for (let n = 0; n < 6; n++) outside.push((await spoof(n, '10.0.0.9')).statusCode)
    expect(outside.at(-1)).toBe(429)
    const proxied = []
    for (let n = 0; n < 6; n++) proxied.push((await spoof(n, '127.0.0.1')).statusCode)
    expect(proxied.at(-1)).toBe(401)
  })

  it('protects every admin route', async () => {
    const routes: ['GET' | 'POST' | 'PUT' | 'DELETE', string][] = [
      ['GET', '/me'], ['POST', '/logout'], ['POST', '/sessions'], ['PUT', '/sessions/x'], ['DELETE', '/sessions/x'],
      ['POST', '/import'], ['PUT', '/groups/x'], ['DELETE', '/groups/x'],
    ]
    for (const [method, url] of routes) {
      expect((await app.inject({ method, url: `/api/admin${url}` })).statusCode, url).toBe(401)
      expect((await app.inject({ method, url: `/api/admin${url}`, headers: { cookie: 'll_admin=fake' } })).statusCode, url).toBe(401)
    }
  })

  it('refuses form posts, which other sites could send', async () => {
    const r = await app.inject({ method: 'POST', url: '/api/admin/sessions', headers: { cookie, 'content-type': 'text/plain' }, payload: JSON.stringify(session()) })
    expect(r.statusCode).toBe(415)
  })

  it('ends the session on logout and on a new password', async () => {
    expect((await admin('GET', '/me')).statusCode).toBe(204)
    await buildApp({ db, passwordHash: 'scrypt:1:1:1:x:y' })
    expect((await admin('GET', '/me')).statusCode).toBe(401)
  })
})

describe('import', () => {
  it('saves a session with its groups in order', async () => {
    await importInto(3, create(['big', 'large'], 'بزرگ'), create(['give up'], 'تسلیم شدن'))
    const s = await sync()
    expect(s.sessions).toMatchObject([{ number: 3, title: null, date: '2026-12-31', color: 0 }])
    expect(s.groups.map((g) => [g.meaningFa, g.position])).toEqual([['بزرگ', 0], ['تسلیم شدن', 1]])
    expect(s.words.map((w) => w.text)).toEqual(['big', 'large', 'give up'])
  })

  it('saves nothing if one line is bad or already exists', async () => {
    await importInto(1, create(['big'], 'بزرگ'))
    const before = await sync()
    const bad = await admin('POST', '/import', { session: { create: session(2) }, items: [create(['new'], 'نو'), create(['x'], 'no persian')] })
    expect(bad.statusCode).toBe(400)
    const dup = await admin('POST', '/import', { session: { create: session(2) }, items: [create(['new'], 'نو'), create(['BIG', 'huge'], 'گنده')] })
    expect(dup.statusCode).toBe(409)
    expect(dup.json()).toEqual({ error: 'already-exists', detail: [{ item: 1, groupIds: [before.groups[0]!.id] }] })
    expect(await sync()).toEqual(before)
  })

  it('can keep a repeated word apart, or merge it without changing ids', async () => {
    await importInto(1, create(['mad', 'angry'], 'عصبانی'))
    const old = await sync()
    const target = old.groups[0]!.id
    await importInto(2, create(['mad', 'crazy'], 'دیوانه', [target]))
    const r = await admin('POST', '/import', {
      session: { id: old.sessions[0]!.id },
      items: [{ action: 'merge', groupId: target, words: ['Mad', 'furious'], meaningFa: 'عصبانی، خشمگین' }],
    })
    expect(r.statusCode).toBe(201)
    const now = await sync()
    expect(now.groups).toHaveLength(2)
    expect(now.groups.find((g) => g.id === target)!.meaningFa).toBe('عصبانی، خشمگین')
    const words = now.words.filter((w) => w.groupId === target)
    expect(words.map((w) => w.text)).toEqual(['mad', 'angry', 'furious'])
    expect(words.slice(0, 2).map((w) => w.id)).toEqual(old.words.map((w) => w.id))
  })

  it('refuses a session number that is taken, and frees it after deletion', async () => {
    const id = await importInto(1, create(['a'], 'الف'))
    expect((await admin('POST', '/sessions', session(1))).json()).toMatchObject({ error: 'session-number-taken' })
    await admin('DELETE', `/sessions/${id}`)
    expect((await admin('POST', '/sessions', session(1))).statusCode).toBe(201)
  })
})

describe('editing keeps identity', () => {
  it('keeps word ids through rename, reorder, removal and return', async () => {
    const sessionId = await importInto(1, create(['big', 'large', 'huge'], 'بزرگ'))
    const a = await sync()
    const [big, large, huge] = a.words as [SyncResponse['words'][0], SyncResponse['words'][0], SyncResponse['words'][0]]
    const put = (words: object[]) => admin('PUT', `/groups/${big.groupId}`, { sessionId, meaningFa: 'بزرگ', words })

    expect((await put([{ id: large.id, text: 'large' }, { id: big.id, text: 'biggish' }])).statusCode).toBe(204)
    const b = await sync(a)
    expect(b.reset).toBe(false)
    expect(b.words.map((w) => [w.id, w.text, w.position]).sort()).toEqual([[large.id, 'large', 0], [big.id, 'biggish', 1]].sort())
    expect(b.deleted.words).toEqual([huge.id])

    await put([{ id: large.id, text: 'large' }, { id: big.id, text: 'big' }, { text: 'Huge' }])
    const c = await sync()
    expect(new Set(c.words.map((w) => w.id))).toEqual(new Set([big.id, large.id, huge.id]))
  })

  it('refuses the same word twice and words from another group', async () => {
    const sessionId = await importInto(1, create(['big'], 'بزرگ'), create(['small'], 'کوچک'))
    const { groups, words } = await sync()
    const put = (list: object[]) => admin('PUT', `/groups/${groups[0]!.id}`, { sessionId, meaningFa: 'بزرگ', words: list })
    expect((await put([{ text: 'big' }, { text: 'Big ' }])).json()).toMatchObject({ error: 'repeated-word' })
    expect((await put([{ id: words[1]!.id, text: 'small' }])).statusCode).toBe(409)
    expect((await put([])).statusCode).toBe(400)
  })
})

describe('sync', () => {
  it('sends only what changed after the given version', async () => {
    await importInto(1, create(['big'], 'بزرگ'), create(['small'], 'کوچک'))
    const a = await sync()
    expect(a.reset).toBe(true)
    expect(await sync(a)).toMatchObject({ version: a.version, reset: false, sessions: [], groups: [], words: [], deleted: { sessions: [], groups: [], words: [] } })

    await importInto(2, create(['fast'], 'سریع'))
    const b = await sync(a)
    expect(b.words.map((w) => w.text)).toEqual(['fast'])
    expect(b.sessions.map((s) => s.number)).toEqual([2])

    await admin('DELETE', `/groups/${a.groups[0]!.id}`)
    const c = await sync(b)
    expect(c).toMatchObject({ groups: [], words: [], deleted: { groups: [a.groups[0]!.id], words: [a.words[0]!.id] } })
    expect((await sync(a)).words.map((w) => w.text)).toEqual(['fast'])
  })

  it('deleting a session deletes its groups and words', async () => {
    const id = await importInto(1, create(['big', 'large'], 'بزرگ'))
    const a = await sync()
    await admin('DELETE', `/sessions/${id}`)
    const b = await sync(a)
    expect([b.deleted.sessions.length, b.deleted.groups.length, b.deleted.words.length]).toEqual([1, 1, 2])
    expect(await sync()).toMatchObject({ sessions: [], groups: [], words: [], deleted: { sessions: [] } })
  })

  it('starts over when the database is another one or the version is impossible', async () => {
    await importInto(1, create(['big'], 'بزرگ'))
    const a = await sync()
    expect((await sync({ version: a.version, epoch: 'other' })).reset).toBe(true)
    expect((await sync({ version: a.version + 5, epoch: a.epoch })).reset).toBe(true)
  })
})

describe('audio', () => {
  const url = 'https://upload.wikimedia.org/x/En-us-big.ogg.mp3'
  let wordId: string
  beforeEach(async () => {
    await importInto(1, create(['big'], 'بزرگ'))
    wordId = (await sync()).words[0]!.id
  })

  it('streams by word id, passes ranges on, and forbids caching', async () => {
    db.prepare('UPDATE words SET audio_url = ?').run(url)
    const calls: [string, RequestInit][] = []
    upstream = (async (u: string, init: RequestInit) => {
      calls.push([u, init])
      return new Response(new Uint8Array([1, 2, 3]), { status: 206, headers: { 'content-type': 'audio/mpeg', 'content-range': 'bytes 0-2/9', 'content-length': '3', 'cache-control': 'max-age=999' } })
    }) as Fetch
    const r = await app.inject({ url: `/api/audio/${wordId}`, headers: { range: 'bytes=0-2' } })
    expect(r.statusCode).toBe(206)
    expect([...r.rawPayload]).toEqual([1, 2, 3])
    expect(r.headers).toMatchObject({ 'cache-control': 'no-store', 'content-type': 'audio/mpeg', 'content-range': 'bytes 0-2/9', 'x-accel-buffering': 'no' })
    expect(calls[0]![0]).toBe(url)
    expect(calls[0]![1].headers).toMatchObject({ range: 'bytes=0-2' })
  })

  it('answers 404 without a recording or for a link, and never fetches a foreign host', async () => {
    expect((await app.inject(`/api/audio/${wordId}`)).statusCode).toBe(404)
    expect((await app.inject(`/api/audio/${encodeURIComponent(url)}`)).statusCode).toBeGreaterThanOrEqual(400)
    db.prepare('UPDATE words SET audio_url = ?').run('http://169.254.169.254/latest')
    expect((await app.inject(`/api/audio/${wordId}`)).statusCode).toBe(404)
  })

  it('answers 502 when the source fails or sends a web page', async () => {
    db.prepare('UPDATE words SET audio_url = ?').run(url)
    expect((await app.inject(`/api/audio/${wordId}`)).statusCode).toBe(502)
    upstream = (async () => new Response('<html>', { headers: { 'content-type': 'text/html' } })) as Fetch
    expect((await app.inject(`/api/audio/${wordId}`)).statusCode).toBe(502)
  })
})

describe('migrations', () => {
  it('leave nothing behind when one fails', () => {
    expect(() => migrate(db, [
      db.prepare("SELECT 'x'").pluck().get() as string,
      'CREATE TABLE half (id INTEGER) STRICT; INSERT INTO half VALUES (1); CREATE TABLE broken (',
    ])).toThrow()
    expect(db.prepare("SELECT count(*) FROM sqlite_master WHERE name = 'half'").pluck().get()).toBe(0)
    expect(db.prepare('SELECT max(version) FROM schema_migrations').pluck().get()).toBe(1)
  })
})
