import { describe, expect, it } from 'vitest'
import { fold, mergeMeanings, meaningParts, search, searchKey, searchKeys, wordKey } from '../src/index.ts'

describe('normalization', () => {
  it.each([
    ['ي and ی', 'زيبايي', 'زیبایی'],
    ['ك and ک', 'كوچك', 'کوچک'],
    ['half-space, space, joined', 'می‌روم', 'می روم'],
    ['half-space and joined', 'می‌روم', 'میروم'],
    ['vowel marks', 'مُهِمّ', 'مهم'],
    ['alef with and without hat', 'آرام', 'ارام'],
    ['tatweel', 'بـــزرگ', 'بزرگ'],
    ['letter case', 'Give Up', 'give up'],
    ['curly apostrophe', 'don’t', "don't"],
    ['digits', '۱۲', '12'],
    ['accents', 'café', 'cafe'],
  ])('%s', (_, a, b) => expect(searchKey(a)).toBe(searchKey(b)))

  it('keeps different words different', () => {
    expect(fold('کار')).not.toBe(fold('کارت'))
    expect(wordKey('give up')).not.toBe(wordKey('give in'))
    expect(wordKey('Well-Known')).toBe(wordKey('well known'))
  })

  it('splits and merges meanings', () => {
    expect(meaningParts('تسلیم شدن، رها کردن یا ول کردن')).toEqual(['تسلیم شدن', 'رها کردن', 'ول کردن'])
    expect(mergeMeanings('تسلیم شدن، رها کردن', 'رها‌کردن، ترك کردن')).toBe('تسلیم شدن، رها کردن، ترک کردن')
  })
})

describe('search', () => {
  const items = [
    { id: 'enlarge', keys: searchKeys(['enlarge', 'بزرگ کردن']) },
    { id: 'large', keys: searchKeys(['large', 'big', 'بزرگ']) },
    { id: 'quit', keys: searchKeys(['give up', 'رها‌کردن']) },
  ]
  const ids = (q: string) => search(items, q).map((x) => x.id)
  it('finds English and Persian, best match first', () => {
    expect(ids('LARGE')).toEqual(['large', 'enlarge'])
    expect(ids('بزرگ')).toEqual(['large', 'enlarge'])
    expect(ids('رها کر')).toEqual(['quit'])
    expect(ids('giveup')).toEqual(['quit'])
    expect(ids('xyz')).toEqual([])
    expect(ids('  ')).toHaveLength(3)
  })
})
