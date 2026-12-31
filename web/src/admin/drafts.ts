import { lineIssues, mergeMeanings, parseText, wordKey, type ImportItem, type LineIssue } from '@learn-lingo/shared'
import type { FullGroup } from '../store.tsx'

export type Decision =
  | { kind: 'merge'; groupId: string }
  | { kind: 'separate'; from: string[] }
  | { kind: 'skip' }

export interface Draft {
  line: number
  raw: string
  /** Edited as text, exactly like the pasted form: big = large */
  english: string
  meaningFa: string
  repeated: string[]
  decision: Decision | null
  /** Set when this line was folded into an earlier line of the same paste. */
  joined: number | null
}

export interface Review {
  words: string[]
  issues: LineIssue[]
  /** Saved groups that already have one of these words. */
  saved: FullGroup[]
  /** An earlier line of this paste with one of these words. */
  earlier: Draft | null
  status: 'ready' | 'broken' | 'undecided' | 'skipped'
}

export const makeDrafts = (text: string): Draft[] =>
  parseText(text).map((p) => ({
    line: p.line, raw: p.raw, english: p.words.join(' = '), meaningFa: p.meaningFa, repeated: p.repeated, decision: null, joined: null,
  }))

/** Reads the English box. Persian typed there stays visible as a bad word instead of vanishing. */
export function englishWords(english: string): string[] {
  const seen = new Set<string>()
  return english.split(/[=＝,،;؛]+/).map((w) => w.replace(/\s+/g, ' ').trim())
    .filter((w) => w && !seen.has(wordKey(w)) && seen.add(wordKey(w)))
}

const lineId = (d: Draft) => `line:${d.line}`

export function review(drafts: readonly Draft[], groups: readonly FullGroup[]): Review[] {
  const saved = new Map<string, FullGroup[]>()
  for (const g of groups) for (const w of g.words) saved.set(wordKey(w.text), [...(saved.get(wordKey(w.text)) ?? []), g])
  const pasted = new Map<string, Draft>()

  return drafts.map((d) => {
    const words = englishWords(d.english)
    if (d.joined !== null || d.decision?.kind === 'skip') return { words, issues: [], saved: [], earlier: null, status: 'skipped' }
    const issues = lineIssues({ words, meaningFa: d.meaningFa })
    const keys = words.map(wordKey)
    const hits = [...new Set(keys.flatMap((k) => saved.get(k) ?? []))]
    const earlier = keys.map((k) => pasted.get(k)).find((x) => x !== undefined) ?? null
    for (const k of keys) if (!pasted.has(k)) pasted.set(k, d)

    const conflicts = [...hits.map((g) => g.group.id), ...(earlier ? [lineId(earlier)] : [])]
    const { decision } = d
    const decided = !conflicts.length
      || (decision?.kind === 'merge' && hits.some((g) => g.group.id === decision.groupId))
      || (decision?.kind === 'separate' && conflicts.every((c) => decision.from.includes(c)))
    return { words, issues, saved: hits, earlier, status: issues.length ? 'broken' : decided ? 'ready' : 'undecided' }
  })
}

export const keepSeparate = (r: Review): Decision =>
  ({ kind: 'separate', from: [...r.saved.map((g) => g.group.id), ...(r.earlier ? [lineId(r.earlier)] : [])] })

/** Moves a line's words and meaning into the earlier line it repeats. */
export function joinLines(drafts: readonly Draft[], from: Draft, into: Draft): Draft[] {
  return drafts.map((d) => {
    if (d.line === into.line) {
      return { ...d, english: englishWords(`${d.english} = ${from.english}`).join(' = '), meaningFa: mergeMeanings(d.meaningFa, from.meaningFa) }
    }
    return d.line === from.line ? { ...d, joined: into.line } : d
  })
}

export function toItems(drafts: readonly Draft[], reviews: readonly Review[]): ImportItem[] {
  return drafts.flatMap((d, i): ImportItem[] => {
    const r = reviews[i]!
    if (r.status !== 'ready') return []
    if (d.decision?.kind === 'merge') {
      const { groupId } = d.decision
      const target = r.saved.find((g) => g.group.id === groupId)
      if (target) return [{ action: 'merge', groupId, words: r.words, meaningFa: mergeMeanings(target.group.meaningFa, d.meaningFa) }]
    }
    return [{
      action: 'create', words: r.words, meaningFa: d.meaningFa,
      separateFrom: d.decision?.kind === 'separate' ? d.decision.from.filter((x) => !x.startsWith('line:')) : [],
    }]
  })
}
