import type { ReactNode } from 'react'

const Icon = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)

export const HomeIcon = () => <Icon><path d="M4 11.5 12 4l8 7.5V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /><path d="M9.5 15h5" /></Icon>
export const WordsIcon = () => <Icon><rect x="3.5" y="4.5" width="17" height="6" rx="3" /><rect x="3.5" y="13.5" width="17" height="6" rx="3" /></Icon>
export const CardsIcon = () => <Icon><rect x="4" y="7.5" width="11" height="13" rx="3" /><path d="M9 4.2 17.6 3a2.5 2.5 0 0 1 2.8 2.1l1.2 8.4" /></Icon>
export const QuizIcon = () => <Icon><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12.3 2.4 2.4 4.8-5" /></Icon>
export const SpeakerIcon = () => <Icon><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5z" /><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.3 6.5a8 8 0 0 1 0 11" /></Icon>
export const CloseIcon = () => <Icon><path d="m6 6 12 12M18 6 6 18" /></Icon>
export const CheckIcon = () => <Icon><path d="m5 12.5 4.6 4.6L19 7.5" /></Icon>
export const AgainIcon = () => <Icon><path d="M5 12a7 7 0 1 1 2.2 5.1" /><path d="M4.5 19.5v-4h4" /></Icon>
export const SunIcon = () => <Icon><circle cx="12" cy="12" r="4" /><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1 1M17.4 17.4l1 1M5.6 18.4l1-1M17.4 6.6l1-1" /></Icon>
export const MoonIcon = () => <Icon><path d="M20 14.2A8.3 8.3 0 0 1 9.8 4 8.3 8.3 0 1 0 20 14.2z" /></Icon>
export const SearchIcon = () => <Icon><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></Icon>
export const StarIcon = ({ filled = false }: { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" className="size-6" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" aria-hidden="true">
    <path d="m12 3.8 2.5 5.1 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8z" />
  </svg>
)
export const PlusIcon = () => <Icon><path d="M12 5v14M5 12h14" /></Icon>
export const EditIcon = () => <Icon><path d="M5 19h3.5L19 8.5 15.5 5 5 15.5z" /></Icon>
export const TrashIcon = () => <Icon><path d="M5 7h14M10 7V4.5h4V7M7 7l.8 12h8.4L17 7" /></Icon>
export const PrevIcon = () => <Icon><path d="m9 5 7 7-7 7" /></Icon>
export const NextIcon = () => <Icon><path d="m15 5-7 7 7 7" /></Icon>
export const CalendarIcon = () => <Icon><rect x="4" y="5.5" width="16" height="14.5" rx="4" /><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" /></Icon>
export const ShareIcon = () => <Icon><path d="M12 14V3.5M8 7l4-3.5L16 7M7.5 11H6v9h12v-9h-1.5" /></Icon>
