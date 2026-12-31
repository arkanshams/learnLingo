import { Link } from 'wouter'
import { fa } from '../lib/fa.ts'
import { useStore } from '../store.tsx'

export function Practice() {
  const { due, sessions } = useStore()
  return (
    <main className="px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-32">
      <h1 className="text-3xl font-black">تمرین</h1>
      <Link href={due.length ? '/practice/today' : '/'}
        className="squish mt-5 flex min-h-28 flex-col justify-center rounded-[32px] bg-[#ffc629] px-6 text-aubergine">
        <span className="text-2xl font-extrabold">کارت‌های امروز</span>
        <span className="mt-1 font-medium">{due.length ? `${fa(due.length)} تا کارت منتظرته` : 'تموم شد، فردا دوباره بیا'}</span>
      </Link>

      <h2 className="mt-9 text-xl font-extrabold">تمرین آزاد</h2>
      <p className="mt-1 text-muted">هر جلسه رو هر چند بار خواستی. برنامه‌ی مرور روزانه‌ات عوض نمی‌شه.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {sessions.map(({ session: s, total }) => (
          <Link key={s.id} href={`/practice/${s.id}`} data-tone={s.color}
            className="squish flex min-h-28 flex-col justify-between rounded-[28px] bg-tone p-4 text-aubergine">
            <span className="text-lg leading-snug font-extrabold">{s.title ?? `جلسه‌ی ${fa(s.number)}`}</span>
            <span className="text-sm font-medium">{s.title ? `جلسه‌ی ${fa(s.number)}، ` : ''}{fa(total)} کلمه</span>
          </Link>
        ))}
      </div>
    </main>
  )
}
