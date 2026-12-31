import { cleanEn, cleanFa, mergeMeanings, wordKey } from './normalize.ts'

export interface ParsedLine {
  /** 1-based line number in the pasted text. */
  line: number
  raw: string
  words: string[]
  meaningFa: string
  /** Words written twice on the same line; only the first one is kept. */
  repeated: string[]
}

export type LineIssue = 'no-meaning' | 'no-english'

const FA = /[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufefc]/u
const FA_LETTER = /(?=\p{L})[\u0600-\u06ff\u0750-\u077f\ufb50-\ufdff\ufe70-\ufefc]/u
const LATIN = /\p{Script=Latin}/u
const DIGIT = '[0-9۰-۹٠-٩]'
const NUMBERED = new RegExp(`^\\s*(?:[([]\\s*${DIGIT}+\\s*[)\\]]|${DIGIT}+\\s*[.)\\]:\\-–—_،/])\\s*`)
const BARE_NUMBER = new RegExp(`^\\s*(${DIGIT}+)\\s+(?=\\p{L})`, 'u')
const BULLET = /^\s*[•●▪◦*–—-]\s*/

const toNumber = (s: string) =>
  Number(s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 0xf)))

const trimEdges = (s: string): string => {
  let t = s.replace(/^[\s,،;؛:.=|)\]»"“”]+|[\s,،;؛:.=|([«"“”]+$/g, '')
  const wrapped = /^[([«](.*)[)\]»]$/su.exec(t)
  if (wrapped && !/[()[\]«»]/.test(wrapped[1]!)) t = wrapped[1]!
  const open = /^[([«]/.test(t) && !/[)\]»]/.test(t)
  const close = /[)\]»]$/.test(t) && !/[([«]/.test(t)
  return (open ? t.slice(1) : close ? t.slice(0, -1) : t).trim()
}

/** Cuts a piece like "large بزرگ" where someone forgot the "=" between scripts. */
function splitScripts(piece: string): { fa: boolean; text: string }[] {
  const runs: { fa: boolean | null; text: string }[] = []
  // Punctuation glued to a word of the other script still separates: "big(بزرگ)".
  const tokens = piece
    .replace(/(\p{Script=Latin}[^\p{L}\s]*)(?=\p{Script=Arabic})/gu, '$1 ')
    .replace(/(\p{Script=Arabic}[^\p{L}\s]*)(?=\p{Script=Latin})/gu, '$1 ')
    .split(/\s+/)
  for (const token of tokens) {
    if (!token) continue
    const fa = FA_LETTER.test(token) ? true : LATIN.test(token) ? false : null
    const last = runs.at(-1)
    if (last && (fa === null || last.fa === null || last.fa === fa)) {
      last.text += ` ${token}`
      last.fa ??= fa
    } else runs.push({ fa, text: token })
  }
  return runs.map((r) => ({ fa: r.fa ?? FA.test(r.text), text: r.text }))
}

function parseLine(raw: string, line: number, bareNumbers: boolean): ParsedLine {
  let text = raw.replace(BULLET, '').replace(NUMBERED, '')
  if (bareNumbers) text = text.replace(BARE_NUMBER, '')
  const words: string[] = []
  const repeated: string[] = []
  const seen = new Set<string>()
  let meaningFa = ''
  for (const piece of text.split(/[=＝]+/)) {
    for (const run of splitScripts(piece)) {
      if (run.fa) {
        meaningFa = mergeMeanings(meaningFa, trimEdges(run.text))
        continue
      }
      for (const part of run.text.split(/[,،;؛]/)) {
        const word = cleanEn(trimEdges(part))
        if (!word) continue
        const key = wordKey(word)
        if (seen.has(key)) repeated.push(word)
        else { seen.add(key); words.push(word) }
      }
    }
  }
  return { line, raw, words, meaningFa: cleanFa(meaningFa), repeated }
}

/** Turns a pasted list into one draft group per non-blank line. No line is ever dropped. */
export function parseText(text: string): ParsedLine[] {
  const lines = text.split(/\r\n|[\n\r\u2028\u2029]/)
    .map((raw, i) => ({ raw: raw.trim(), line: i + 1 }))
    .filter((l) => l.raw.replace(/[\u200b-\u200f\ufeff]/g, '') !== '')
  // "1 big" is a line number only if the numbers count up; "24 hours" alone is not.
  const bare = lines.map((l) => BARE_NUMBER.exec(l.raw)?.[1]).filter((n) => n !== undefined).map(toNumber)
  const bareNumbers = bare.length >= 2 && bare.every((n, i) => i === 0 || n > bare[i - 1]!)
  return lines.map((l) => parseLine(l.raw, l.line, bareNumbers))
}

/** A piece with no Latin letter ("12", "***") stays in `words` and is reported here. */
export function lineIssues(d: { words: string[]; meaningFa: string }): LineIssue[] {
  const issues: LineIssue[] = []
  if (!FA_LETTER.test(d.meaningFa)) issues.push('no-meaning')
  if (!d.words.length || !d.words.every((w) => LATIN.test(w))) issues.push('no-english')
  return issues
}
