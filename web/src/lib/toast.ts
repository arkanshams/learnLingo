import { useSyncExternalStore } from 'react'

let current: { id: number; text: string } | null = null
let timer = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function toast(text: string) {
  clearTimeout(timer)
  current = { id: Date.now(), text }
  timer = window.setTimeout(() => { current = null; emit() }, 3200)
  emit()
}

export const useToast = () =>
  useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => current)
