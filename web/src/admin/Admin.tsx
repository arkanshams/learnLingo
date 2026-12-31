import { useCallback, useEffect, useState } from 'react'
import { Link, Route, Switch } from 'wouter'
import { PlusIcon } from '../components/Icons.tsx'
import { Mascot } from '../components/Mascot.tsx'
import { fa, jalaliShort } from '../lib/fa.ts'
import { syncNow } from '../lib/sync.ts'
import { sessionName, useStore } from '../store.tsx'
import { ApiError, call, explain } from './api.ts'
import { Import } from './Import.tsx'
import { SessionPage } from './Session.tsx'
import { Button, Field, Page, Problem } from './ui.tsx'

type Access = 'checking' | 'in' | 'out' | 'offline'

export default function Admin() {
  const [access, setAccess] = useState<Access>('checking')
  const check = useCallback(async () => {
    setAccess('checking')
    try {
      await call('GET', '/me')
      await syncNow()
      setAccess('in')
    } catch (e) {
      setAccess(e instanceof ApiError && e.status === 401 ? 'out' : 'offline')
    }
  }, [])
  useEffect(() => { void check() }, [check])
  const onLogout = useCallback(() => setAccess('out'), [])

  if (access === 'checking') return <main className="min-h-dvh" aria-busy="true" />
  if (access === 'offline') {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-3 px-5 text-center">
        <Mascot mood="offline" className="w-48" />
        <h1 className="mt-3 text-2xl font-black">پنل مدیر اینترنت لازم داره</h1>
        <Button kind="main" className="min-h-14" onClick={() => void check()}>دوباره امتحان کن</Button>
      </main>
    )
  }
  if (access === 'out') return <Login onIn={() => void check()} />
  return (
    <Switch>
      <Route path="/admin/import"><Import onLogout={onLogout} /></Route>
      <Route path="/admin/session/:id">{({ id }) => <SessionPage key={id} id={id} onLogout={onLogout} />}</Route>
      <Route><Sessions onLogout={onLogout} /></Route>
    </Switch>
  )
}

function Login({ onIn }: { onIn(): void }) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <main className="flex min-h-dvh flex-col justify-center px-5">
      <Mascot className="mx-auto w-40" />
      <h1 className="mt-5 text-center text-2xl font-black">ورود مدیر</h1>
      <form className="mt-6 grid gap-4 rounded-[32px] bg-surface p-5" onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError('')
        try {
          await call('POST', '/login', { password })
          onIn()
        } catch (x) {
          setError(explain(x))
          setBusy(false)
        }
      }}>
        <Field label="رمز" type="password" name="password" autoComplete="current-password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <Problem>{error}</Problem>}
        <Button type="submit" kind="main" disabled={busy || !password} className="min-h-14 text-lg">ورود</Button>
      </form>
    </main>
  )
}

function Sessions({ onLogout }: { onLogout(): void }) {
  const { library } = useStore()
  return (
    <Page title="مدیریت کلمه‌ها" back="/" action={<Button onClick={() => void call('POST', '/logout').catch(() => {}).finally(onLogout)}>خروج</Button>}>
      <Link href="/admin/import" className="squish squish-deep flex min-h-16 items-center justify-center gap-2 rounded-full bg-action text-lg font-extrabold text-on-action"><PlusIcon />ورود گروهی کلمات</Link>
      {library.sessions.length === 0 && <p className="text-muted">هنوز جلسه‌ای نیست. با ورود گروهی، اولین جلسه هم ساخته می‌شه.</p>}
      <ul className="grid gap-2.5">
        {library.sessions.map((s) => (
          <li key={s.id} data-tone={s.color}>
            <Link href={`/admin/session/${s.id}`} className="flex min-h-16 items-center gap-4 rounded-full bg-tone px-3 text-aubergine">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-xl font-black">{fa(s.number)}</span>
              <span className="min-w-0 flex-1 truncate text-lg font-bold">{sessionName(s)}</span>
              <span className="shrink-0 pl-3 text-sm font-medium">{fa(library.groups.filter((g) => g.session === s).length)} گروه، {jalaliShort(s.date)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  )
}
