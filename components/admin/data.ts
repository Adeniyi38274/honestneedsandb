import axios from 'axios'

export type Tone = '' | 'good' | 'wait' | 'bad'

/** Every status the staff pages show, in plain words, with the color of its dot. */
const STATE: Record<string, [string, Tone]> = {
  active: ['Live', 'good'],
  approved: ['Approved', 'good'],
  verified: ['Confirmed', 'good'],
  completed: ['Finished', 'good'],
  resolved: ['Sorted', 'good'],
  cleared: ['Cleared', 'good'],
  success: ['Done', 'good'],
  settled: ['Settled', 'good'],
  claimed: ['Paid', 'good'],
  visible: ['Showing', 'good'],
  paid: ['Paid', 'good'],
  pending: ['Waiting', 'wait'],
  submitted: ['Waiting', 'wait'],
  open: ['Open', 'wait'],
  new: ['New', 'wait'],
  investigating: ['Being looked into', 'wait'],
  needs_more_info: ['Asked for more', 'wait'],
  pending_hold: ['On hold', 'wait'],
  processing: ['Being sent', 'wait'],
  requested: ['Asked for', 'wait'],
  scheduled: ['Planned', 'wait'],
  paused: ['Paused', 'wait'],
  escalated: ['Passed up', 'wait'],
  drawing: ['Ready to draw', 'wait'],
  flagged: ['Flagged', 'bad'],
  rejected: ['Turned down', 'bad'],
  blocked: ['Blocked', 'bad'],
  failed: ['Failed', 'bad'],
  sent: ['Sent', 'good'],
  partially_sent: ['Only some got it', 'bad'],
  suspended: ['Suspended', 'bad'],
  confirmed_fraud: ['Fraud', 'bad'],
  refunded: ['Refunded', ''],
  cancelled: ['Cancelled', ''],
  dismissed: ['Dismissed', ''],
  hidden: ['Hidden', ''],
  removed: ['Removed', ''],
  deleted: ['Deleted', ''],
  expired: ['Ran out', ''],
  draft: ['Draft', ''],
  closed: ['Closed', ''],
  rolled_back: ['Undone', ''],
}
export const stateOf = (status?: string | null): [string, Tone] => (status && STATE[status.toLowerCase()]) || [words(status) || 'Unknown', '']

export const SEVERITY: Record<string, [string, Tone]> = { critical: ['Critical', 'bad'], high: ['High', 'bad'], medium: ['Medium', 'wait'], low: ['Low', ''] }

/** "user.role_changed" reads as "User role changed". */
export const words = (key?: string | null) => {
  const text = (key ?? '').replace(/([a-z\d])([A-Z])/g, '$1 $2').replace(/[._-]+/g, ' ').trim().toLowerCase()
  return text && text[0].toUpperCase() + text.slice(1)
}

export const noAccess = (error: unknown) => axios.isAxiosError(error) && error.response?.status === 403

export const dateOf = (at?: string | null) => (at ? new Date(at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '')
export const timeOf = (at?: string | null) => (at ? new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '')

/** Saves text or a file to the person's device. */
export function saveFile(name: string, body: Blob | string, type = 'text/plain') {
  const url = URL.createObjectURL(typeof body === 'string' ? new Blob([body], { type }) : body)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
