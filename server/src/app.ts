import cookie from '@fastify/cookie'
import fastifyStatic from '@fastify/static'
import type { GroupUpdate, ImportRequest, SessionInput } from '@learn-lingo/shared'
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from 'fastify'
import { existsSync } from 'node:fs'
import { Readable } from 'node:stream'
import type { ReadableStream } from 'node:stream/web'
import { AdminSessions, Limiter, SESSION_DAYS, verifyPassword } from './auth.ts'
import { Content, ContentError } from './content.ts'
import type { Db } from './db.ts'
import { isAllowedAudio, USER_AGENT, type Fetch } from './pronunciation.ts'

const COOKIE = 'll_admin'

const id = { type: 'string', minLength: 1, maxLength: 64 } as const
const word = { type: 'string', minLength: 1, maxLength: 80 } as const
const meaning = { type: 'string', minLength: 1, maxLength: 400 } as const
const words = { type: 'array', minItems: 1, maxItems: 40 } as const
const params = { type: 'object', required: ['id'], properties: { id } } as const
const object = (properties: Record<string, unknown>, required = Object.keys(properties)) =>
  ({ type: 'object', additionalProperties: false, required, properties }) as const

const sessionBody = object({
  number: { type: 'integer', minimum: 1, maximum: 9999 },
  title: { type: ['string', 'null'], maxLength: 80 },
  date: { type: 'string', format: 'date' },
})
const importBody = object({
  session: { oneOf: [object({ id }), object({ create: sessionBody })] },
  items: {
    type: 'array', minItems: 1, maxItems: 500,
    items: {
      oneOf: [
        object({ action: { const: 'create' }, words: { ...words, items: word }, meaningFa: meaning, separateFrom: { type: 'array', maxItems: 200, items: id } }),
        object({ action: { const: 'merge' }, groupId: id, words: { ...words, items: word }, meaningFa: meaning }),
      ],
    },
  },
})
const groupBody = object({
  sessionId: id, meaningFa: meaning,
  words: { ...words, items: object({ id, text: word }, ['text']) },
})

export interface AppOptions {
  db: Db
  passwordHash: string
  webDir?: string
  fetch?: Fetch
  logger?: boolean
}

