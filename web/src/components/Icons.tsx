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
