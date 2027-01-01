import { expect, it } from 'vitest'
import { hashPassword, verifyPassword } from '../src/auth.ts'

it('checks passwords one after another, and a failed check does not block the next', async () => {
  const hash = await hashPassword('correct horse', 1024)
  const broken = hash.replace('scrypt:1024:', 'scrypt:1000:') // N must be a power of two
  const results = await Promise.allSettled([
    verifyPassword('correct horse', hash), verifyPassword('correct horse', broken),
    verifyPassword('nope', hash), verifyPassword('correct horse', hash),
  ])
  expect(results.map((r) => (r.status === 'fulfilled' ? r.value : 'error'))).toEqual([true, 'error', false, true])
})
