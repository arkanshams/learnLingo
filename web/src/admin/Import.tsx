import { localDay, mergeMeanings, type SessionInput } from '@learn-lingo/shared'
import { useMemo, useState } from 'react'
import { useLocation, useSearch } from 'wouter'
import { fa } from '../lib/fa.ts'
import { syncNow } from '../lib/sync.ts'
import { toast } from '../lib/toast.ts'
import { sessionName, useStore, type FullGroup } from '../store.tsx'
import { api, ApiError, explain } from './api.ts'
import { DatePicker } from './DatePicker.tsx'
import { joinLines, keepSeparate, makeDrafts, review, toItems, type Draft, type Review } from './drafts.ts'
import { Button, Field, field, Page, Problem } from './ui.tsx'

// Outlives the screen: a login that runs out must not cost a typed list.
let kept = { text: '', drafts: null as Draft[] | null }

export function Import({ onLogout }: { onLogout(): void }) {
  const { library } = useStore()
  const [, go] = useLocation()
  const asked = new URLSearchParams(useSearch()).get('session')
  const [target, setTarget] = useState(asked ?? 'new')
  const [create, setCreate] = useState<SessionInput>(() => ({ number: (library.sessions[0]?.number ?? 0) + 1, title: null, date: localDay() }))
  const [text, setTextState] = useState(kept.text)
  const [drafts, setDraftsState] = useState(kept.drafts)
  /** Lines picked when the filter was switched on, so a line stays put while it is being fixed. */
  const [onlyLines, setOnlyLines] = useState<ReadonlySet<number> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const setText = (t: string) => { kept.text = t; setTextState(t) }
  const setDrafts = (d: Draft[] | null) => { kept.drafts = d; setDraftsState(d) }

  const reviews = useMemo(() => review(drafts ?? [], library.groups), [drafts, library])
  const taken = target === 'new' && library.sessions.some((s) => s.number === create.number)
  const badNumber = target === 'new' && !(Number.isInteger(create.number) && create.number >= 1 && create.number <= 9999)

  if (!drafts) {
    const lines = text.split('\n').filter((l) => l.trim()).length
    return (
      <Page title="ورود گروهی کلمات" back="/admin">
        <label className="grid gap-1.5">
          <span className="text-sm font-bold">برای کدوم جلسه؟</span>
          <select value={target} onChange={(e) => setTarget(e.target.value)} className={`${field} bg-surface`}>
            <option value="new">یه جلسه‌ی تازه</option>
            {library.sessions.map((s) => <option key={s.id} value={s.id}>جلسه‌ی {fa(s.number)}{s.title ? `، ${s.title}` : ''}</option>)}
          </select>
        </label>
        {target === 'new' && (
          <div className="grid gap-4 rounded-[28px] bg-surface p-4">
            <SessionFields value={create} onChange={setCreate} />
            {taken && <Problem>جلسه‌ی {fa(create.number)} از قبل هست. از لیست بالا انتخابش کن یا شماره رو عوض کن.</Problem>}
          </div>
        )}
        <label className="grid gap-1.5">
          <span className="text-sm font-bold">کلمه‌ها، هر خط یه گروه</span>
          <textarea value={text} onChange={(e) => setText(e.target.value)} dir="ltr" spellCheck={false} rows={12}
            placeholder={'big = large = huge = بزرگ\ngive up = quit = تسلیم شدن، رها کردن'}
            className={`${field} bg-surface font-en text-lg leading-loose placeholder:text-muted`} />
        </label>
        <Button kind="main" className="min-h-16 text-lg" disabled={!lines || taken || badNumber} onClick={() => { setOnlyLines(null); setDrafts(makeDrafts(text)) }}>
          {lines ? `پیش‌نمایش ${fa(lines)} خط` : 'پیش‌نمایش'}
        </Button>
      </Page>
    )
  }

  const count = (s: Review['status']) => reviews.filter((r) => r.status === s).length
  const open = count('broken') + count('undecided')
  const ready = count('ready')
  const patch = (line: number, p: Partial<Draft>) => setDrafts(drafts.map((d) => (d.line === line ? { ...d, ...p } : d)))

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      const { sessionId } = await api.importGroups({ session: target === 'new' ? { create } : { id: target }, items: toItems(drafts, reviews) })
      setDrafts(null)
      setText('')
      toast(`${fa(ready)} گروه ذخیره شد`)
      go(`/admin/session/${sessionId}`)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onLogout()
      if (e instanceof ApiError && e.code === 'already-exists') {
        await syncNow()
        setError('بعضی کلمه‌ها همین الان جای دیگه‌ای ثبت شدن. خط‌های مشخص‌شده رو ببین.')
      } else setError(explain(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page title="پیش‌نمایش" action={<Button onClick={() => setDrafts(null)}>برگرد به متن</Button>}>
      <p className="font-medium">
        {fa(ready)} گروه آماده‌ست{open ? `، ${fa(open)} خط هنوز کار داره` : ''}{count('skipped') ? `، ${fa(count('skipped'))} خط کنار گذاشته شده` : ''}.
      </p>
      {(open > 0 || onlyLines) && (
        <label className="flex min-h-12 items-center gap-3 font-bold">
          <input type="checkbox" checked={onlyLines !== null}
            onChange={(e) => setOnlyLines(e.target.checked ? new Set(drafts.filter((_, i) => isOpen(reviews[i]!)).map((d) => d.line)) : null)} className="size-6 accent-[#8a3ffc]" />فقط خط‌هایی که کار دارن
        </label>
      )}
      <ol className="grid gap-3">
        {drafts.map((d, i) => {
          const r = reviews[i]!
          if (onlyLines && !onlyLines.has(d.line) && !isOpen(r)) return null
          return <DraftRow key={d.line} draft={d} review={r} onPatch={(p) => patch(d.line, p)} onJoin={(into) => setDrafts(joinLines(drafts, d, into))} />
        })}
      </ol>
      <div className="sticky bottom-0 grid gap-3 bg-page py-4">
        {error && <Problem>{error}</Problem>}
        <Button kind="main" className="min-h-16 text-lg" disabled={busy || open > 0 || ready === 0} onClick={() => void save()}>
          {busy ? 'دارم ذخیره می‌کنم…' : open ? `اول تکلیف ${fa(open)} خط رو روشن کن` : `ذخیره‌ی ${fa(ready)} گروه`}
        </Button>
      </div>
    </Page>
  )
}

export function SessionFields({ value, onChange }: { value: SessionInput; onChange(v: SessionInput): void }) {
  return (
    <>
      <div className="grid grid-cols-[6rem_1fr] gap-3">
        <Field label="شماره" type="number" inputMode="numeric" min={1} value={value.number || ''} onChange={(e) => onChange({ ...value, number: Number(e.target.value) })} />
        <Field label="عنوان (اختیاری)" maxLength={80} value={value.title ?? ''} onChange={(e) => onChange({ ...value, title: e.target.value || null })} />
      </div>
      <DatePicker label="تاریخ" value={value.date} onChange={(date) => onChange({ ...value, date })} />
    </>
  )
}

const isOpen = (r: Review) => r.status === 'broken' || r.status === 'undecided'
const issueText = { 'no-meaning': 'معنی فارسی نداره', 'no-english': 'کلمه‌ی انگلیسی نداره یا یکیش انگلیسی نیست' }

const OldGroup = ({ item }: { item: FullGroup }) => (
  <p data-tone={item.session.color} className="rounded-[18px] bg-tone px-4 py-2 text-aubergine">
    <span className="font-bold">{item.group.meaningFa}</span> <span className="text-sm">({sessionName(item.session)})</span>
    <span dir="ltr" className="block text-left font-en">{item.words.map((w) => w.text).join(' = ')}</span>
  </p>
)

function DraftRow({ draft: d, review: r, onPatch, onJoin }: { draft: Draft; review: Review; onPatch(p: Partial<Draft>): void; onJoin(into: Draft): void }) {
  if (r.status === 'skipped') {
    return (
      <li data-status="skipped" className="flex items-center gap-3 rounded-[24px] border-2 border-dashed border-muted/50 px-4 py-2 text-muted">
        <span dir="auto" className="min-w-0 flex-1 truncate">{d.raw}</span>
        {d.joined !== null
          ? <span className="shrink-0 text-sm font-bold">رفت توی خط {fa(d.joined)}</span>
          : <Button onClick={() => onPatch({ decision: null })}>برگردون</Button>}
      </li>
    )
  }
  const conflict = r.saved.length > 0 || r.earlier !== null
  const merging = d.decision?.kind === 'merge' ? r.saved.find((g) => d.decision?.kind === 'merge' && g.group.id === d.decision.groupId) : undefined
  return (
    <li data-status={r.status} className={`grid gap-3 rounded-[28px] bg-surface p-4 ${r.status === 'broken' ? 'outline-3 outline-[#b3203a]' : r.status === 'undecided' ? 'outline-3 outline-[#8a3ffc]' : ''}`}>
      <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
        <span className="text-muted">خط {fa(d.line)}</span>
        {r.issues.map((x) => <span key={x} className="rounded-full bg-[#b3203a] px-3 py-1 text-white">{issueText[x]}</span>)}
        {d.repeated.length > 0 && <span className="rounded-full bg-page px-3 py-1">تکراری توی همین خط: <bdi className="font-en">{d.repeated.join(', ')}</bdi></span>}
      </div>
      {r.issues.length > 0 && <p dir="auto" className="text-muted">{d.raw}</p>}
      <input dir="ltr" lang="en" aria-label={`کلمه‌های انگلیسی خط ${fa(d.line)}`} value={d.english} spellCheck={false} autoCapitalize="off"
        onChange={(e) => onPatch({ english: e.target.value })} placeholder="big = large" className={`${field} font-en text-lg`} />
      <input aria-label={`معنی خط ${fa(d.line)}`} value={d.meaningFa} onChange={(e) => onPatch({ meaningFa: e.target.value })} placeholder="معنی فارسی" className={`${field} font-bold`} />

      {conflict && !r.issues.length && (
        <div className="grid gap-2">
          <p className="font-bold">{r.status === 'undecided' ? 'این کلمه از قبل هست. چی کارش کنیم؟' : merging ? 'با این گروه ادغام می‌شه:' : 'جدا ثبت می‌شه، چون معنی دیگه‌ای داره.'}</p>
          {(merging ? [merging] : r.saved).map((g) => (
            <div key={g.group.id} className="grid gap-2">
              <OldGroup item={g} />
              {merging
                ? <p className="text-sm">معنی بعد از ادغام: <b>{mergeMeanings(g.group.meaningFa, d.meaningFa)}</b></p>
                : <Button kind="page" onClick={() => onPatch({ decision: { kind: 'merge', groupId: g.group.id } })}>ادغام با این گروه</Button>}
            </div>
          ))}
          {!merging && r.earlier && (
            <>
              <p className="rounded-[18px] bg-page px-4 py-2">خط {fa(r.earlier.line)} همین لیست: <bdi className="font-en">{r.earlier.english}</bdi></p>
              <Button kind="page" onClick={() => onJoin(r.earlier!)}>ادغام با خط {fa(r.earlier.line)}</Button>
            </>
          )}
          {r.status === 'undecided'
            ? <Button kind="page" onClick={() => onPatch({ decision: keepSeparate(r) })}>ثبت جداگانه</Button>
            : <Button kind="page" onClick={() => onPatch({ decision: null })}>تصمیمم عوض شد</Button>}
        </div>
      )}
      <button type="button" onClick={() => onPatch({ decision: { kind: 'skip' } })} className="min-h-12 justify-self-start px-2 font-bold text-muted underline underline-offset-4">رد کردن این خط</button>
    </li>
  )
}
