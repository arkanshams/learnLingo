import { Link } from 'wouter'
import { MoonIcon, SunIcon } from '../components/Icons.tsx'
import { Mascot } from '../components/Mascot.tsx'
import { fa, jalaliLong, jalaliShort } from '../lib/fa.ts'
import { useOnline } from '../lib/online.ts'
import { toggleTheme, useTheme } from '../lib/theme.ts'
import { useStore } from '../store.tsx'

export function Home() {
  const { due, sessions } = useStore()
  const dark = useTheme() === 'dark'
  const online = useOnline()
  const done = due.length === 0

  return (
    <main className="pb-32">
      <section className="rounded-b-[44px] bg-hero px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-6">
        <header className="flex items-center justify-between">
          <span dir="ltr" className="font-en text-xl font-semibold">learn Lingo</span>
          <button type="button" onClick={toggleTheme} aria-label={dark ? 'حالت روشن' : 'حالت تاریک'}
            className="grid size-12 place-items-center rounded-full transition-transform active:scale-90">
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
        </header>

        <Mascot mood={!online ? 'offline' : done ? 'happy' : 'idle'} className="mx-auto mt-3 w-52" />

        <p className="mt-5 text-center font-medium">{jalaliLong()}</p>
        <h1 className="mt-1 text-center text-[2rem] leading-tight font-black text-balance">
          {done ? 'کارت‌های امروز تموم شد!' : `امروز ${fa(due.length)} تا کارت داری`}
        </h1>
        {!online && <p className="mt-2 text-center text-sm">اینترنت نداری، ولی تمرین سر جاشه.</p>}
        <Link href={done ? '/practice' : '/practice/today'}
          className="squish squish-deep mt-5 flex min-h-16 items-center justify-center rounded-full bg-action text-xl font-extrabold text-on-action">
          {done ? 'یه تمرین آزاد بزنیم' : 'بزن بریم'}
        </Link>
      </section>

      <section className="px-5 pt-8">
        <h2 className="text-xl font-extrabold">جلسه‌ها</h2>
        <ul className="mt-4 grid gap-5">
          {sessions.map(({ session: s, total, learned, seen }) => (
            <li key={s.id} data-tone={s.color}>
              <Link href={`/practice/${s.id}`} className="block transition-transform active:scale-[.97]">
                {/* Two bars, one above the other: the equals sign again. The lower one fills up. */}
                <span className="flex min-h-16 items-center gap-4 rounded-full bg-tone px-3 text-aubergine">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-xl font-black">{fa(s.number)}</span>
                  <span className="min-w-0 flex-1 truncate text-lg font-bold">{s.title ?? `جلسه‌ی ${fa(s.number)}`}</span>
                  <span className="shrink-0 pl-3 text-sm font-medium">{jalaliShort(s.date)}</span>
                </span>
                <span className="relative mt-1.5 flex h-9 items-center overflow-hidden rounded-full bg-tone-soft px-5">
                  <span className="absolute inset-y-0 right-0 rounded-full bg-tone opacity-45 dark:opacity-30" style={{ width: `${(learned / total) * 100}%` }} />
                  <span className="relative text-sm font-medium">
                    {seen === 0 ? `${fa(total)} کلمه‌ی تازه` : learned === 0 ? `تازه شروعش کردی، ${fa(total)} کلمه` : learned === total ? 'همه‌شون رو یاد گرفتی' : `${fa(learned)} تا از ${fa(total)} کلمه رو یاد گرفتی`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
