import { fold, meaningParts, searchKey, wordKey } from './normalize.ts'
import type { Group, Word } from './types.ts'

export const QUIZ_LENGTH = 10
const MAX_OPTIONS = 4
const MIN_OPTIONS = 3

export type QuestionType = 'synonym' | 'meaning' | 'listen'
export interface Option { key: string; text: string; correct: boolean }
export interface Question {
  type: QuestionType
  word: Word
  group: Group
  /** Empty for listening questions. */
  options: Option[]
}

export type Rng = () => number

export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

interface GroupInfo { group: Group; words: Word[]; keys: string[]; meanings: string[][] }

/** «بزرگ» and «خیلی بزرگ» are too close to be offered against each other. */
const near = (a: string[], b: string[]) => {
  const [small, big] = a.length <= b.length ? [a, b] : [b, a]
  return small.every((t) => big.includes(t)) || searchKey(a.join('')) === searchKey(b.join(''))
}

export class QuizBuilder {
  private readonly info = new Map<string, GroupInfo>()
  private readonly byKey = new Map<string, GroupInfo[]>()
  private readonly rng: Rng

  constructor(groups: readonly Group[], words: readonly Word[], rng: Rng = Math.random) {
    this.rng = rng
    for (const group of groups) {
      this.info.set(group.id, {
        group, words: [], keys: [],
        meanings: meaningParts(group.meaningFa).map((m) => fold(m).split(' ')),
      })
    }
    for (const w of words) {
      const g = this.info.get(w.groupId)
      if (!g) continue
      const key = wordKey(w.text)
      g.words.push(w)
      g.keys.push(key)
      this.byKey.set(key, [...(this.byKey.get(key) ?? []), g])
    }
  }

  /** Same meaning or a word in common: an option from there could also be right. */
  private related(a: GroupInfo, b: GroupInfo): boolean {
    return a === b
      || a.keys.some((k) => b.keys.includes(k))
      || a.meanings.some((m) => b.meanings.some((n) => near(m, n)))
  }

  /** Groups that must not supply a wrong option when `word` is the question. */
  private forbidden(word: Word): Set<GroupInfo> {
    const own = this.byKey.get(wordKey(word.text)) ?? []
    return new Set([...this.info.values()].filter((g) => own.some((o) => this.related(o, g))))
  }

  /** Null when this word cannot carry a fair question of this type. */
  question(word: Word, type: QuestionType, preferred?: ReadonlySet<string>): Question | null {
    const own = this.info.get(word.groupId)
    if (!own) return null
    if (type === 'listen') return { type, word, group: own.group, options: [] }

    const forbidden = this.forbidden(word)
    const candidates = shuffle([...this.info.values()].filter((g) => !forbidden.has(g) && g.words.length), this.rng)
    if (preferred) candidates.sort((a, b) => Number(preferred.has(b.group.sessionId)) - Number(preferred.has(a.group.sessionId)))

    const options: Option[] = []
    const add = (text: string, correct: boolean) => {
      const key = type === 'synonym' ? wordKey(text) : searchKey(text)
      if (!options.some((o) => o.key === key)) options.push({ key, text, correct })
    }
    if (type === 'synonym') {
      const others = own.words.filter((w) => wordKey(w.text) !== wordKey(word.text))
      if (!others.length) return null
      add(shuffle(others, this.rng)[0]!.text, true)
      for (const g of candidates) {
        if (options.length === MAX_OPTIONS) break
        // A word that also lives in a forbidden group would be a second right answer.
        const w = shuffle(g.words, this.rng).find((x) => !this.byKey.get(wordKey(x.text))!.some((o) => forbidden.has(o)))
        if (w) add(w.text, false)
      }
    } else {
      add(own.group.meaningFa, true)
      for (const g of candidates) {
        if (options.length === MAX_OPTIONS) break
        add(g.group.meaningFa, false)
      }
    }
    return options.length < MIN_OPTIONS ? null
      : { type, word, group: own.group, options: shuffle(options, this.rng) }
  }

  /** Up to ten questions, each about a different word; fewer when there are few words. */
  build(sessionIds: ReadonlySet<string>, opts: { listening: boolean; length?: number }): Question[] {
    const length = opts.length ?? QUIZ_LENGTH
    const seen = new Set<string>()
    const pool = shuffle([...this.info.values()].filter((g) => sessionIds.has(g.group.sessionId)).flatMap((g) => g.words), this.rng)
      .filter((w) => !seen.has(wordKey(w.text)) && seen.add(wordKey(w.text)))
    const base: QuestionType[] = opts.listening ? ['synonym', 'meaning', 'listen'] : ['synonym', 'meaning']
    const plan = shuffle(Array.from({ length }, (_, i) => base[i % base.length]!), this.rng)

    const out: Question[] = []
    for (const word of pool) {
      if (out.length === length) break
      const wanted = plan[out.length]!
      for (const type of [wanted, ...base.filter((t) => t !== wanted)]) {
        const q = this.question(word, type, sessionIds)
        if (q) { out.push(q); break }
      }
    }
    return out
  }
}

export const spelledRight = (answer: string, word: string): boolean =>
  answer.trim() !== '' && wordKey(answer) === wordKey(word)
