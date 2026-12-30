/** "3 hours ago", then a date after a month. */
export function timeAgo(iso?: string | null): string {
  if (!iso) return ''
  const then = new Date(iso)
  const minutes = Math.floor((Date.now() - then.getTime()) / 60000)
  if (Number.isNaN(minutes)) return ''
  const say = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'} ago`
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return say(minutes, 'minute')
  if (minutes < 1440) return say(Math.floor(minutes / 60), 'hour')
  if (minutes < 43200) return say(Math.floor(minutes / 1440), 'day')
  return then.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}
