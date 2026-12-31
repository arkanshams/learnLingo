import type { GroupUpdate, ImportRequest, SessionInput } from '@learn-lingo/shared'
import { syncNow } from '../lib/sync.ts'

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly detail?: unknown) { super(code) }
}

export async function call<T = void>(method: string, path: string, body?: unknown): Promise<T> {
  let r: Response
  try {
    r = await fetch(`/api/admin${path}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(20_000),
      ...(body !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
    })
  } catch {
    throw new ApiError(0, 'offline')
  }
  if (r.status === 204) return undefined as T
  const data = await r.json().catch(() => ({})) as { error?: string; detail?: unknown }
  if (!r.ok) throw new ApiError(r.status, data.error ?? 'server-error', data.detail)
  return data as T
}

/** Saves, then refreshes this device's copy so the screen shows the result. */
async function change<T = void>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await call<T>(method, path, body)
  await syncNow()
  return r
}

export const api = {
  updateSession: (id: string, s: SessionInput) => change('PUT', `/sessions/${id}`, s),
  deleteSession: (id: string) => change('DELETE', `/sessions/${id}`),
  importGroups: (r: ImportRequest) => change<{ sessionId: string }>('POST', '/import', r),
  updateGroup: (id: string, g: GroupUpdate) => change('PUT', `/groups/${id}`, g),
  deleteGroup: (id: string) => change('DELETE', `/groups/${id}`),
}

const messages: Record<string, string> = {
  offline: 'به سرور وصل نشدم. اینترنت رو چک کن و دوباره بزن.',
  'wrong-password': 'رمز درست نیست.',
  'login-required': 'دوباره وارد شو.',
  'session-number-taken': 'جلسه‌ای با این شماره هست. شماره‌ی دیگه‌ای بذار.',
  'incomplete-line': 'هر گروه هم کلمه‌ی انگلیسی می‌خواد هم معنی فارسی.',
  'repeated-word': 'یه کلمه دو بار توی این گروه اومده.',
  'word-changed-elsewhere': 'این گروه جای دیگه‌ای عوض شده. صفحه رو تازه کن.',
  'group-not-found': 'این گروه دیگه وجود نداره.',
  'session-not-found': 'این جلسه دیگه وجود نداره.',
  'invalid-input': 'یکی از خانه‌ها درست پر نشده یا خیلی بلنده.',
}

export function explain(e: unknown): string {
  if (!(e instanceof ApiError)) throw e
  if (e.code === 'too-many-attempts') {
    const minutes = Math.ceil((e.detail as { seconds: number }).seconds / 60)
    return `چند بار اشتباه شد. ${minutes.toLocaleString('fa-IR')} دقیقه‌ی دیگه دوباره امتحان کن.`
  }
  return messages[e.code] ?? 'سرور جواب درستی نداد. چیزی ذخیره نشد، دوباره امتحان کن.'
}
