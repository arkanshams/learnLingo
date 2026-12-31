import { Link } from 'wouter'
import { Mascot } from '../components/Mascot.tsx'
import { fa } from '../lib/fa.ts'
import { sessionName, useStore } from '../store.tsx'

export function Practice() {
  const { due, summaries } = useStore()
  const practicable = summaries.filter((s) => s.total > 0)
  const today = (
    <>
      <span className="text-2xl font-extrabold">کارت‌های امروز</span>
      <span className="mt-1 font-medium">{due.length ? `${fa(due.length)} تا کارت منتظرته` : 'تموم شد، فردا دوباره بیا'}</span>
    </>
  )
  if (!practicable.length) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center px-5 pb-28 text-center">
        <Mascot mood="sleep" className="w-48" />
        <h1 className="mt-6 text-2xl font-black">هنوز چیزی برای تمرین نیست</h1>
        <p className="mt-1 text-muted">کلمه‌ها که برسن، از همین‌جا شروع می‌کنیم.</p>
      </main>
    )
  }
  return (
    <main className="px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-32">
      <h1 className="text-3xl font-black">تمرین</h1>
      {due.length
        ? <Link href="/practice/today" className="squish mt-5 flex min-h-28 flex-col justify-center rounded-[32px] bg-[#ffc629] px-6 text-aubergine">{today}</Link>
        : <p className="mt-5 flex min-h-28 flex-col justify-center rounded-[32px] bg-surface px-6">{today}</p>}

      <h2 className="mt-9 text-xl font-extrabold">تمرین آزاد</h2>
      <p className="mt-1 text-muted">هر جلسه رو هر چند بار خواستی. برنامه‌ی مرور روزانه‌ات عوض نمی‌شه.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {practicable.map(({ session: s, total }) => (
          <Link key={s.id} href={`/practice/${s.id}`} data-tone={s.color}
            className="squish flex min-h-28 flex-col justify-between rounded-[28px] bg-tone p-4 text-aubergine">
            <span className="text-lg leading-snug font-extrabold">{sessionName(s)}</span>
            <span className="text-sm font-medium">{s.title ? `جلسه‌ی ${fa(s.number)}، ` : ''}{fa(total)} کلمه</span>
          </Link>
        ))}
      </div>
    </main>
  )
}
