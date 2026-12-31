export const fa = (n: number) => n.toLocaleString('fa-IR', { useGrouping: false })

const fmt = (o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('fa-IR-u-ca-persian', o)
const long = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const short = fmt({ day: 'numeric', month: 'long' })

/** Intl's order for weekday + date reads oddly in Persian, so assemble it by hand. */
export function jalaliLong(d = new Date()): string {
  const p = Object.fromEntries(long.formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.weekday} ${p.day} ${p.month}`
}

export function jalaliShort(iso: string): string {
  const p = Object.fromEntries(short.formatToParts(new Date(`${iso}T12:00:00`)).map((x) => [x.type, x.value]))
  return `${p.day} ${p.month}`
}
