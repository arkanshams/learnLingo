import { Link } from 'wouter'
import { MoonIcon, SunIcon } from '../components/Icons.tsx'
import { InstallCard } from '../components/InstallCard.tsx'
import { Mascot, type Mood } from '../components/Mascot.tsx'
import { fa, jalaliLong, jalaliShort } from '../lib/fa.ts'
import { useOnline } from '../lib/online.ts'
import { syncNow, useSyncState } from '../lib/sync.ts'
import { toggleTheme, useTheme } from '../lib/theme.ts'
import { useUpdate } from '../lib/update.ts'
import { sessionName, useStore } from '../store.tsx'

const button = 'squish squish-deep mt-5 flex min-h-16 w-full items-center justify-center rounded-full bg-action text-xl font-extrabold text-on-action'

function Hero() {
  const { due, library } = useStore()
  const online = useOnline()
  const sync = useSyncState()

  let mood: Mood = 'idle'
  let title = ''
  let note = ''
  let action
  if (library.cards.size === 0) {
    if (sync === 'syncing') title = 'دارم کلمه‌ها رو میارم…'
    else if (sync === 'failed') {
      mood = 'offline'
      title = 'کلمه‌ها هنوز نرسیدن'
      note = 'فقط برای بار اول اینترنت لازمه. بعدش آفلاین هم کار می‌کنه.'
      action = <button type="button" className={button} onClick={() => void syncNow()}>دوباره امتحان کن</button>
    } else {
      mood = 'sleep'
      title = 'هنوز کلمه‌ای نداریم'
      note = 'بعد از اولین جلسه، کلمه‌ها همین‌جا پیداشون می‌شه.'
    }
  } else {
    const done = due.length === 0
    mood = !online ? 'offline' : done ? 'happy' : 'idle'
    title = done ? 'کارت‌های امروز تموم شد!' : `امروز ${fa(due.length)} تا کارت داری`
    note = online ? '' : 'اینترنت نداری، ولی تمرین سر جاشه.'
    action = <Link href={done ? '/practice' : '/practice/today'} className={button}>{done ? 'یه تمرین آزاد بزنیم' : 'بزن بریم'}</Link>
  }
  return (
    <>
      <Mascot mood={mood} className="mx-auto mt-3 w-52" />
      <p className="mt-5 text-center font-medium">{jalaliLong()}</p>
      <h1 className="mt-1 text-center text-[2rem] leading-tight font-black text-balance">{title}</h1>
      {note && <p className="mt-2 text-center text-balance">{note}</p>}
      {action}
    </>
  )
}

export function Home() {
  const { summaries } = useStore()
  const dark = useTheme() === 'dark'
  const update = useUpdate()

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
        <Hero />
      </section>

      {update && (
        <button type="button" onClick={update} className="squish mx-5 mt-6 flex min-h-14 w-[calc(100%-2.5rem)] items-center justify-between rounded-full bg-surface px-6 font-bold">
          <span>نسخه‌ی تازه آماده‌ست</span><span className="shrink-0 rounded-full bg-[#ffc629] px-4 py-1.5 text-aubergine">تازه‌اش کن</span>
        </button>
      )}
      <InstallCard />

      {summaries.length > 0 && (
        <section className="px-5 pt-8">
          <h2 className="text-xl font-extrabold">جلسه‌ها</h2>
          <ul className="mt-4 grid gap-5">
            {summaries.map(({ session: s, total, learned, seen }) => (
              <li key={s.id} data-tone={s.color}>
                <Link href={total ? `/practice/${s.id}` : `/words?session=${s.id}`} className="block transition-transform active:scale-[.97]">
                  {/* Two bars, one above the other: the equals sign again. The lower one fills up. */}
                  <span className="flex min-h-16 items-center gap-4 rounded-full bg-tone px-3 text-aubergine">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-xl font-black">{fa(s.number)}</span>
                    <span className="min-w-0 flex-1 truncate text-lg font-bold">{sessionName(s)}</span>
                    <span className="shrink-0 pl-3 text-sm font-medium">{jalaliShort(s.date)}</span>
                  </span>
                  <span className="relative mt-1.5 flex h-9 items-center overflow-hidden rounded-full bg-tone-soft px-5">
                    <span className="absolute inset-y-0 right-0 rounded-full bg-tone opacity-45 dark:opacity-30" style={{ width: `${total ? (learned / total) * 100 : 0}%` }} />
                    <span className="relative text-sm font-medium">
                      {total === 0 ? 'هنوز کلمه‌ای نداره'
                        : seen === 0 ? `${fa(total)} کلمه‌ی تازه`
                        : learned === 0 ? `تازه شروعش کردی، ${fa(total)} کلمه`
                        : learned === total ? 'همه‌شون رو یاد گرفتی'
                        : `${fa(learned)} تا از ${fa(total)} کلمه رو یاد گرفتی`}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
