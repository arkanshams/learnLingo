// Builds deploy/dist/learnlingo.tar.gz, ready to run: the server installs and builds nothing.
import { execSync } from 'node:child_process'
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const dist = join(import.meta.dirname, 'dist')
const out = join(dist, 'learnlingo-deploy')
const app = join(out, 'app')
const run = (command, cwd) => execSync(command, { cwd, stdio: 'inherit' })

run('npm run build', root)
rmSync(dist, { recursive: true, force: true })
for (const d of ['shared', 'server', 'web']) mkdirSync(join(app, d), { recursive: true })
for (const f of ['package.json', 'package-lock.json', '.npmrc', 'shared/package.json', 'server/package.json', 'web/package.json']) cpSync(join(root, f), join(app, f))
run('npm ci --omit=dev --workspace server --no-audit --no-fund --prefer-offline', app)

const modules = join(app, 'node_modules')
const sqlite = join(modules, 'better-sqlite3')
for (const d of [join(modules, '@learn-lingo'), join(modules, '.bin'), join(sqlite, 'deps'), join(sqlite, 'src'), join(app, 'shared'), join(app, 'web')]) rmSync(d, { recursive: true, force: true })
for (const f of readdirSync(join(sqlite, 'prebuilds'))) if (f !== 'linux-x64.node') rmSync(join(sqlite, 'prebuilds', f))

cpSync(join(root, 'server/dist'), join(app, 'server/dist'), { recursive: true })
cpSync(join(root, 'web/dist'), join(app, 'web'), { recursive: true })
for (const f of readdirSync(import.meta.dirname).filter((f) => /\.(sh|conf|service)$/.test(f)))
  writeFileSync(join(out, f), readFileSync(join(import.meta.dirname, f), 'utf8').replaceAll('\r\n', '\n'))
run('tar -czf learnlingo.tar.gz learnlingo-deploy', dist)
console.log('Ready: deploy/dist/learnlingo.tar.gz')
