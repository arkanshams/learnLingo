import { describe, expect, it } from 'vitest'
import { joinLines, keepSeparate, makeDrafts, review, toItems } from '../src/admin/drafts.ts'
import { fromIso, monthGrid, shiftMonth, toIso } from '../src/lib/jalali.ts'
import type { FullGroup } from '../src/store.tsx'

const saved = {
  group: { id: 'g1', sessionId: 's1', meaningFa: 'عصبانی', position: 0 },
  session: { id: 's1', number: 1, title: null, date: '2026-12-31', color: 0 },
  words: [{ id: 'w1', groupId: 'g1', text: 'mad', phonetic: null, hasAudio: false, position: 0 }], keys: [],
} satisfies FullGroup
const status = (d: ReturnType<typeof makeDrafts>) => review(d, [saved]).map((r) => r.status)

describe('import review', () => {
  it('asks about a word that is already saved, and follows each answer', () => {
    const [d] = makeDrafts('Mad = crazy = دیوانه')
    const [r] = review([d!], [saved])
    expect(r).toMatchObject({ status: 'undecided', saved: [saved] })

    const merge = [{ ...d!, decision: { kind: 'merge' as const, groupId: 'g1' } }]
    expect(toItems(merge, review(merge, [saved]))).toEqual([{ action: 'merge', groupId: 'g1', words: ['Mad', 'crazy'], meaningFa: 'عصبانی، دیوانه' }])
    const apart = [{ ...d!, decision: keepSeparate(r!) }]
    expect(toItems(apart, review(apart, [saved]))).toEqual([{ action: 'create', words: ['Mad', 'crazy'], meaningFa: 'دیوانه', separateFrom: ['g1'] }])
    const skip = [{ ...d!, decision: { kind: 'skip' as const } }]
    expect(toItems(skip, review(skip, [saved]))).toEqual([])
  })

  it('asks again if an edit brings a new clash after "separate"', () => {
    const drafts = makeDrafts('big = بزرگ')
    const first = { ...drafts[0]!, decision: keepSeparate(review(drafts, [saved])[0]!) }
    expect(status([first])).toEqual(['ready'])
    expect(status([{ ...first, english: 'big = mad' }])).toEqual(['undecided'])
  })

  it('catches the same word twice in one paste and can join the lines', () => {
    const drafts = makeDrafts('big = بزرگ\nsmall = کوچک\nBig = huge = عظیم')
    expect(status(drafts)).toEqual(['ready', 'ready', 'undecided'])
    const joined = joinLines(drafts, drafts[2]!, drafts[0]!)
    expect(status(joined)).toEqual(['ready', 'ready', 'skipped'])
    expect(joined[0]).toMatchObject({ english: 'big = huge', meaningFa: 'بزرگ، عظیم' })
  })

  it('keeps broken lines on screen and out of the save', () => {
    const drafts = makeDrafts('big = large\nok = خوب')
    expect(status(drafts)).toEqual(['broken', 'ready'])
    expect(status([{ ...drafts[1]!, english: 'ok = خوب' }])).toEqual(['broken'])
  })
})

describe('Jalali calendar', () => {
  it('converts both ways, leap years included', () => {
    expect(fromIso('2026-12-31')).toEqual({ year: 1405, month: 10, day: 10 })
    expect(toIso(1405, 1, 1)).toBe('2026-03-21')
    expect(monthGrid({ year: 1403, month: 12 }).days).toHaveLength(30)
    expect(monthGrid({ year: 1404, month: 12 }).days).toHaveLength(29)
  })
  it('starts weeks on Saturday and rolls over years', () => {
    // 1 Dey 1405 is Tuesday, 22 December 2026.
    expect(monthGrid({ year: 1405, month: 10 })).toMatchObject({ lead: 3, days: expect.arrayContaining(['2026-12-22']) })
    expect(shiftMonth({ year: 1405, month: 12 }, 1)).toEqual({ year: 1406, month: 1 })
    expect(shiftMonth({ year: 1405, month: 1 }, -1)).toEqual({ year: 1404, month: 12 })
  })
})
