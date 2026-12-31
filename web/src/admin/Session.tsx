import type { SessionInput } from '@learn-lingo/shared'
import { useState } from 'react'
import { Link, useLocation } from 'wouter'
import { EditIcon, PlusIcon, TrashIcon } from '../components/Icons.tsx'
import { fa } from '../lib/fa.ts'
import { toast } from '../lib/toast.ts'
import { sessionName, useStore, type FullGroup } from '../store.tsx'
import { api, ApiError, explain } from './api.ts'
import { SessionFields } from './Import.tsx'
import { Button, Confirm, Field, field, Page, Problem, Sheet } from './ui.tsx'

type Open = { kind: 'edit-session' } | { kind: 'delete-session' } | { kind: 'edit'; item: FullGroup } | { kind: 'delete'; item: FullGroup }

export function SessionPage({ id, onLogout }: { id: string; onLogout(): void }) {
  const { library } = useStore()
  const [, go] = useLocation()
  const [open, setOpen] = useState<Open | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const session = library.sessions.find((s) => s.id === id)
  const groups = library.groups.filter((g) => g.session.id === id)

  const run = async (job: () => Promise<unknown>, done: string, after?: () => void) => {
    setBusy(true)
    setError('')
    try {
      await job()
      setOpen(null)
      toast(done)
      after?.()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onLogout()
      setError(explain(e))
    } finally {
      setBusy(false)
    }
  }
  const close = () => { setOpen(null); setError('') }

  if (!session) return <Page title="این جلسه نیست" back="/admin"><p>شاید حذف شده باشه.</p></Page>
  return (
    <Page title={sessionName(session)} back="/admin"
      action={<button type="button" aria-label="ویرایش جلسه" onClick={() => setOpen({ kind: 'edit-session' })} className="grid size-12 place-items-center rounded-full"><EditIcon /></button>}>
      <Link href={`/admin/import?session=${id}`} className="squish squish-deep flex min-h-14 items-center justify-center gap-2 rounded-full bg-action font-extrabold text-on-action"><PlusIcon />افزودن کلمه به این جلسه</Link>
      {groups.length === 0 && <p className="text-muted">هنوز کلمه‌ای توی این جلسه نیست.</p>}
      <ul className="grid gap-2.5" data-tone={session.color}>
        {groups.map((g) => (
          <li key={g.group.id} className="flex items-center gap-1 rounded-[24px] bg-surface py-2 pr-4 pl-2">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{g.group.meaningFa}</p>
              <p dir="ltr" lang="en" className="text-right font-en text-lg break-words">{g.words.map((w) => w.text).join(' = ')}</p>
            </div>
            <button type="button" aria-label={`ویرایش ${g.group.meaningFa}`} onClick={() => setOpen({ kind: 'edit', item: g })} className="grid size-12 shrink-0 place-items-center rounded-full"><EditIcon /></button>
            <button type="button" aria-label={`حذف ${g.group.meaningFa}`} onClick={() => setOpen({ kind: 'delete', item: g })} className="grid size-12 shrink-0 place-items-center rounded-full"><TrashIcon /></button>
          </li>
        ))}
      </ul>
      <Button onClick={() => setOpen({ kind: 'delete-session' })} className="justify-self-start"><TrashIcon />حذف کل جلسه</Button>
      {error && open?.kind.startsWith('delete') && <Problem>{error}</Problem>}

      {open?.kind === 'edit-session' && (
        <EditSession value={{ number: session.number, title: session.title, date: session.date }} {...{ busy, error }} onClose={close}
          onSave={(v) => void run(() => api.updateSession(id, v), 'جلسه ذخیره شد')} />
      )}
      {open?.kind === 'edit' && (
        <EditGroup item={open.item} {...{ busy, error }} onClose={close}
          onSave={(sessionId, meaningFa, words) => void run(() => api.updateGroup(open.item.group.id, { sessionId, meaningFa, words }), 'گروه ذخیره شد')} />
      )}
      {open?.kind === 'delete' && (
        <Confirm title={`«${open.item.group.meaningFa}» حذف بشه؟`} text={`${fa(open.item.words.length)} کلمه از گوشی همه پاک می‌شه.`} yes="حذفش کن" busy={busy} onClose={close}
          onYes={() => void run(() => api.deleteGroup(open.item.group.id), 'گروه حذف شد')} />
      )}
      {open?.kind === 'delete-session' && (
        <Confirm title={`${sessionName(session)} حذف بشه؟`} text={`هر ${fa(groups.length)} گروهش هم از گوشی همه پاک می‌شه. این کار برگشت نداره.`} yes="کل جلسه رو حذف کن" busy={busy} onClose={close}
          onYes={() => void run(() => api.deleteSession(id), 'جلسه حذف شد', () => go('/admin'))} />
      )}
    </Page>
  )
}

