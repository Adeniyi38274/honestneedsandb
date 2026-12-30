import { homeRoute } from './homeRoute'

const KEY = 'redirect_after_login'
const SIGNED_OUT = /^\/(login|register|forgot-password|reset-password|unauthorized)(\/|\?|$)/

/** Only pages of this app: anything else could send people to a look-alike site. */
const isOwnPage = (path?: string | null): path is string =>
  !!path && path.startsWith('/') && !/^\/[/\\]/.test(path) && !SIGNED_OUT.test(path)

/** Keeps the page someone was sent away from, so logging in can take them back. */
export function rememberReturn(path?: string | null) {
  if (typeof window !== 'undefined' && isOwnPage(path)) localStorage.setItem(KEY, path)
}

/** Where to go after logging in. Used once, then forgotten. */
export function takeReturn(role?: string | null): string {
  const path = localStorage.getItem(KEY)
  localStorage.removeItem(KEY)
  return isOwnPage(path) ? path : homeRoute(role)
}
