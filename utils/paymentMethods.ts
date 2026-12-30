export interface PaymentMethod {
  type: string
  [key: string]: unknown
}

export interface PaymentDetails {
  label: string
  /** The exact thing to send money to, ready to copy. Empty when the creator left it out. */
  handle: string
  /** Extra lines, such as a routing number. */
  extra: { label: string; value: string }[]
  /** Opens the payment app or site at this person, where that is possible. */
  link?: string
  /** Bank details are shown only to someone who is donating. */
  sensitive?: boolean
}

const LABELS: Record<string, string> = {
  venmo: 'Venmo',
  paypal: 'PayPal',
  cashapp: 'Cash App',
  zelle: 'Zelle',
  bank: 'Bank transfer',
  bank_transfer: 'Bank transfer',
  crypto: 'Crypto',
  stripe: 'Card',
  other: 'Another way',
}

export const paymentLabel = (type?: string): string => {
  if (!type) return 'Payment'
  const words = type.replace(/_/g, ' ')
  return LABELS[type] || words.charAt(0).toUpperCase() + words.slice(1)
}

/** The first field that has a value; the API uses snake_case, the wizard camelCase. */
const read = (m: PaymentMethod, ...keys: string[]): string => {
  for (const k of keys) {
    const v = m[k]
    if (typeof v === 'string' && v.trim()) return v.trim()
  }
  return ''
}

export function paymentDetails(m: PaymentMethod): PaymentDetails {
  const label = paymentLabel(m.type)
  const extra: PaymentDetails['extra'] = []
  const add = (name: string, value: string) => value && extra.push({ label: name, value })

  switch (m.type) {
    case 'venmo': {
      const user = read(m, 'username', 'venmo_handle', 'handle').replace(/^@/, '')
      return { label, handle: user && `@${user}`, extra, link: user ? `https://venmo.com/${encodeURIComponent(user)}` : undefined }
    }
    case 'cashapp': {
      const tag = read(m, 'cashtag', 'cash_app_handle', 'handle').replace(/^\$/, '')
      return { label, handle: tag && `$${tag}`, extra, link: tag ? `https://cash.app/$${encodeURIComponent(tag)}` : undefined }
    }
    case 'bank':
    case 'bank_transfer':
      add('Bank', read(m, 'bank_name', 'bankName'))
      add('Name on account', read(m, 'account_holder', 'accountHolder', 'account_holder_name'))
      add('Routing number', read(m, 'routing_number', 'routingNumber'))
      return { label, handle: read(m, 'account_number', 'accountNumber'), extra, sensitive: true }
    case 'crypto':
      add('Currency', read(m, 'crypto_type', 'cryptoType').toUpperCase())
      return { label, handle: read(m, 'wallet_address', 'walletAddress'), extra }
    default:
      return { label, handle: read(m, 'email', 'paypal_email', 'phone', 'username', 'handle', 'details'), extra }
  }
}
