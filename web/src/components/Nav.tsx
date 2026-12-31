import { Link, useRoute } from 'wouter'
import { CardsIcon, HomeIcon, QuizIcon, WordsIcon } from './Icons.tsx'

const items = [
  ['/', 'خانه', HomeIcon],
  ['/words', 'کلمات', WordsIcon],
  ['/practice', 'تمرین', CardsIcon],
  ['/quiz', 'آزمون', QuizIcon],
] as const

function Item({ href, label, Icon }: { href: string; label: string; Icon: () => React.JSX.Element }) {
  const [active] = useRoute(href)
  return (
    <Link href={href} aria-current={active ? 'page' : undefined}
      className={`flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs transition-transform active:scale-90 ${active ? 'font-bold text-ink' : 'font-medium text-muted'}`}>
      <span className={`grid h-8 w-14 place-items-center rounded-full ${active ? 'bg-[#ffc629] text-aubergine' : ''}`}><Icon /></span>
      {label}
    </Link>
  )
}

export const Nav = () => (
  <nav aria-label="منوی اصلی" className="fixed inset-x-0 bottom-0 z-10 mx-auto max-w-[480px] rounded-t-[28px] bg-surface px-3 pt-2 pb-[max(.5rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgb(43_18_66/.12)]">
    <div className="flex">{items.map(([href, label, Icon]) => <Item key={href} {...{ href, label, Icon }} />)}</div>
  </nav>
)
