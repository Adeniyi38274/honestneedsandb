/**
 * Where "home" is for a signed-in person. The creator dashboard only admits
 * creators and admins, so everyone else starts on their discovery feed.
 */
export function homeRoute(role?: string | null): string {
  return role === 'creator' || role === 'admin' ? '/dashboard' : '/discover'
}
