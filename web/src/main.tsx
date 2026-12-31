import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { App } from './App.tsx'
import { startSync } from './lib/sync.ts'
import { loadTheme } from './lib/theme.ts'

startSync()
// Asks the browser not to clear learners' progress when the phone runs low on space.
void navigator.storage?.persisted?.().then((kept) => kept || navigator.storage.persist())

await loadTheme().catch(() => {})
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
