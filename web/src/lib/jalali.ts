import { jalaaliMonthLength, toGregorian, toJalaali } from 'jalaali-js'

export interface JalaliMonth { year: number; month: number }

export const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']
export const WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']

const pad = (n: number) => String(n).padStart(2, '0')

export function toIso(year: number, month: number, day: number): string {
  const g = toGregorian(year, month, day)
  return `${g.gy}-${pad(g.gm)}-${pad(g.gd)}`
}

export function fromIso(iso: string): { year: number; month: number; day: number } {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number]
  const j = toJalaali(y, m, d)
  return { year: j.jy, month: j.jm, day: j.jd }
}

export const shiftMonth = ({ year, month }: JalaliMonth, by: number): JalaliMonth => {
  const n = year * 12 + month - 1 + by
  return { year: Math.floor(n / 12), month: (n % 12) + 1 }
}

/** Days of a month with the number of empty cells before the first (weeks start on Saturday). */
export function monthGrid({ year, month }: JalaliMonth): { lead: number; days: string[] } {
  const days = Array.from({ length: jalaaliMonthLength(year, month) }, (_, i) => toIso(year, month, i + 1))
  return { lead: (new Date(`${days[0]}T12:00:00Z`).getUTCDay() + 1) % 7, days }
}
