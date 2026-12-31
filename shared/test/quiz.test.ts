import { describe, expect, it } from 'vitest'
import { fold, meaningParts, QuizBuilder, spelledRight, wordKey, type Group, type Word } from '../src/index.ts'

type Row = [session: string, meaning: string, ...words: string[]]
function content(rows: Row[]) {
  const groups: Group[] = []
  const words: Word[] = []
  rows.forEach(([sessionId, meaningFa, ...list], g) => {
    groups.push({ id: `g${g}`, sessionId, meaningFa, position: g })
    list.forEach((text, w) => words.push({ id: `g${g}w${w}`, groupId: `g${g}`, text, phonetic: null, hasAudio: false, position: w }))
  })
  return { groups, words }
}
function seeded(seed: number) {
  let s = seed
  return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296 }
}

const tricky: Row[] = [
  ['s1', 'بزرگ', 'big', 'large', 'huge'],
  ['s2', 'عظیم، بزرگ', 'enormous', 'giant'],
  ['s2', 'خیلی بزرگ', 'gigantic', 'massive'],
  ['s1', 'عصبانی', 'mad', 'angry'],
  ['s2', 'دیوانه', 'mad', 'crazy'],
  ['s1', 'كوچک', 'small', 'tiny'],
  ['s2', 'کوچک', 'little', 'wee'],
  ['s1', 'خوشحال', 'happy', 'glad'],
  ['s2', 'سریع', 'fast', 'quick'],
  ['s2', 'خسته', 'tired'],
  ['s1', 'شجاع', 'brave', 'fearless'],
]

describe('quiz', () => {
  it('has exactly one right answer in every question, over many random quizzes', () => {
    const { groups, words } = content(tricky)
    const byId = new Map(groups.map((g) => [g.id, g]))
    const groupsOf = (text: string) => words.filter((w) => wordKey(w.text) === wordKey(text)).map((w) => byId.get(w.groupId)!)
    const parts = (gs: Group[]) => gs.flatMap((g) => meaningParts(g.meaningFa).map(fold))
    let checked = 0
    for (let seed = 1; seed <= 300; seed++) {
      for (const q of new QuizBuilder(groups, words, seeded(seed)).build(new Set(['s1', 's2']), { listening: true })) {
        if (q.type === 'listen') continue
        expect(q.options.filter((o) => o.correct)).toHaveLength(1)
        expect(new Set(q.options.map((o) => o.key)).size).toBe(q.options.length)
        const own = groupsOf(q.word.text)
        const meanings = parts(own)
        for (const o of q.options.filter((x) => !x.correct)) {
          const theirs = q.type === 'meaning' ? meaningParts(o.text).map(fold) : parts(groupsOf(o.text))
          expect(theirs.filter((m) => meanings.includes(m)), `${q.word.text} / ${o.text}`).toEqual([])
          if (q.type === 'synonym') expect(groupsOf(o.text).some((g) => own.includes(g))).toBe(false)
          checked++
        }
      }
    }
    expect(checked).toBeGreaterThan(3000)
  })

  it('never offers «خیلی بزرگ» against «بزرگ»', () => {
    const { groups, words } = content(tricky)
    for (let seed = 1; seed < 80; seed++) {
      const q = new QuizBuilder(groups, words, seeded(seed)).question(words[0]!, 'meaning')!
      expect(q.options.map((o) => o.text)).not.toContain('خیلی بزرگ')
    }
  })

  it('asks ten questions of all kinds about different words', () => {
    const { groups, words } = content(tricky)
    const quiz = new QuizBuilder(groups, words, seeded(5)).build(new Set(['s1', 's2']), { listening: true })
    expect(quiz).toHaveLength(10)
    expect(new Set(quiz.map((q) => wordKey(q.word.text))).size).toBe(10)
    expect(new Set(quiz.map((q) => q.type)).size).toBe(3)
  })

  it('leaves listening out when offline and stays inside the chosen sessions', () => {
    const { groups, words } = content(tricky)
    for (let seed = 1; seed < 40; seed++) {
      const quiz = new QuizBuilder(groups, words, seeded(seed)).build(new Set(['s1']), { listening: false })
      expect(quiz.some((q) => q.type === 'listen')).toBe(false)
      expect(quiz.every((q) => q.group.sessionId === 's1')).toBe(true)
    }
  })

  it('gets shorter with few words, and is empty when no fair question exists', () => {
    const few = content(tricky.slice(6, 9))
    expect(new QuizBuilder(few.groups, few.words).build(new Set(['s1', 's2']), { listening: false })).toHaveLength(6)
    const none = content(tricky.slice(0, 2))
    expect(new QuizBuilder(none.groups, none.words).build(new Set(['s1', 's2']), { listening: false })).toEqual([])
  })

  it('skips the synonym question for a word with no synonym', () => {
    const { groups, words } = content(tricky)
    expect(new QuizBuilder(groups, words).question(words.find((w) => w.text === 'tired')!, 'synonym')).toBeNull()
  })

  it('checks spelling without fussing over case and spaces', () => {
    expect(spelledRight('  Give  up ', 'give up')).toBe(true)
    expect(spelledRight('well known', 'well-known')).toBe(true)
    expect(spelledRight('giv up', 'give up')).toBe(false)
    expect(spelledRight('', '')).toBe(false)
  })
})
