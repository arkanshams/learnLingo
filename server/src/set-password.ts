import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { Writable } from 'node:stream'
import { hashPassword } from './auth.ts'

// Usage: set-password [path to the env file]. Asks for the password without showing it.
const file = resolve(process.argv[2] ?? '.env')
const silent = new Writable({ write: (_, __, done) => done() })
const input = createInterface({ input: process.stdin, output: silent, terminal: process.stdin.isTTY })
const lines = input[Symbol.asyncIterator]()
const ask = async (label: string) => {
  process.stdout.write(label)
  const { value } = await lines.next()
  process.stdout.write('\n')
  return String(value ?? '')
}

const password = await ask('New admin password: ')
const again = await ask('Same password again: ')
input.close()
if (password.length < 10) fail('Use at least 10 characters.')
if (password !== again) fail('The two passwords are not the same.')

const line = `ADMIN_PASSWORD_HASH=${await hashPassword(password)}`
const old = existsSync(file) ? readFileSync(file, 'utf8') : ''
const next = /^ADMIN_PASSWORD_HASH=.*$/m.test(old)
  ? old.replace(/^ADMIN_PASSWORD_HASH=.*$/m, line)
  : `${old}${old && !old.endsWith('\n') ? '\n' : ''}${line}\n`
writeFileSync(file, next, { mode: 0o600 })
console.log(`Saved to ${file}. Restart the app to use it.`)

function fail(message: string): never {
  console.error(message)
  process.exit(1)
}
