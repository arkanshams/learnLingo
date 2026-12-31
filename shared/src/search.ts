import { searchKey } from './normalize.ts'

export interface Searchable { keys: string[] }

export const searchKeys = (texts: string[]): string[] => texts.map(searchKey)

/** Matches anywhere in a word or meaning; whole and leading matches come first. */
export function search<T extends Searchable>(items: readonly T[], query: string): T[] {
  const q = searchKey(query)
  if (!q) return [...items]
  const ranked: T[][] = [[], [], []]
  for (const item of items) {
    let best = 3
    for (const k of item.keys) {
      const at = k.indexOf(q)
      if (at === -1) continue
      best = Math.min(best, k === q ? 0 : at === 0 ? 1 : 2)
    }
    if (best < 3) ranked[best]!.push(item)
  }
  return ranked.flat()
}
