import { beforeEach, describe, expect, it } from 'vitest'
import { Content } from '../src/content.ts'
import { openDb, type Db } from '../src/db.ts'
import { PronunciationLookup, type Fetch } from '../src/pronunciation.ts'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const entry = [{
  phonetics: [
    { text: '/uk/', audio: 'https://api.dictionaryapi.dev/media/pronunciations/en/big-uk.mp3', sourceUrl: 'https://commons.wikimedia.org/w/index.php?curid=11' },
    { text: '/us/', audio: 'https://api.dictionaryapi.dev/media/pronunciations/en/big-us.mp3', sourceUrl: 'https://commons.wikimedia.org/w/index.php?curid=22' },
  ],
}]
const commons = {
  query: {
    pages: [11, 22].map((pageid) => ({
      pageid, videoinfo: [{ url: `https://upload.wikimedia.org/${pageid}.ogg`, derivatives: [{ src: `https://upload.wikimedia.org/${pageid}.ogg.mp3`, type: 'audio/mpeg' }] }],
    })),
  },
}

let db: Db
let content: Content
const rows = () => db.prepare('SELECT text, phonetic, audio_url AS url, lookup_status AS status, lookup_attempts AS attempts FROM words ORDER BY rowid').all()
const add = (...words: string[]) => content.importGroups({
  session: { create: { number: 1, title: null, date: '2026-12-31' } },
  items: words.map((w) => ({ action: 'create' as const, words: [w], meaningFa: 'معنی', separateFrom: [] })),
})
const lookup = (fn: (url: string) => Response | Promise<Response>) =>
  new PronunciationLookup(content, (async (u: string) => fn(u)) as Fetch)

beforeEach(() => {
  db = openDb(':memory:')
  content = new Content(db)
})

describe('pronunciation lookup', () => {
  it('stores the phonetic text and the Commons MP3 link, and tells phones', async () => {
    add('big')
    const { version, epoch } = content.sync(0, null)
    const l = lookup((u) => json(u.startsWith('https://commons') ? commons : entry))
    expect(await l.tick()).toBe(true)
    expect(rows()).toEqual([{ text: 'big', phonetic: '/us/', url: 'https://upload.wikimedia.org/22.ogg.mp3', status: 'done', attempts: 1 }])
    expect(content.sync(version, epoch).words).toMatchObject([{ text: 'big', phonetic: '/us/', hasAudio: true }])
    expect(await l.tick()).toBe(false)
  })

  it('looks a spelling up once even if two groups have it', async () => {
    add('big', 'Big')
    let calls = 0
    const l = lookup((u) => { calls++; return json(u.startsWith('https://commons') ? commons : entry) })
    await l.tick()
    expect(await l.tick()).toBe(false)
    expect(calls).toBe(2)
    expect(rows()).toMatchObject([{ status: 'done' }, { status: 'done' }])
  })

  it('gives up on a word the dictionary does not have, without a new version', async () => {
    add('kick off')
    const { version } = content.sync(0, null)
    await lookup(() => json({}, 404)).tick()
    expect(rows()).toMatchObject([{ status: 'none', phonetic: null, url: null }])
    expect(content.sync(0, null).version).toBe(version)
  })

  it('retries failures later, waiting longer each time', async () => {
    add('big')
    const l = lookup(() => { throw new Error('offline') })
    const t = 1_000_000
    expect(await l.tick(t)).toBe(true)
    expect(await l.tick(t + 59_000)).toBe(false)
    expect(await l.tick(t + 60_000)).toBe(true)
    expect(await l.tick(t + 60_000 + 119_000)).toBe(false)
    expect(await l.tick(t + 60_000 + 120_000)).toBe(true)
    expect(rows()).toMatchObject([{ status: 'retry', attempts: 3 }])
  })

  it('keeps the phonetic text when only the recording fails, then completes', async () => {
    add('big')
    await lookup((u) => (u.startsWith('https://commons') ? json({}, 429) : json(entry))).tick(1000)
    expect(rows()).toMatchObject([{ status: 'retry', phonetic: '/us/', url: null }])
    await lookup((u) => json(u.startsWith('https://commons') ? commons : entry)).tick(1000 + 60_000)
    expect(rows()).toMatchObject([{ status: 'done', url: 'https://upload.wikimedia.org/22.ogg.mp3' }])
  })
})
