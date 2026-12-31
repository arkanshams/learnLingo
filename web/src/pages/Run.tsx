import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'wouter'
import { Confetti } from '../components/Confetti.tsx'
import { Flashcard, type FlashcardHandle } from '../components/Flashcard.tsx'
import { AgainIcon, CheckIcon, CloseIcon } from '../components/Icons.tsx'
import { Mascot, type Mood } from '../components/Mascot.tsx'
import { fa } from '../lib/fa.ts'
import { useStore, type Card } from '../store.tsx'

const cheers = ['آفرین!', 'ایول!', 'همینه!', 'دمت گرم!', 'عالی بود!']
const comforts = ['اشکال نداره، دوباره می‌بینیمش', 'حالا دیگه می‌شناسیش', 'با تکرار جا می‌افته']
const pick = (list: string[], n: number) => list[n % list.length]!

export function Run({ sessionId }: { sessionId: string | null }) {
  const { deck, answer } = useStore()
  const [, go] = useLocation()
  const [cards, setCards] = useState<Card[]>(() => deck(sessionId))
  const [scheduled, setScheduled] = useState(sessionId === null)
  const [at, setAt] = useState(0)
  const [flipped, setFlipped] = useState(false)
  /** «بلد نبودم» on an unopened card shows the answer first, then waits for «بعدی». */
  const [revealed, setRevealed] = useState(false)
  const [missed, setMissed] = useState<Card[]>([])
  const [react, setReact] = useState<{ mood: Mood; text: string; n: number } | null>(null)
  const handle = useRef<FlashcardHandle>(null)
  const card = cards[at]

  const record = useCallback((correct: boolean) => {
    if (!card) return
    answer(card.word.id, correct, scheduled)
    if (!correct) setMissed((m) => [...m, card])
    setReact((r) => ({ mood: correct ? 'happy' : 'oops', text: pick(correct ? cheers : comforts, at), n: (r?.n ?? 0) + 1 }))
  }, [answer, at, card, scheduled])

  /** True when the card may leave now. */
  const respond = useCallback((correct: boolean): boolean => {
    if (revealed) return true
    record(correct)
    if (correct || flipped) return true
    setFlipped(true)
    setRevealed(true)
    return false
  }, [flipped, record, revealed])

  const press = useCallback((correct: boolean) => { if (respond(correct)) handle.current?.exit(correct) }, [respond])

  const next = () => { setAt((i) => i + 1); setFlipped(false); setRevealed(false) }

  useEffect(() => {
    if (!react) return
    const t = setTimeout(() => setReact(null), 1700)
    return () => clearTimeout(t)
  }, [react])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === 'ArrowRight') press(true)
      if (e.key === 'ArrowLeft') press(false)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [press])

  if (cards.length === 0) return <Empty />
  if (!card) {
    return <Finish total={cards.length} missed={missed} onRetry={() => {
      setCards(missed); setScheduled(false); setAt(0); setMissed([]); setReact(null)
    }} />
  }

  return (
    <main data-tone={card.session.color}
      className="flex h-dvh flex-col bg-tone-stage px-5 pt-[max(.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-colors duration-300">
      <header className="flex items-center gap-3 text-aubergine dark:text-ink">
        <button type="button" onClick={() => go(scheduled ? '/' : '/practice')} aria-label="بستن تمرین"
          className="-mr-2 grid size-12 place-items-center rounded-full transition-transform active:scale-90"><CloseIcon /></button>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={cards.length} aria-valuenow={at} aria-label="پیشرفت تمرین"
          className="h-3.5 flex-1 overflow-hidden rounded-full bg-aubergine/15 dark:bg-white/15">
          <div className="h-full rounded-full bg-aubergine transition-[width] duration-300 dark:bg-tone" style={{ width: `${(at / cards.length) * 100}%` }} />
        </div>
        <span className="min-w-14 text-left text-sm font-bold">{fa(at + 1)} از {fa(cards.length)}</span>
      </header>

      <div className="relative z-10 mt-2 flex h-[88px] shrink-0 items-end gap-2">
        <Mascot key={react?.n ?? 0} mood={react?.mood ?? 'idle'} className="mr-3 -mb-1.5 h-[88px] shrink-0" />
        <p aria-live="polite" className="mb-8 min-w-0">
          {react && <span key={react.n} className="pop inline-block rounded-[20px] rounded-br-md bg-surface px-4 py-2 font-bold">{react.text}</span>}
        </p>
      </div>

      <div className="relative max-h-[38rem] min-h-0 flex-1">
        {at + 1 < cards.length && <div aria-hidden="true" className="absolute inset-x-4 inset-y-0 translate-y-3 rounded-[36px] bg-surface opacity-55" />}
        <Flashcard key={`${at}-${card.word.id}`} ref={handle} card={card} flipped={flipped} answered={revealed}
          onFlip={() => { if (!revealed) setFlipped((f) => !f) }} onSwipe={respond} onGone={next} />
      </div>

      <div className="mt-8 flex gap-3">
        {revealed ? (
          <button type="button" onClick={() => press(false)}
            className="squish squish-deep min-h-16 flex-1 rounded-full bg-aubergine text-lg font-extrabold text-white dark:bg-tone dark:text-aubergine">دیدمش، بعدی</button>
        ) : (
          <>
            <button type="button" onClick={() => press(true)}
              className="squish squish-deep flex min-h-16 flex-1 items-center justify-center gap-2 rounded-full bg-aubergine text-lg font-extrabold text-white dark:bg-tone dark:text-aubergine"><CheckIcon />بلد بودم</button>
            <button type="button" onClick={() => press(false)}
              className="squish flex min-h-16 flex-1 items-center justify-center gap-2 rounded-full bg-surface text-lg font-extrabold text-ink"><AgainIcon />بلد نبودم</button>
          </>
        )}
      </div>
    </main>
  )
}