export async function buildApp({ db, passwordHash, webDir, fetch = globalThis.fetch, logger = false }: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger: logger ? { level: 'warn' } : false,
    // Only the web server on this machine may say who the visitor is.
    trustProxy: 'loopback',
    bodyLimit: 512 * 1024,
    ajv: { customOptions: { removeAdditional: false, coerceTypes: false } },
  })
  const content = new Content(db)
  const admins = new AdminSessions(db)
  admins.bindToPassword(passwordHash)
  const logins = new Limiter(5, 15 * 60_000)
  // Generous: a whole class may sit behind one Wi-Fi address.
  const plays = new Limiter(300, 60_000)

  // JSON only. Browsers cannot send JSON across sites without asking, which plain forms can.
  app.removeContentTypeParser('text/plain')
  await app.register(cookie)

  app.addHook('onSend', async (req, reply) => {
    reply.header('x-content-type-options', 'nosniff')
    reply.header('referrer-policy', 'no-referrer')
    reply.header('content-security-policy',
      "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'")
    if (req.url.startsWith('/api/')) reply.header('cache-control', 'no-store')
  })

  app.setErrorHandler((error: Error & { statusCode?: number; validation?: unknown }, req, reply) => {
    if (error instanceof ContentError) return reply.code(error.status).send({ error: error.code, detail: error.detail })
    if (error.validation) return reply.code(400).send({ error: 'invalid-input' })
    const status = error.statusCode ?? 500
    if (status >= 500) req.log.error(error)
    return reply.code(status).send({ error: status >= 500 ? 'server-error' : 'bad-request' })
  })

  app.get('/api/ping', async (_, reply) => reply.code(204).send())

  app.get<{ Querystring: { since?: string; epoch?: string } }>('/api/sync', async (req) => {
    const since = Number(req.query.since ?? 0)
    return content.sync(Number.isSafeInteger(since) ? since : 0, req.query.epoch ?? null)
  })

  /** Streams a recording straight from its source. Takes a word id, never a link. */
  app.get<{ Params: { id: string } }>('/api/audio/:id', { schema: { params } }, async (req, reply) => {
    const wait = plays.take(req.ip)
    if (wait) return reply.code(429).header('retry-after', wait).send({ error: 'too-many-requests' })
    const url = content.audioUrl(req.params.id)
    if (!url || !isAllowedAudio(url)) return reply.code(404).send({ error: 'no-audio' })

    const abort = new AbortController()
    reply.raw.once('close', () => abort.abort())
    const slow = setTimeout(() => abort.abort(), 10_000)
    let upstream: Response
    try {
      upstream = await fetch(url, {
        headers: { 'user-agent': USER_AGENT, ...(req.headers.range && { range: req.headers.range }) },
        redirect: 'error', signal: abort.signal,
      })
    } catch {
      return reply.code(502).send({ error: 'audio-unavailable' })
    } finally {
      clearTimeout(slow)
    }
    const type = upstream.headers.get('content-type') ?? ''
    if (!upstream.ok || !type.startsWith('audio/') || !upstream.body) {
      void upstream.body?.cancel()
      return reply.code(502).send({ error: 'audio-unavailable' })
    }
    reply.code(upstream.status).header('content-type', type)
      // Stops nginx from spooling the sound to a temporary file.
      .header('x-accel-buffering', 'no')
    for (const h of ['content-length', 'content-range', 'accept-ranges']) {
      const v = upstream.headers.get(h)
      if (v) reply.header(h, v)
    }
    return reply.send(Readable.fromWeb(upstream.body as ReadableStream))
  })

  const cookieOptions = { path: '/api/admin', httpOnly: true, secure: true, sameSite: 'strict' } as const

  app.post<{ Body: { password: string } }>('/api/admin/login',
    { schema: { body: object({ password: { type: 'string', minLength: 1, maxLength: 200 } }) } },
    async (req, reply) => {
      // Counted before checking, so parallel guesses cannot slip through.
      const wait = logins.take(req.ip)
      if (wait) return reply.code(429).header('retry-after', wait).send({ error: 'too-many-attempts', detail: { seconds: wait } })
      if (!(await verifyPassword(req.body.password, passwordHash))) return reply.code(401).send({ error: 'wrong-password' })
      logins.clear(req.ip)
      return reply.setCookie(COOKIE, admins.create(), { ...cookieOptions, maxAge: SESSION_DAYS * 86_400 }).code(204).send()
    })

  await app.register(async (admin) => {
    admin.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
      if (!admins.valid(req.cookies[COOKIE])) return reply.code(401).send({ error: 'login-required' })
    })

    admin.get('/me', async (_, reply) => reply.code(204).send())
    admin.post('/logout', async (req, reply) => {
      admins.remove(req.cookies[COOKIE]!)
      return reply.clearCookie(COOKIE, cookieOptions).code(204).send()
    })
    admin.post<{ Body: SessionInput }>('/sessions', { schema: { body: sessionBody } },
      async (req, reply) => reply.code(201).send({ id: content.createSession(req.body) }))
    admin.put<{ Params: { id: string }; Body: SessionInput }>('/sessions/:id', { schema: { params, body: sessionBody } },
      async (req, reply) => { content.updateSession(req.params.id, req.body); return reply.code(204).send() })
    admin.delete<{ Params: { id: string } }>('/sessions/:id', { schema: { params } },
      async (req, reply) => { content.deleteSession(req.params.id); return reply.code(204).send() })
    admin.post<{ Body: ImportRequest }>('/import', { schema: { body: importBody } },
      async (req, reply) => reply.code(201).send(content.importGroups(req.body)))
    admin.put<{ Params: { id: string }; Body: GroupUpdate }>('/groups/:id', { schema: { params, body: groupBody } },
      async (req, reply) => { content.updateGroup(req.params.id, req.body); return reply.code(204).send() })
    admin.delete<{ Params: { id: string } }>('/groups/:id', { schema: { params } },
      async (req, reply) => { content.deleteGroup(req.params.id); return reply.code(204).send() })
  }, { prefix: '/api/admin' })

  const serveWeb = webDir !== undefined && existsSync(webDir)
  if (serveWeb) {
    await app.register(fastifyStatic, {
      root: webDir,
      setHeaders: (reply, path) => {
        // Hashed files never change; everything else must be checked so updates arrive.
        const hashed = /[\\/]assets[\\/]/.test(path)
        reply.header('cache-control', hashed ? 'public, max-age=31536000, immutable' : 'no-cache')
      },
      cacheControl: false,
    })
  }
  app.setNotFoundHandler((req, reply) => {
    const page = serveWeb && req.method === 'GET' && !req.url.startsWith('/api/') && !/\.\w+($|\?)/.test(req.url)
    return page ? reply.sendFile('index.html') : reply.code(404).send({ error: 'not-found' })
  })

  return app
}
