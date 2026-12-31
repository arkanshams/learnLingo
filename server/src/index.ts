import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { buildApp } from './app.ts'
import { Content } from './content.ts'
import { openDb } from './db.ts'
import { PronunciationLookup } from './pronunciation.ts'

const passwordHash = process.env.ADMIN_PASSWORD_HASH ?? ''
if (!passwordHash.startsWith('scrypt:')) {
  console.error('ADMIN_PASSWORD_HASH is missing. Set it with: npm run set-password')
  process.exit(1)
}
const databasePath = resolve(process.env.DATABASE_PATH ?? 'data/learn-lingo.db')
mkdirSync(dirname(databasePath), { recursive: true })

const db = openDb(databasePath)
const app = await buildApp({
  db, passwordHash, logger: true,
  webDir: resolve(process.env.WEB_DIR ?? '../web/dist'),
})
const lookup = new PronunciationLookup(new Content(db), fetch, undefined, (m) => console.warn(m))

const port = Number(process.env.PORT ?? 3100)
const host = process.env.HOST ?? '127.0.0.1'
await app.listen({ port, host })
lookup.start()
console.log(`learn Lingo is listening on http://${host}:${port}`)

let closing = false
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.on(signal, () => {
    if (closing) return
    closing = true
    lookup.stop()
    void app.close().finally(() => { db.close(); process.exit(0) })
  })
}
