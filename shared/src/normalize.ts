const ARABIC_TO_PERSIAN: Record<string, string> = { 'ي': 'ی', 'ى': 'ی', 'ك': 'ک', 'ة': 'ه', 'ە': 'ه', 'ٱ': 'ا' }

/** Persian text as it should be stored: Persian ی and ک, tidy spaces, half-spaces kept. */
export function cleanFa(s: string): string {
  return s
    .replace(/[يىك]/g, (c) => ARABIC_TO_PERSIAN[c]!)
    .replace(/[\u200b\u200d-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ ?\u200c+ ?/g, '\u200c')
    .replace(/^[\s\u200c]+|[\s\u200c]+$/g, '')
}

export function cleanEn(s: string): string {
  return s
    .replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Folds spelling variants that should count as the same text: letter case, Arabic
 * vs Persian letters and digits, vowel marks, آ/أ/ا. Half-spaces become spaces.
 */
export function fold(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/[\p{Mn}\u0640\u200b\u200d-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu, '')
    .replace(/[يىكةەٱ]/g, (c) => ARABIC_TO_PERSIAN[c]!)
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[\s\u200c]+/g, ' ')
    .trim()
    .toLowerCase()
}

/** Fold plus no spaces or hyphens, so «می‌روم», «می روم» and «میروم» all match. */
export const searchKey = (s: string): string => fold(s).replace(/[\s\-‐-―]/g, '')

/** Identity of an English word: decides whether it "already exists". */
export const wordKey = (s: string): string => fold(s).replace(/[\s\-‐-―]+/g, ' ')

/** «تسلیم شدن، رها کردن» → its separate meanings. */
export const meaningParts = (meaning: string): string[] =>
  meaning.split(/[،,؛;/]|\sیا\s/).map(cleanFa).filter(Boolean)

/** Adds the meanings from `extra` that `base` does not already have. */
export function mergeMeanings(base: string, extra: string): string {
  const seen = new Set(meaningParts(base).map(searchKey))
  const added = meaningParts(extra).filter((p) => !seen.has(searchKey(p)) && seen.add(searchKey(p)))
  return [cleanFa(base), ...added].filter(Boolean).join('، ')
}
