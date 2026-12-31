import { useSyncExternalStore } from 'react'
import { db } from './db.ts'

export type Theme = 'light' | 'dark'
const media = matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()
let chosen: Theme | null = null

const theme = (): Theme => chosen ?? (media.matches ? 'dark' : 'light')

function apply() {
  document.documentElement.dataset.theme = theme()
  document.querySelector('meta[name=theme-color]')!.setAttribute('content', theme() === 'dark' ? '#472472' : '#FFC629')
  listeners.forEach((l) => l())
}

/** Runs before the first paint, so the page never flashes in the wrong colors. */
export async function loadTheme(): Promise<void> {
  media.addEventListener('change', apply)
  try {
    chosen = ((await db.settings.get('theme'))?.value as Theme | undefined) ?? null
  } finally {
    apply()
  }
}

export function toggleTheme() {
  chosen = theme() === 'dark' ? 'light' : 'dark'
  apply()
  void db.settings.put({ key: 'theme', value: chosen })
}

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l))
export const useTheme = () => useSyncExternalStore(subscribe, theme)
