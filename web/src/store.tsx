import {
  answerFree, answerScheduled, dueToday, localDay,
  type Group, type Progress, type Session, type Word,
} from '@learn-lingo/shared'
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import * as sample from './data/sample.ts'

export interface Card { word: Word; group: Group; session: Session; synonyms: Word[] }

const groupById = new Map(sample.groups.map((g) => [g.id, g]))
const sessionById = new Map(sample.sessions.map((s) => [s.id, s]))
const cards = new Map<string, Card>(sample.words.map((word) => {
  const group = groupById.get(word.groupId)!
  return [word.id, {
    word, group, session: sessionById.get(group.sessionId)!,
    synonyms: sample.words.filter((w) => w.groupId === group.id && w.id !== word.id),
  }]
}))

/** Shuffle, then pull synonyms apart: "big" right before "large" gives the answer away. */
function mix(ids: string[]): Card[] {
  const pool = ids.map((id) => cards.get(id)!)
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j]!, pool[i]!]
  }
  const out: Card[] = []
  while (pool.length) {
    const recent = out.slice(-2).map((c) => c.group.id)
    const at = pool.findIndex((c) => !recent.includes(c.group.id))
    out.push(...pool.splice(Math.max(0, at), 1))
  }
  return out
}

function useStoreValue() {
  const [progress, setProgress] = useState(() => new Map(sample.progress.map((p) => [p.wordId, p])))

  const due = useMemo(
    () => dueToday(sample.words.map((w) => w.id), progress, localDay()), [progress])

  const sessions = useMemo(() => sample.sessions.toReversed().map((session) => {
    const ids = [...cards.values()].filter((c) => c.session.id === session.id).map((c) => c.word.id)
    return { session, total: ids.length, seen: ids.filter((id) => progress.has(id)).length, learned: ids.filter((id) => (progress.get(id)?.box ?? 1) >= 3).length }
  }), [progress])

  const answer = useCallback((wordId: string, correct: boolean, scheduled: boolean) =>
    setProgress((old) => {
      const prev = old.get(wordId)
      const next: Progress = scheduled
        ? answerScheduled(prev, wordId, correct, localDay())
        : answerFree(prev, wordId, correct)
      return new Map(old).set(wordId, next)
    }), [])

  const deck = useCallback((sessionId: string | null) => mix(
    sessionId ? [...cards.values()].filter((c) => c.session.id === sessionId).map((c) => c.word.id) : due,
  ), [due])

  return { due, sessions, answer, deck }
}

const Ctx = createContext<ReturnType<typeof useStoreValue> | null>(null)
export const StoreProvider = ({ children }: { children: ReactNode }) =>
  <Ctx.Provider value={useStoreValue()}>{children}</Ctx.Provider>
export const useStore = () => useContext(Ctx)!
