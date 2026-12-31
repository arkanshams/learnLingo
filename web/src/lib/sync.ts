import type { SyncResponse } from '@learn-lingo/shared'
import { useSyncExternalStore } from 'react'
import { db as appDb, type LingoDb } from './db.ts'

interface Version { version: number; epoch: string }

export const currentVersion = async (db: LingoDb): Promise<Version | null> =>
  ((await db.meta.get('version'))?.value as Version | undefined) ?? null

/** Applies one server answer, all or nothing. Learner data is not even in the transaction. */
export async function applySync(db: LingoDb, r: SyncResponse, from: Version | null): Promise<void> {
  const content = [db.sessions, db.groups, db.words, db.meta]
  await db.transaction('rw', content, async () => {
    const now = await currentVersion(db)
    // Another tab got there first: this answer starts from a version we no longer have.
    if (now?.version !== from?.version || now?.epoch !== from?.epoch) return
    if (r.reset) await Promise.all([db.sessions.clear(), db.groups.clear(), db.words.clear()])
    else {
      await db.words.bulkDelete(r.deleted.words)
      await db.groups.bulkDelete(r.deleted.groups)
      await db.sessions.bulkDelete(r.deleted.sessions)
    }
    await db.sessions.bulkPut(r.sessions)
    await db.groups.bulkPut(r.groups)
    await db.words.bulkPut(r.words)
    await db.meta.put({ key: 'version', value: { version: r.version, epoch: r.epoch } satisfies Version })
  })
}

export async function pull(db: LingoDb, fetcher: typeof fetch = fetch): Promise<void> {
  const from = await currentVersion(db)
  const q = from ? `?since=${from.version}&epoch=${encodeURIComponent(from.epoch)}` : ''
  const res = await fetcher(`/api/sync${q}`, { cache: 'no-store', signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`sync ${res.status}`)
  await applySync(db, (await res.json()) as SyncResponse, from)
}

export type SyncState = 'idle' | 'syncing' | 'failed'
let state: SyncState = 'idle'
let running: Promise<boolean> | null = null
let again = false
let lastOk = 0
const listeners = new Set<() => void>()
const set = (s: SyncState) => { state = s; listeners.forEach((l) => l()) }

/** Resolves to whether the phone is up to date. A call during a sync queues one more. */
export function syncNow(): Promise<boolean> {
  if (running) { again = true; return running }
  set('syncing')
  running = (async () => {
    try {
      do { again = false; await pull(appDb) } while (again)
      lastOk = Date.now()
      set('idle')
      return true
    } catch {
      set('failed')
      return false
    } finally {
      running = null
    }
  })()
  return running
}

export function startSync(): void {
  void syncNow()
  addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastOk > 60_000) void syncNow()
  })
}

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l))
export const useSyncState = () => useSyncExternalStore(subscribe, () => state)