function EditSession({ value, busy, error, onSave, onClose }: { value: SessionInput; busy: boolean; error: string; onSave(v: SessionInput): void; onClose(): void }) {
  const [v, setV] = useState(value)
  return (
    <Sheet title="ویرایش جلسه" onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); onSave(v) }}>
        <SessionFields value={v} onChange={setV} />
        {error && <Problem>{error}</Problem>}
        <Button type="submit" kind="main" disabled={busy || !v.number} className="min-h-14">ذخیره‌ی جلسه</Button>
        <Button kind="page" onClick={onClose} className="min-h-14">بی‌خیال</Button>
      </form>
    </Sheet>
  )
}

function EditGroup({ item, busy, error, onSave, onClose }: {
  item: FullGroup; busy: boolean; error: string; onSave(sessionId: string, meaningFa: string, words: { id?: string; text: string }[]): void; onClose(): void
}) {
  const { library } = useStore()
  const [meaning, setMeaning] = useState(item.group.meaningFa)
  const [sessionId, setSessionId] = useState(item.session.id)
  const [words, setWords] = useState<{ key: string; id?: string; text: string }[]>(() => item.words.map((w) => ({ key: w.id, id: w.id, text: w.text })))
  const filled = words.filter((w) => w.text.trim())
  return (
    <Sheet title="ویرایش گروه" onClose={onClose}>
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); onSave(sessionId, meaning, filled.map(({ id, text }) => (id ? { id, text } : { text }))) }}>
        <fieldset className="grid gap-2">
          <legend className="mb-1.5 text-sm font-bold">کلمه‌ها</legend>
          {words.map((w, i) => (
            <div key={w.key} className="flex gap-1">
              <input dir="ltr" lang="en" aria-label={`کلمه‌ی ${fa(i + 1)}`} maxLength={80} value={w.text} spellCheck={false} autoCapitalize="off" className={`${field} font-en text-lg`}
                onChange={(e) => setWords(words.map((x) => (x === w ? { ...x, text: e.target.value } : x)))} />
              <button type="button" aria-label={`برداشتن ${w.text}`} onClick={() => setWords(words.filter((x) => x !== w))} className="grid size-12 shrink-0 place-items-center rounded-full"><TrashIcon /></button>
            </div>
          ))}
          <Button kind="page" className="justify-self-start" onClick={() => setWords([...words, { key: crypto.randomUUID?.() ?? String(Math.random()), text: '' }])}><PlusIcon />یه کلمه‌ی دیگه</Button>
        </fieldset>
        <Field label="معنی فارسی" maxLength={400} value={meaning} onChange={(e) => setMeaning(e.target.value)} />
        <label className="grid gap-1.5">
          <span className="text-sm font-bold">جلسه</span>
          <select value={sessionId} onChange={(e) => setSessionId(e.target.value)} className={field}>
            {library.sessions.map((s) => <option key={s.id} value={s.id}>جلسه‌ی {fa(s.number)}{s.title ? `، ${s.title}` : ''}</option>)}
          </select>
        </label>
        {error && <Problem>{error}</Problem>}
        <Button type="submit" kind="main" disabled={busy || !filled.length || !meaning.trim()} className="min-h-14">ذخیره‌ی گروه</Button>
        <Button kind="page" onClick={onClose} className="min-h-14">بی‌خیال</Button>
      </form>
    </Sheet>
  )
}
