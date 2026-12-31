import { describe, expect, it } from 'vitest'
import { lineIssues, parseText } from '../src/index.ts'

const one = (s: string) => {
  const r = parseText(s)
  expect(r).toHaveLength(1)
  return { words: r[0]!.words, fa: r[0]!.meaningFa }
}

describe('parseText', () => {
  it('reads the two examples from the brief', () => {
    const r = parseText('big = large = huge = بزرگ\ngive up = quit = تسلیم شدن، رها کردن')
    expect(r.map((x) => [x.words, x.meaningFa])).toEqual([
      [['big', 'large', 'huge'], 'بزرگ'],
      [['give up', 'quit'], 'تسلیم شدن، رها کردن'],
    ])
  })

  it.each([
    ['بزرگ = big = large'],
    ['big = بزرگ = large'],
    ['  big   =large  =   بزرگ  '],
    ['1. big = large = بزرگ'],
    ['۱- big = large = بزرگ'],
    ['12) big = large = بزرگ'],
    ['(3) big = large = بزرگ'],
    ['• big = large = بزرگ'],
    ['big = large = بزرگ ='],
    ['big = large بزرگ'],
    ['big = large (بزرگ)'],
    ['big = large(بزرگ)'],
    ['big, large = بزرگ'],
    ['big ＝ large ＝ بزرگ'],
    ['\u200fbig = large = بزرگ\u200e'],
  ])('%s', (line) => expect(one(line)).toEqual({ words: ['big', 'large'], fa: 'بزرگ' }))

  it('puts the Persian first with a number in front', () =>
    expect(one('۲. بزرگ = big = large')).toEqual({ words: ['big', 'large'], fa: 'بزرگ' }))

  it('keeps phrases, apostrophes, hyphens and inner parentheses', () =>
    expect(one("  look   after = don’t = well-known = put (sth) off = مراقبت  کردن از ").words)
      .toEqual(['look after', "don't", 'well-known', 'put (sth) off']))

  it('joins several Persian parts and keeps half-spaces', () =>
    expect(one('begin = آغاز كردن = start = راه‌اندازی').fa).toBe('آغاز کردن، راه‌اندازی'))

  it('skips blank lines but keeps original line numbers', () =>
    expect(parseText('big = بزرگ\r\n\r\n   \r\nsmall = کوچک').map((x) => x.line)).toEqual([1, 4]))

  it('treats counting numbers without punctuation as line numbers', () =>
    expect(parseText('1 big = بزرگ\n2 small = کوچک').map((x) => x.words[0])).toEqual(['big', 'small']))

  it('leaves a number that belongs to the phrase', () =>
    expect(one('24 hours = a day = شبانه‌روز').words[0]).toBe('24 hours'))

  it('reports a word repeated on the line instead of hiding it', () => {
    const [r] = parseText('big = Big = large = بزرگ')
    expect(r).toMatchObject({ words: ['big', 'large'], repeated: ['Big'] })
  })

  it('never drops a problem line', () => {
    const r = parseText('big = large\nبزرگ\n----\n12\nok = خوب')
    expect(r).toHaveLength(5)
    expect(r.map(lineIssues)).toEqual([
      ['no-meaning'], ['no-english'], ['no-meaning', 'no-english'], ['no-meaning', 'no-english'], [],
    ])
    expect(r[2]!.raw).toBe('----')
  })
})
