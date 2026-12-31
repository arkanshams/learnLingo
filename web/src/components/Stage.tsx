import type { ReactNode } from 'react'
import { fa } from '../lib/fa.ts'
import { CloseIcon } from './Icons.tsx'
import { Mascot, type Mood } from './Mascot.tsx'

export interface Reaction { mood: Mood; text: string; n: number }

/** Full-screen practice layout: progress on top, the mascot standing on the card below it. */
export function Stage({ tone, at, total, label, onClose, reaction, children }: {
  tone: number; at: number; total: number; label: string; onClose(): void; reaction: Reaction | null; children: ReactNode
}) {
  return (
    <main data-tone={tone}
      className="flex h-dvh flex-col overflow-x-clip bg-tone-stage px-5 pt-[max(.75rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] transition-colors duration-300">
      <header className="flex items-center gap-3 text-aubergine dark:text-ink">
        <button type="button" onClick={onClose} aria-label={`بستن ${label}`}
          className="-mr-2 grid size-12 place-items-center rounded-full transition-transform active:scale-90"><CloseIcon /></button>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={at} aria-label={`پیشرفت ${label}`}
          className="h-3.5 flex-1 overflow-hidden rounded-full bg-aubergine/15 dark:bg-white/15">
          <div className="h-full rounded-full bg-aubergine transition-[width] duration-300 dark:bg-tone" style={{ width: `${(at / total) * 100}%` }} />
        </div>
        <span className="min-w-14 text-left text-sm font-bold">{fa(at + 1)} از {fa(total)}</span>
      </header>
      {/* Steps aside when the keyboard leaves little room. */}
      <div className="relative z-10 mt-2 flex h-[88px] shrink-0 items-end gap-2 [@media(max-height:520px)]:hidden">
        <Mascot key={reaction?.n ?? 0} mood={reaction?.mood ?? 'idle'} className="mr-3 -mb-1.5 h-[88px] shrink-0" />
        <p aria-live="polite" className="mb-8 min-w-0">
          {reaction && <span key={reaction.n} className="pop inline-block rounded-[20px] rounded-br-md bg-surface px-4 py-2 font-bold">{reaction.text}</span>}
        </p>
      </div>
      {children}
    </main>
  )
}
