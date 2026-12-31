import { search } from '@learn-lingo/shared'
import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { memo, useDeferredValue, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSearch } from 'wouter'
import { CloseIcon, SearchIcon, StarIcon } from '../components/Icons.tsx'
import { Mascot } from '../components/Mascot.tsx'
import { Speaker } from '../components/Speaker.tsx'
import { fa } from '../lib/fa.ts'
import { sessionName, toggleStar, useStore, type FullGroup } from '../store.tsx'

interface Filters { query: string; session: string | null; star: boolean; hard: boolean }
// Kept while the app is open, so coming back from practice lands on the same list.
let remembered: Filters = { query: '', session: null, star: false, hard: false }

const GroupCard = memo(function GroupCard({ item, starred, hard }: { item: FullGroup; starred: boolean; hard: ReadonlySet<string> }) {
  const { group, session, words } = item
  return (
    <article data-tone={session.color} data-testid="group" className="rounded-[32px] bg-surface p-2">
      <ul dir="ltr" lang="en" className="grid gap-1 px-1 pt-1">
        {words.map((w) => (
          <li key={w.id} className="flex min-h-14 items-center gap-3 pl-3">
            <span className="min-w-0 flex-1">
              <span className="font-en text-xl leading-tight font-medium break-words">{w.text}</span>
              {hard.has(w.id) && <span dir="rtl" lang="fa" className="mx-2 inline-block rounded-full bg-[#8a3ffc] px-2.5 py-0.5 font-sans text-xs font-bold text-white">سخت</span>}
              {w.phonetic && <span className="block font-ipa text-sm text-muted">{w.phonetic}</span>}
            </span>
            <Speaker word={w} className="bg-tone-soft text-ink" />
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center gap-2 rounded-[24px] bg-tone py-1.5 pr-5 pl-1.5 text-aubergine">
        <p className="min-w-0 flex-1 text-lg leading-snug font-extrabold">{group.meaningFa}</p>
        <span className="shrink-0 text-sm font-medium">جلسه‌ی {fa(session.number)}</span>
        <button type="button" aria-pressed={starred} aria-label={`ستاره‌ی ${group.meaningFa}`} onClick={() => void toggleStar(group.id)}
          className="grid size-12 shrink-0 place-items-center rounded-full transition-transform active:scale-75"><StarIcon filled={starred} /></button>
      </div>
    </article>
  )
})

const Chip = ({ on, onClick, tone, children }: { on: boolean; onClick(): void; tone?: number; children: string }) => (
  <button type="button" aria-pressed={on} onClick={onClick} data-tone={tone}
    className={`flex min-h-12 shrink-0 items-center gap-2 rounded-full px-5 font-bold transition-transform active:scale-95 ${on ? (tone === undefined ? 'bg-action text-on-action' : 'bg-tone text-aubergine') : 'bg-surface text-ink'}`}>
    {tone !== undefined && !on && <span className="size-3 rounded-full bg-tone" />}
    {children}
  </button>
)

export function Words() {
  const { library, progress, stars } = useStore()
  const asked = new URLSearchParams(useSearch()).get('session')
  const [filters, setFilters] = useState<Filters>(() => (asked ? { query: '', session: asked, star: false, hard: false } : remembered))
  const change = (f: Partial<Filters>) => setFilters((old) => (remembered = { ...old, ...f }))
  const { session, star, hard: onlyHard } = filters
  const query = useDeferredValue(filters.query)

  const hard = useMemo(() => new Set([...progress.values()].filter((p) => p.hard).map((p) => p.wordId)), [progress])
  const shown = useMemo(() => search(library.groups.filter((g) =>
    (!session || g.session.id === session)
    && (!star || stars.has(g.group.id))
    && (!onlyHard || g.words.some((w) => hard.has(w.id)))), query),
  [library, session, star, onlyHard, query, stars, hard])

  const listRef = useRef<HTMLDivElement>(null)
  const [margin, setMargin] = useState(0)
  useLayoutEffect(() => setMargin(listRef.current?.offsetTop ?? 0), [shown.length === 0])
  const rows = useWindowVirtualizer({
    count: shown.length,
    estimateSize: (i) => 90 + shown[i]!.words.length * 64,
    getItemKey: (i) => shown[i]!.group.id,
    gap: 14, overscan: 4, scrollMargin: margin,
  })

  const top = () => scrollTo({ top: 0 })
  return (
    <main className="min-h-dvh pb-32">
      <div className="sticky top-0 z-10 bg-page pt-[max(1rem,env(safe-area-inset-top))] pb-3">
        <h1 className="sr-only">کلمات</h1>
        <label className="mx-5 flex min-h-14 items-center gap-3 rounded-full bg-surface pr-5 pl-1 focus-within:outline-3 focus-within:outline-ink">
          <SearchIcon />
          <input type="search" value={filters.query} onChange={(e) => { change({ query: e.target.value }); top() }}
            placeholder="فارسی یا انگلیسی بنویس" aria-label="جستجوی کلمه" enterKeyHint="search" autoCapitalize="off" autoCorrect="off" spellCheck={false} dir="auto"
            className="min-w-0 flex-1 bg-transparent text-right text-lg outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden" />
          {filters.query && <button type="button" aria-label="پاک کردن جستجو" onClick={() => change({ query: '' })} className="grid size-12 place-items-center rounded-full"><CloseIcon /></button>}
        </label>
        <div className="mt-3 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none]">
          <Chip on={star} onClick={() => { change({ star: !star }); top() }}>ستاره‌دار</Chip>
          <Chip on={onlyHard} onClick={() => { change({ hard: !onlyHard }); top() }}>سخت</Chip>
          {library.sessions.map((s) => (
            <Chip key={s.id} tone={s.color} on={session === s.id} onClick={() => { change({ session: session === s.id ? null : s.id }); top() }}>
              {s.title ? `${fa(s.number)}. ${s.title}` : sessionName(s)}
            </Chip>
          ))}
        </div>
      </div>

      {shown.length === 0
        ? <Nothing filters={filters} empty={library.groups.length === 0} onClear={() => change({ query: '', session: null, star: false, hard: false })} />
        : (
          <div ref={listRef} className="relative mx-5 mt-2" style={{ height: rows.getTotalSize() }}>
            {rows.getVirtualItems().map((v) => {
              const item = shown[v.index]!
              return (
                <div key={v.key} data-index={v.index} ref={rows.measureElement} className="absolute inset-x-0 top-0"
                  style={{ transform: `translateY(${v.start - rows.options.scrollMargin}px)` }}>
                  <GroupCard item={item} starred={stars.has(item.group.id)} hard={hard} />
                </div>
              )
            })}
          </div>
        )}
    </main>
  )
}

function Nothing({ filters, empty, onClear }: { filters: Filters; empty: boolean; onClear(): void }) {
  const [title, text] = empty ? ['هنوز کلمه‌ای نداریم', 'بعد از اولین جلسه، کلمه‌ها همین‌جا پیداشون می‌شه.']
    : filters.query ? ['چیزی پیدا نشد', 'املاش رو یه نگاه بنداز یا کوتاه‌تر بنویس.']
    : filters.hard ? ['کلمه‌ی سختی نداری', 'هر کلمه‌ای رو که توی تمرین یا آزمون بلد نباشی، اینجا جمع می‌شه.']
    : filters.star ? ['هنوز ستاره‌ای نزدی', 'ستاره‌ی کنار هر معنی رو بزن تا اینجا جمع بشه.']
    : ['این جلسه هنوز کلمه‌ای نداره', 'یه جلسه‌ی دیگه رو انتخاب کن.']
  return (
    <div className="flex flex-col items-center px-8 pt-10 text-center">
      <Mascot mood="sleep" className="w-40" />
      <h2 className="mt-5 text-2xl font-black">{title}</h2>
      <p className="mt-1 text-muted">{text}</p>
      {!empty && <button type="button" onClick={onClear} className="squish squish-deep mt-5 min-h-14 rounded-full bg-action px-8 text-lg font-extrabold text-on-action">همه‌ی کلمه‌ها رو نشون بده</button>}
    </div>
  )
}