function Finish({ total, missed, onRetry }: { total: number; missed: Card[]; onRetry(): void }) {
  const known = total - missed.length
  return (
    <main className="flex min-h-dvh flex-col bg-hero px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <Confetti />
      <div className="flex flex-1 flex-col items-center justify-center">
        <Mascot mood="happy" className={missed.length ? 'w-36' : 'w-56'} />
        <h1 className="mt-6 text-center text-3xl leading-tight font-black">{missed.length ? 'تا آخرش اومدی!' : 'همه رو بلد بودی!'}</h1>
        <p className="mt-2 text-center text-lg font-medium">
          {missed.length ? `${fa(known)} تا از ${fa(total)} کارت رو بلد بودی. بقیه هم با تکرار جا می‌افتن.` : `${fa(total)} کارت، بدون حتی یه «بلد نبودم».`}
        </p>
        {missed.length > 0 && (
          <ul className="mt-6 grid w-full gap-2">
            {missed.slice(0, 4).map((c) => (
              <li key={c.word.id} data-tone={c.session.color} className="flex min-h-12 items-center justify-between gap-4 rounded-full bg-surface px-5 py-2">
                <span className="min-w-0 truncate font-bold">{c.group.meaningFa}</span>
                <span dir="ltr" lang="en" className="shrink-0 font-en text-lg font-medium">{c.word.text}</span>
              </li>
            ))}
            {missed.length > 4 && <li className="text-center text-sm font-medium">و {fa(missed.length - 4)} تای دیگه</li>}
          </ul>
        )}
      </div>
      <div className="mt-6 grid gap-3">
        {missed.length > 0 && (
          <button type="button" onClick={onRetry} className="squish squish-deep min-h-16 rounded-full bg-action text-lg font-extrabold text-on-action">
            {missed.length === 1 ? 'یه بار دیگه همین یکی' : `یه بار دیگه همین ${fa(missed.length)} تا`}
          </button>
        )}
        <Link href="/" className={`squish flex min-h-16 items-center justify-center rounded-full text-lg font-extrabold ${missed.length ? 'bg-surface text-ink' : 'squish-deep bg-action text-on-action'}`}>برگرد خانه</Link>
      </div>
    </main>
  )
}

const Empty = () => (
  <main className="flex min-h-dvh flex-col items-center justify-center gap-4 px-5 text-center">
    <Mascot mood="sleep" className="w-48" />
    <h1 className="text-2xl font-black">فعلا کارتی نداریم</h1>
    <Link href="/practice" className="squish squish-deep flex min-h-14 items-center rounded-full bg-action px-8 text-lg font-extrabold text-on-action">برو سراغ تمرین آزاد</Link>
  </main>
)
