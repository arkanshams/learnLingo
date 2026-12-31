import { speak } from '../lib/speak.ts'
import { SpeakerIcon } from './Icons.tsx'

export const Speaker = ({ text, className = 'bg-surface text-ink' }: { text: string; className?: string }) => (
  <button type="button" aria-label={`پخش تلفظ ${text}`} data-nodrag
    onClick={(e) => { e.stopPropagation(); void speak(text) }}
    className={`squish grid size-12 shrink-0 place-items-center rounded-full ${className}`}>
    <SpeakerIcon />
  </button>
)
