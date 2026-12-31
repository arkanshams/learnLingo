import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Fonts stay as separate files so the browser only fetches the subsets a page needs.
  build: { target: 'es2022', assetsInlineLimit: 0 },
})
