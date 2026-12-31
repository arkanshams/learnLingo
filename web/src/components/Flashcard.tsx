import { useImperativeHandle, useRef, type PointerEvent, type Ref } from 'react'
import { fa } from '../lib/fa.ts'
import type { Card } from '../store.tsx'
import { Speaker } from './Speaker.tsx'

export interface FlashcardHandle { exit(correct: boolean): void }

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const wordSize = (t: string) => (t.split(' ').some((w) => w.length > 13) ? 'text-[1.7rem]' : t.length > 13 ? 'text-4xl' : t.length > 9 ? 'text-[2.75rem]' : 'text-6xl')

interface Props {
  card: Card
  flipped: boolean
  /** Already answered: a swipe only moves on, so no stamps. */
  answered: boolean
  onFlip(): void
  /** Return false to refuse the swipe; the card then springs back. */
  onSwipe(correct: boolean): boolean
  onGone(correct: boolean): void
  ref: Ref<FlashcardHandle>
}

export function Flashcard({ card, flipped, answered, onFlip, onSwipe, onGone, ref }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; t: number; dx: number; active: boolean } | null>(null)
  const justDragged = useRef(false)
  const gone = useRef(false)

  const move = (dx: number, transition = '') => {
    const s = el.current!.style
    s.transition = transition
    s.transform = dx ? `translateX(${dx}px) rotate(${dx / 22}deg)` : ''
    s.setProperty('--yes', String(Math.min(1, Math.max(0, dx / 90))))
    s.setProperty('--no', String(Math.min(1, Math.max(0, -dx / 90))))
  }

  const exit = (correct: boolean) => {
    if (gone.current) return
    gone.current = true
    if (!reduced()) move((correct ? 1 : -1) * (innerWidth / 2 + 300), 'transform .26s cubic-bezier(.4, 0, .9, .6)')
    setTimeout(() => onGone(correct), reduced() ? 0 : 230)
  }
  useImperativeHandle(ref, () => ({ exit }))

  const down = (e: PointerEvent) => {
    if (gone.current || !e.isPrimary || (e.target as Element).closest('[data-nodrag]')) return
    justDragged.current = false
    drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, active: false }
  }
  const onMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    d.dx = e.clientX - d.x
    if (!d.active && Math.abs(d.dx) > 8 && Math.abs(d.dx) > Math.abs(e.clientY - d.y)) {
      d.active = justDragged.current = true
      el.current!.setPointerCapture(e.pointerId)
    }
    if (d.active) move(d.dx)
  }
  const up = (e: PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d?.active) return
    const flick = Math.abs(d.dx) > 30 && Math.abs(d.dx) / (e.timeStamp - d.t) > 0.6
    const enough = e.type === 'pointerup' && (Math.abs(d.dx) > 95 || flick)
    if (enough && onSwipe(d.dx > 0)) exit(d.dx > 0)
    else move(0, 'transform .4s cubic-bezier(.3, 1.5, .5, 1)')
  }

  const { word, group, session, synonyms } = card
  const face = 'face absolute inset-0 flex flex-col overflow-hidden rounded-[36px] bg-surface p-5 shadow-[0_18px_40px_-12px_rgb(43_18_66/.35)]'
  return (
    <div ref={el} role="button" tabIndex={0} data-testid="flashcard"
      aria-label={flipped ? `پشت کارت: ${group.meaningFa}` : `روی کارت: ${word.text}. برای دیدن معنی لمس کن`}
      onPointerDown={down} onPointerMove={onMove} onPointerUp={up} onPointerCancel={up}
      onClick={() => { if (!justDragged.current) onFlip() }}
      onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onFlip() } }}
      className="scene deal absolute inset-0 touch-pan-y select-none rounded-[36px]">
      <div className="flipper absolute inset-0" data-flipped={flipped}>
        <div className={face} aria-hidden={flipped} inert={flipped}>
          <span className="self-start rounded-full bg-tone px-4 py-1.5 text-sm font-bold text-aubergine">جلسه‌ی {fa(session.number)}</span>
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <p dir="ltr" lang="en" className={`font-en font-semibold max-w-full leading-tight text-balance break-words ${wordSize(word.text)}`}>{word.text}</p>
            {word.phonetic && <p dir="ltr" className="font-ipa text-xl text-muted">{word.phonetic}</p>}
            <Speaker text={word.text} className="mt-2 size-14 bg-tone-soft text-ink" />
          </div>
          <p className="text-center text-sm text-muted">لمس کن تا معنیش رو ببینی</p>
        </div>

        <div className={`${face} face-back`} aria-hidden={!flipped} inert={!flipped}>
          <div dir="ltr" lang="en" className="flex min-h-0 flex-1 flex-col justify-center-safe gap-2 overflow-y-auto font-en">
            {[word, ...synonyms].map((w, i) => (
              <div key={w.id} className={`flex min-h-14 shrink-0 items-center gap-3 rounded-full py-1 pr-1 pl-5 ${i === 0 ? 'text-3xl font-semibold' : 'bg-tone-soft text-xl font-medium'}`}>
                <span className="min-w-0 flex-1">{w.text}</span>
                <Speaker text={w.text} className={i === 0 ? 'bg-tone-soft text-ink' : undefined} />
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-[24px] bg-tone px-5 py-4 text-center text-2xl font-extrabold text-balance text-aubergine">{group.meaningFa}</p>
        </div>
      </div>

      {/* Each stamp sits on the edge that stays on screen while the card is dragged away. */}
      {!answered && <Stamp side="left-5" v="--yes" className="-rotate-6 bg-[#0f7a55]">بلد بودم</Stamp>}
      {!answered && <Stamp side="right-5" v="--no" className="rotate-6 bg-[#8a3ffc]">بلد نبودم</Stamp>}
    </div>
  )
}

const Stamp = ({ side, v, className, children }: { side: string; v: string; className: string; children: string }) => (
  <span aria-hidden="true" style={{ opacity: `var(${v}, 0)` }}
    className={`pointer-events-none absolute top-16 ${side} rounded-full px-5 py-2 text-lg font-extrabold text-white ${className}`}>{children}</span>
)
