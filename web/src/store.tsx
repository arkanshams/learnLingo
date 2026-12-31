import {
  answerFree, answerScheduled, dueToday, localDay, searchKeys, shuffle,
  type Group, type Progress, type Session, type Word,
} from '@learn-lingo/shared'
import { useLiveQuery } from 'dexie-react-hooks'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from './lib/db.ts'

export interface FullGroup { group: Group; session: Session; words: Word[]; keys: string[] }
export interface Card { word: Word; group: Group; session: Session; synonyms: Word[] }
export interface SessionSummary { session: Session; total: number; seen: number; learned: number }

export interface Library {
  sessions: Session[]
  groups: FullGroup[]
  cards: Map<string, Card>
}

const byPosition = (a: { position: number; id: string }, b: { position: number; id: string }) =>
  a.position - b.position || (a.id < b.id ? -1 : 1)

/** Newest session first; inside a session, the order the list was written in. */
export function buildLibrary(sessions: Session[], groups: Group[], words: Word[]): Library {
  const sorted = [...sessions].sort((a, b) => b.number - a.number)
  const wordsOf = Map.groupBy([...words].sort(byPosition), (w) => w.groupId)
  const groupsOf = Map.groupBy([...groups].sort(byPosition), (g) => g.sessionId)
  const full = sorted.flatMap((session) => (groupsOf.get(session.id) ?? []).map((group): FullGroup => {
    const list = wordsOf.get(group.id) ?? []
    return { group, session, words: list, keys: searchKeys([...list.map((w) => w.text), group.meaningFa]) }
  }))
  const cards = new Map(full.flatMap(({ group, session, words: list }) =>
    list.map((word): [string, Card] => [word.id, { word, group, session, synonyms: list.filter((w) => w !== word) }])))
  return { sessions: sorted, groups: full, cards }
}

/** Shuffle, then pull synonyms apart: "big" right before "large" gives the answer away. */
function mix(cards: Card[]): Card[] {
  const pool = shuffle(cards)
  const out: Card[] = []
  while (pool.length) {
    const recent = out.slice(-2).map((c) => c.group.id)
    out.push(...pool.splice(Math.max(0, pool.findIndex((c) => !recent.includes(c.group.id))), 1))
  }
  return out
}

/** The local calendar day, refreshed when the app comes back after midnight. */
function useToday(): string {
  const [day, setDay] = useState(() => localDay())
  useEffect(() => {
    const check = () => setDay(localDay())
    document.addEventListener('visibilitychange', check)
    const t = setInterval(check, 60_000)
    return () => { document.removeEventListener('visibilitychange', check); clearInterval(t) }
  }, [])
  return day
}

export async function saveAnswer(wordId: string, correct: boolean, scheduled: boolean): Promise<void> {
  await db.transaction('rw', db.progress, async () => {
    const prev = await db.progress.get(wordId)
    await db.progress.put(scheduled ? answerScheduled(prev, wordId, correct, localDay()) : answerFree(prev, wordId, correct))
  })
}

export async function toggleStar(groupId: string): Promise<void> {
  await db.transaction('rw', db.stars, async () => {
    if (await db.stars.get(groupId)) await db.stars.delete(groupId)
    else await db.stars.put({ groupId })
  })
}

function useStoreValue() {
  const today = useToday()
  const library = useLiveQuery(async () => {
    const [s, g, w] = await db.transaction('r', [db.sessions, db.groups, db.words], () =>
      Promise.all([db.sessions.toArray(), db.groups.toArray(), db.words.toArray()]))
    return buildLibrary(s, g, w)
  })
  const progressRows = useLiveQuery(() => db.progress.toArray())
  const starRows = useLiveQuery(() => db.stars.toArray())

  const progress = useMemo(() => new Map<string, Progress>(progressRows?.map((p) => [p.wordId, p])), [progressRows])
  const stars = useMemo(() => new Set(starRows?.map((s) => s.groupId)), [starRows])

  const due = useMemo(() => {
    if (!library) return []
    // Oldest session first, so new words arrive in the order the class met them.
    const ids = library.sessions.toReversed().flatMap((s) => library.groups.filter((g) => g.session === s).flatMap((g) => g.words.map((w) => w.id)))
    return dueToday(ids, progress, today)
  }, [library, progress, today])

  const summaries = useMemo(() => (library?.sessions ?? []).map((session): SessionSummary => {
    const ids = library!.groups.filter((g) => g.session === session).flatMap((g) => g.words.map((w) => w.id))
    return {
      session, total: ids.length,
      seen: ids.filter((id) => progress.has(id)).length,
      learned: ids.filter((id) => (progress.get(id)?.box ?? 1) >= 3).length,
    }
  }), [library, progress])

  /** Null means today's cards. */
  const deck = useCallback((sessionId: string | null) => {
    const cards = library!.cards
    return mix(sessionId === null
      ? due.map((id) => cards.get(id)!)
      : [...cards.values()].filter((c) => c.session.id === sessionId))
  }, [library, due])

  return { ready: !!library && !!progressRows && !!starRows, library: library ?? buildLibrary([], [], []), progress, stars, due, summaries, deck }
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null)
export const StoreProvider = ({ children }: { children: ReactNode }) =>
  <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>
export const useStore = () => useContext(Ctx)!
export const sessionName = (s: Session) => s.title ?? `جلسه‌ی ${s.number.toLocaleString('fa-IR', { useGrouping: false })}`
