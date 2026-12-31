import 'fake-indexeddb/auto'
import type { SyncResponse } from '@learn-lingo/shared'
import { beforeEach, describe, expect, it } from 'vitest'
import { LingoDb } from '../src/lib/db.ts'
import { applySync, currentVersion, pull } from '../src/lib/sync.ts'

const session = { id: 's1', number: 1, title: null, date: '2026-12-31', color: 0 }
const group = (id: string, meaningFa: string) => ({ id, sessionId: 's1', meaningFa, position: 0 })
const word = (id: string, groupId: string, text: string) => ({ id, groupId, text, phonetic: null, hasAudio: false, position: 0 })
const answer = (p: Partial<SyncResponse>): SyncResponse => ({
  version: 1, epoch: 'e1', reset: false, sessions: [], groups: [], words: [], deleted: { sessions: [], groups: [], words: [] }, ...p,
})
const full = answer({
  reset: true, version: 5, sessions: [session], groups: [group('g1', 'بزرگ'), group('g2', 'کوچک')],
  words: [word('w1', 'g1', 'big'), word('w2', 'g1', 'large'), word('w3', 'g2', 'small')],
})
const learner = {
  progress: { wordId: 'w1', box: 4 as const, due: '2027-01-08', firstSeen: '2026-12-01', hard: true, streak: 1 },
  star: { groupId: 'g1' }, setting: { key: 'theme', value: 'dark' },
}

let db: LingoDb
let n = 0
beforeEach(async () => {
  db = new LingoDb(`test-${n++}`)
  await applySync(db, full, null)
  await db.progress.put(learner.progress)
  await db.stars.put(learner.star)
  await db.settings.put(learner.setting)
})
const texts = async () => (await db.words.toArray()).map((w) => w.text).sort()
const expectLearnerUntouched = async () => {
  expect(await db.progress.toArray()).toEqual([learner.progress])
  expect(await db.stars.toArray()).toEqual([learner.star])
  expect(await db.settings.toArray()).toEqual([learner.setting])
}

describe('sync on the phone', () => {
  it('applies new, changed and deleted rows, and leaves the learner alone', async () => {
    await applySync(db, answer({
      version: 8, groups: [group('g1', 'بزرگ، عظیم')], words: [word('w1', 'g1', 'BIG'), word('w4', 'g1', 'huge')],
      deleted: { sessions: [], groups: ['g2'], words: ['w3'] },
    }), { version: 5, epoch: 'e1' })
    expect(await texts()).toEqual(['BIG', 'huge', 'large'])
    expect((await db.groups.toArray()).map((g) => g.meaningFa)).toEqual(['بزرگ، عظیم'])
    expect(await currentVersion(db)).toEqual({ version: 8, epoch: 'e1' })
    await expectLearnerUntouched()
  })

  it('a full reset replaces content but not progress, stars or settings', async () => {
    await applySync(db, answer({ reset: true, version: 1, epoch: 'e2', sessions: [session], groups: [group('g1', 'بزرگ')], words: [word('w1', 'g1', 'big')] }), { version: 5, epoch: 'e1' })
    expect(await texts()).toEqual(['big'])
    await expectLearnerUntouched()
  })

  it('ignores an answer meant for another version', async () => {
    await applySync(db, answer({ version: 3, deleted: { sessions: [], groups: [], words: ['w1'] } }), { version: 2, epoch: 'e1' })
    expect(await texts()).toEqual(['big', 'large', 'small'])
    expect((await currentVersion(db))!.version).toBe(5)
  })

  it('changes nothing when an answer is broken halfway', async () => {
    const bad = answer({ version: 9, groups: [group('g9', 'نو')], words: [{ text: 'no id' } as never], deleted: { sessions: [], groups: ['g1'], words: [] } })
    await expect(applySync(db, bad, { version: 5, epoch: 'e1' })).rejects.toThrow()
    expect((await db.groups.toArray()).map((g) => g.id)).toEqual(['g1', 'g2'])
    expect((await currentVersion(db))!.version).toBe(5)
  })

  it('sends its own version and keeps everything when the network fails', async () => {
    let asked = ''
    await pull(db, (async (u: string) => { asked = u; return new Response(JSON.stringify(answer({ version: 5 }))) }) as unknown as typeof fetch)
    expect(asked).toBe('/api/sync?since=5&epoch=e1')
    await expect(pull(db, (async () => { throw new TypeError('offline') }) as unknown as typeof fetch)).rejects.toThrow()
    expect(await texts()).toHaveLength(3)
  })
})
