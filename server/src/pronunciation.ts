import type { Content } from './content.ts'

export type Fetch = typeof fetch

const DICTIONARY = 'https://api.dictionaryapi.dev/api/v2/entries/en/'
const COMMONS = 'https://commons.wikimedia.org/w/api.php'
const AUDIO_HOSTS = new Set(['upload.wikimedia.org', 'api.dictionaryapi.dev'])
export const USER_AGENT = 'learn-lingo/1.0 (vocabulary class app)'

const MINUTE = 60_000
const MAX_BACKOFF = 24 * 60 * MINUTE

export const isAllowedAudio = (url: string): boolean => {
  const u = URL.parse(url)
  return u?.protocol === 'https:' && AUDIO_HOSTS.has(u.hostname)
}

interface Phonetic { text?: string; audio?: string; sourceUrl?: string }
interface Entry { phonetic?: string; phonetics?: Phonetic[] }

/** American first, then British, then whatever there is. */
const accent = (p: Phonetic) => (/-us\.mp3/.test(p.audio!) ? 0 : /-uk\.mp3/.test(p.audio!) ? 1 : 2)

/**
 * Finds the phonetic text and a link to a recording for each new word, slowly and in
 * the background. Only text and links are stored, never sound.
 *
 * The dictionary's own audio links answer 404, but each one names the Wikimedia Commons
 * page it was made from, and Commons serves the same recording as MP3.
 */
export class PronunciationLookup {
  private timer: NodeJS.Timeout | undefined
  private stopped = false

  constructor(
    private readonly content: Content,
    private readonly fetch: Fetch = globalThis.fetch,
    private readonly opts = { gapMs: 4000, idleMs: 5000 },
    private readonly log: (msg: string) => void = () => {},
  ) {}

  start(): void {
    const loop = async () => {
      let busy = false
      try {
        busy = await this.tick()
      } catch (e) {
        this.log(`pronunciation lookup failed: ${String(e)}`)
      }
      if (!this.stopped) this.timer = setTimeout(loop, busy ? this.opts.gapMs : this.opts.idleMs)
    }
    this.timer = setTimeout(loop, this.opts.gapMs)
  }

  stop(): void {
    this.stopped = true
    clearTimeout(this.timer)
  }

  private get(url: string): Promise<Response> {
    return this.fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'application/json' }, signal: AbortSignal.timeout(12_000) })
  }

  /** Looks up one word. False when nothing is waiting. */
  async tick(now = Date.now()): Promise<boolean> {
    const word = this.content.nextLookup(now)
    if (!word) return false
    const attempts = word.attempts + 1
    const found = { phonetic: null as string | null, audioUrl: null as string | null, audioSource: null as string | null }
    try {
      const r = await this.get(DICTIONARY + encodeURIComponent(word.norm))
      if (r.status === 404) {
        this.content.saveLookup(word.norm, { ...found, status: 'none', attempts, nextAt: 0 })
        return true
      }
      if (!r.ok) throw new Error(`dictionary ${r.status}`)
      const entries = (await r.json()) as Entry[]
      const all = entries.flatMap((e) => e.phonetics ?? [])
      const recorded = all.filter((p) => p.audio).sort((a, b) => accent(a) - accent(b))
      found.phonetic = recorded[0]?.text || entries.find((e) => e.phonetic)?.phonetic || all.find((p) => p.text)?.text || null
      Object.assign(found, await this.recording(recorded))
      this.content.saveLookup(word.norm, { ...found, status: 'done', attempts, nextAt: 0 })
    } catch (e) {
      const wait = Math.min(MAX_BACKOFF, MINUTE * 2 ** Math.min(attempts - 1, 12))
      this.log(`lookup "${word.norm}" attempt ${attempts}: ${String(e)}; again in ${Math.round(wait / MINUTE)} min`)
      this.content.saveLookup(word.norm, { ...found, status: 'retry', attempts, nextAt: now + wait })
    }
    return true
  }

  private async recording(list: Phonetic[]): Promise<{ audioUrl: string; audioSource: string } | null> {
    const pages = list.flatMap((p) => /[?&]curid=(\d+)/.exec(p.sourceUrl ?? '')?.[1] ?? [])
    if (!pages.length) return null
    const q = new URLSearchParams({
      action: 'query', pageids: [...new Set(pages)].slice(0, 10).join('|'), prop: 'videoinfo',
      viprop: 'url|derivatives', format: 'json', formatversion: '2',
    })
    const r = await this.get(`${COMMONS}?${q}`)
    if (!r.ok) throw new Error(`commons ${r.status}`)
    const data = (await r.json()) as {
      query?: { pages?: { pageid: number; videoinfo?: { url?: string; derivatives?: { src: string; type?: string }[] }[] }[] }
    }
    for (const page of pages) {
      const info = data.query?.pages?.find((p) => p.pageid === Number(page))?.videoinfo?.[0]
      // iPhones cannot play the original Ogg files, so only an MP3 version counts.
      const mp3 = info?.derivatives?.find((d) => d.type === 'audio/mpeg')?.src
        ?? (info?.url && /\.mp3(\?|$)/i.test(info.url) ? info.url : undefined)
      if (mp3 && isAllowedAudio(mp3)) return { audioUrl: mp3, audioSource: `https://commons.wikimedia.org/?curid=${page}` }
    }
    return null
  }
}
