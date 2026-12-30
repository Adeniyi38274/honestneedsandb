import type { TicketCategory, TicketStatus } from '@/services/supportService'

export const TOPICS: [TicketCategory, string][] = [
  ['account', 'Logging in'],
  ['payment', 'Money and payouts'],
  ['campaign', 'A campaign'],
  ['volunteer', 'Volunteering'],
  ['veterans', 'Veterans'],
  ['trust_safety', 'Safety'],
  ['bug', 'Something’s broken'],
  ['other', 'Something else'],
]
export const topicName = (key: string) => TOPICS.find(([k]) => k === key)?.[1] ?? 'Something else'
export const STATE: Record<TicketStatus, [string, string]> = {
  open: ['With our team', 'wait'],
  pending: ['Waiting for you', 'bad'],
  resolved: ['Sorted', 'good'],
  closed: ['Closed', ''],
}
/** Social Security and card numbers. The server checks too. */
export const looksPrivate = (text: string) => /\b\d{3}-\d{2}-\d{4}\b/.test(text) || /\b(?:\d[ -]*?){13,16}\b/.test(text)
// Already printed across the site: footer, policies and terms.
export const EMAIL = 'jbowser727@gmail.com'
export const PHONE = '(209) 622-9391'
