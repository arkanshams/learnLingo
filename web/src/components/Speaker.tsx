import type { Word } from '@learn-lingo/shared'
import { useState } from 'react'
import { playOrTell } from '../lib/speak.ts'
import { SpeakerIcon } from './Icons.tsx'

export function Speaker({ word, className = 'bg-surface text-ink' }: { word: Word; className?: string }) {
  const [busy, setBusy] = useState(false)
  return (
    <button type="button" aria-label={`پخش تلفظ ${word.text}`} aria-busy={busy} data-nodrag
      onClick={async (e) => { e.stopPropagation(); setBusy(true); await playOrTell(word); setBusy(false) }}
      className={`squish grid size-12 shrink-0 place-items-center rounded-full ${className} ${busy ? 'animate-pulse' : ''}`}>
      <SpeakerIcon />
    </button>
  )
}
