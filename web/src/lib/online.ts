import { useSyncExternalStore } from 'react'

/** navigator.onLine only knows about the network card, so ask our own server. */
export async function reallyOnline(): Promise<boolean> {
  if (!navigator.onLine) return false
  try {
    return (await fetch('/api/ping', { cache: 'no-store', signal: AbortSignal.timeout(4000) })).ok
  } catch {
    return false
  }
}

const subscribe = (l: () => void) => {
  addEventListener('online', l)
  addEventListener('offline', l)
  return () => { removeEventListener('online', l); removeEventListener('offline', l) }
}
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine)
