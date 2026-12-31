import { useSyncExternalStore } from 'react'
import { registerSW } from 'virtual:pwa-register'

let ready = false
const listeners = new Set<() => void>()
// Never reloads by itself: that could wipe out a half-finished practice.
const apply = registerSW({ onNeedRefresh() { ready = true; listeners.forEach((l) => l()) } })
const refresh = () => void apply(true)

const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l))
/** A function that switches to the new version, once one is waiting. */
export const useUpdate = () => useSyncExternalStore(subscribe, () => (ready ? refresh : null))
