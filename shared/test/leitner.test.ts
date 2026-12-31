import { describe, expect, it } from 'vitest'
import { addDays, answerFree, answerScheduled, dueToday, type Progress } from '../src/index.ts'

const day = '2026-12-31'

describe('Leitner boxes', () => {
  it('moves one box forward per right answer: 2, 4, 8, 16 days, then stays', () => {
    let p: Progress | undefined
    const seen: [number, string][] = []
    for (let i = 0; i < 5; i++) {
      p = answerScheduled(p, 'w', true, day)
      seen.push([p.box, p.due!])
    }
    expect(seen).toEqual([
      [2, '2027-01-02'], [3, '2027-01-04'], [4, '2027-01-08'], [5, '2027-01-16'], [5, '2027-01-16'],
    ])
  })

  it('sends a wrong answer to box one for tomorrow, from any box', () => {
    const p: Progress = { wordId: 'w', box: 5, due: day, firstSeen: '2026-11-01', hard: false, streak: 4 }
    expect(answerScheduled(p, 'w', false, day)).toEqual({ ...p, box: 1, due: '2027-01-01', hard: true, streak: 0 })
  })

  it('clears a hard word after two right answers in a row', () => {
    let p = answerScheduled(undefined, 'w', false, day)
    p = answerScheduled(p, 'w', true, day)
    expect(p.hard).toBe(true)
    p = answerFree(answerFree(p, 'w', false), 'w', true)
    expect(p.hard).toBe(true)
    expect(answerFree(p, 'w', true).hard).toBe(false)
  })

  it('free practice never touches the schedule', () => {
    const p = answerScheduled(undefined, 'w', true, day)
    expect(answerFree(p, 'w', false)).toMatchObject({ box: p.box, due: p.due, firstSeen: p.firstSeen, hard: true })
    expect(answerFree(undefined, 'x', false)).toMatchObject({ box: 1, due: null, firstSeen: null })
  })

  it('counts days across months and leap years', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('dueToday', () => {
  const p = (wordId: string, due: string, firstSeen = '2026-12-01'): Progress =>
    ({ wordId, box: 2, due, firstSeen, hard: false, streak: 1 })
  const map = (...l: Progress[]) => new Map(l.map((x) => [x.wordId, x]))

  it('takes overdue and due cards, then new ones', () =>
    expect(dueToday(['a', 'b', 'c', 'new'], map(p('a', '2026-12-20'), p('b', day), p('c', '2027-01-01')), day))
      .toEqual(['a', 'b', 'new']))

  it('limits new cards per day, counting the ones already started today', () => {
    const ids = Array.from({ length: 30 }, (_, i) => `w${i}`)
    expect(dueToday(ids, map(), day)).toHaveLength(20)
    const started = map(...ids.slice(0, 15).map((id) => p(id, '2027-01-02', day)))
    expect(dueToday(ids, started, day)).toHaveLength(5)
  })
})
