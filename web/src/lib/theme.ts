import { useSyncExternalStore } from 'react'

export type Theme = 'light' | 'dark'
const media = matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()
let chosen: Theme | null = null

export const theme = (): Theme => chosen ?? (media.matches ? 'dark' : 'light')

function apply() {
  document.documentElement.dataset.theme = theme()
  document.querySelector('meta[name=theme-color]')!
    .setAttribute('content', theme() === 'dark' ? '#472472' : '#FFC629')
  listeners.forEach((l) => l())
}

export function toggleTheme() {
  chosen = theme() === 'dark' ? 'light' : 'dark'
  apply()
}

media.addEventListener('change', apply)
apply()

export const useTheme = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), theme)
