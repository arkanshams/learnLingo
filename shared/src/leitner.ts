/** Days to wait after landing in box 1..5. */
export const BOX_DAYS = [1, 2, 4, 8, 16] as const
export const NEW_PER_DAY = 20
/** Consecutive right answers that take a word off the hard list. */
export const HARD_CLEAR_STREAK = 2

export type Box = 1 | 2 | 3 | 4 | 5

/** One learner's progress on one word. A word with no record is new. */
export interface Progress {
  wordId: string
  box: Box
  /** Local calendar day (YYYY-MM-DD) the card comes back; null if never scheduled. */
  due: string | null
  /** Local day of the first scheduled answer; null if never scheduled. */
  firstSeen: string | null
  hard: boolean
  streak: number
}

export function localDay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return localDay(new Date(y, m - 1, d + n))
}

const blank = (wordId: string): Progress => ({
  wordId, box: 1, due: null, firstSeen: null, hard: false, streak: 0,
})

function markHard(p: Progress, correct: boolean): Progress {
  const streak = correct ? p.streak + 1 : 0
  return { ...p, streak, hard: correct ? p.hard && streak < HARD_CLEAR_STREAK : true }
}

/** Answer in the daily review: moves the card between boxes. */
export function answerScheduled(
  prev: Progress | undefined, wordId: string, correct: boolean, today: string,
): Progress {
  const p = markHard(prev ?? blank(wordId), correct)
  const box = (correct ? Math.min(5, p.box + 1) : 1) as Box
  return { ...p, box, due: addDays(today, BOX_DAYS[box - 1]!), firstSeen: p.firstSeen ?? today }
}

/** Answer in free practice or a quiz: only touches the hard list, never the schedule. */
export function answerFree(prev: Progress | undefined, wordId: string, correct: boolean): Progress {
  return markHard(prev ?? blank(wordId), correct)
}

/** Today's cards: everything due, then new words up to the daily limit. */
export function dueToday(
  wordIds: string[], progress: ReadonlyMap<string, Progress>, today: string, newPerDay = NEW_PER_DAY,
): string[] {
  const reviews: string[] = []
  const fresh: string[] = []
  let startedToday = 0
  for (const id of wordIds) {
    const p = progress.get(id)
    if (!p?.due) fresh.push(id)
    else {
      if (p.due <= today) reviews.push(id)
      if (p.firstSeen === today) startedToday++
    }
  }
  return [...reviews, ...fresh.slice(0, Math.max(0, newPerDay - startedToday))]
}
