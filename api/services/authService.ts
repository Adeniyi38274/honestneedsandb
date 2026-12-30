import axios, { type AxiosRequestConfig } from 'axios'
import { apiClient, getApiErrorCode, getApiErrorMessage, isNotSetUp, refreshAccessToken } from '@/lib/api'
import type { User } from '@/store/authStore'

export interface AuthResponse {
  success: boolean
  data?: { user: User; token: string }
  error?: string
}

export interface ResetTokenData {
  valid: boolean
  email?: string
  error?: string
  /** The check never got an answer, so the link may still be good. */
  unreachable?: boolean
}

interface Result {
  success: boolean
  error?: string
}

/**
 * The forms explain their own errors, so no pop-ups for these. Never retried
 * automatically either: a repeated sign-up or reset can fail the second time
 * after quietly working the first.
 */
const QUIET = { silentStatuses: [400, 401, 403, 404, 409, 410, 422, 429], skipRetry: true } as AxiosRequestConfig

const statusOf = (err: unknown) => (axios.isAxiosError(err) ? err.response?.status : undefined)
const isUnreachable = (err: unknown) => {
  const status = statusOf(err)
  return !status || status >= 500
}

const SAYS_WHY = ['ACCOUNT_BLOCKED', 'ACCOUNT_CLOSED', 'CANNOT_DELETE_ADMIN', 'INVALID_CURRENT_PASSWORD', 'INVALID_PASSWORD', 'PASSWORD_SAME_AS_CURRENT', 'WEAK_PASSWORD']
const sentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`)

/** What went wrong, in words that say what to do next. */
function explain(err: unknown, byStatus: Record<number, string>, fallback: string): string {
  const status = statusOf(err)
  if (!status) return 'We can’t reach Honest Need right now. Check your connection and try again.'
  if (status === 429) return sentence(getApiErrorMessage(err, 'Too many tries. Wait a few minutes, then try again.'))
  // The server knows exactly what's wrong in these cases, and what to do about it.
  if (isNotSetUp(err) || SAYS_WHY.includes(getApiErrorCode(err) ?? '')) return sentence(getApiErrorMessage(err, fallback))
  if (status >= 500) return 'Something went wrong on our side. Try again in a minute.'
  return byStatus[status] ?? getApiErrorMessage(err, fallback)
}

/** Replies come either bare or wrapped as `{ success, data }`. */
type Reply = { user?: User; token?: string; refreshToken?: string; email?: string; exists?: boolean }
const unwrap = (body: Reply & { data?: Reply }): Reply => ({ ...body, ...body?.data })

/** Reads a sign-in reply and keeps the refresh token, which renews the session quietly. */
function session(body: Reply): AuthResponse {
  const { user, token, refreshToken } = unwrap(body)
  if (!user || !token) return { success: false, error: 'We couldn’t finish logging you in. Try again.' }
  if (refreshToken) localStorage.setItem('refresh_token', refreshToken)
  return { success: true, data: { user, token } }
}

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const { data } = await apiClient.post('/auth/login', { email: email.toLowerCase(), password }, QUIET)
      return session(data)
    } catch (err) {
      const wrong = 'That email and password don’t match. Check both, or reset your password.'
      return { success: false, error: explain(err, { 401: wrong, 404: wrong }, wrong) }
    }
  },

  async register(email: string, displayName: string, password: string): Promise<AuthResponse> {
    try {
      const { data } = await apiClient.post('/auth/register', { email: email.toLowerCase(), displayName, password }, QUIET)
      return session(data)
    } catch (err) {
      const taken = 'There’s already an account with this email. Log in, or reset your password.'
      return { success: false, error: explain(err, { 409: taken }, 'We couldn’t create your account. Try again.') }
    }
  },

  async requestPasswordReset(email: string): Promise<Result> {
    try {
      await apiClient.post(
        '/auth/request-password-reset',
        // The API requires resetUrl and adds `/reset-password?token=…` itself,
        // so send only the site's address.
        { email: email.toLowerCase(), resetUrl: window.location.origin },
        QUIET
      )
      return { success: true }
    } catch (err) {
      // Never say whether an email has an account: that tells strangers who is here.
      if (statusOf(err) === 404) return { success: true }
      return { success: false, error: explain(err, {}, 'We couldn’t send the link. Try again.') }
    }
  },

  async verifyResetToken(token: string): Promise<ResetTokenData> {
    try {
      const { data } = await apiClient.get(`/auth/verify-reset-token/${encodeURIComponent(token)}`, QUIET)
      return { valid: true, email: unwrap(data).email }
    } catch (err) {
      return { valid: false, unreachable: isUnreachable(err), error: explain(err, {}, 'This link has expired.') }
    }
  },

  async resetPassword(token: string, password: string): Promise<Result> {
    try {
      await apiClient.post('/auth/reset-password', { token, password }, QUIET)
      return { success: true }
    } catch (err) {
      const spent = 'This link has expired. Ask for a new one from the log in page.'
      return { success: false, error: explain(err, { 401: spent, 404: spent, 410: spent }, 'We couldn’t save your password. Try again.') }
    }
  },

  async checkEmailExists(email: string): Promise<boolean> {
    try {
      const { data } = await apiClient.post('/auth/check-email', { email: email.toLowerCase() }, QUIET)
      return !!unwrap(data).exists
    } catch {
      return false // Signing up still catches it.
    }
  },

  async logout(): Promise<void> {
    // Both keys are given back, so neither works again. Leaving never waits long.
    const refreshToken = localStorage.getItem('refresh_token')
    await apiClient.post('/auth/logout', { refreshToken }, { ...QUIET, timeout: 5000 }).catch(() => {})
  },

  /** The account as it is now, `'ended'` if this login no longer works, or null if we couldn't ask. */
  async whoAmI(): Promise<Partial<User> | 'ended' | null> {
    const ask = async () => {
      const { data } = await apiClient.get('/auth/me', QUIET)
      const u = data?.data?.user
      return u ? { role: u.role, displayName: u.display_name, email: u.email, avatar: u.avatar_url ?? undefined, verified: u.verified } : null
    }
    try {
      return await ask()
    } catch (err) {
      if (statusOf(err) !== 401) return null
      if (!(await refreshAccessToken())) return navigator.onLine ? 'ended' : null
      return ask().catch(() => null)
    }
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<Result & { token?: string }> {
    try {
      const { data } = await apiClient.post('/auth/change-password', { currentPassword, newPassword }, QUIET)
      const { token, refreshToken } = unwrap(data)
      if (refreshToken) localStorage.setItem('refresh_token', refreshToken)
      return { success: true, token }
    } catch (err) {
      return { success: false, error: explain(err, {}, 'We couldn’t save your password. Try again.') }
    }
  },

  async closeAccount(password: string): Promise<Result> {
    try {
      await apiClient.delete('/auth/account', { ...QUIET, data: { password } })
      return { success: true }
    } catch (err) {
      return { success: false, error: explain(err, {}, 'We couldn’t close your account. Try again.') }
    }
  },
}
