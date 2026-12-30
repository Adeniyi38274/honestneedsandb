export type PaymentMethodType = 'stripe' | 'bank_transfer' | 'mobile_money'

/** Somewhere a person can be paid. Account numbers only ever go out; replies carry the last four. */
export interface PaymentMethod {
  id?: string
  type: PaymentMethodType
  provider?: 'stripe' | 'plaid' | 'twilio' | 'manual'
  displayName?: string
  isPrimary?: boolean
  status?: string
  verificationStatus?: string
  stripe_token?: string
  card_brand?: 'visa' | 'mastercard' | 'amex' | 'discover'
  card_last_four?: string
  cardLastFour?: string
  card_expiry_month?: number
  card_expiry_year?: number
  bank_account_last_four?: string
  bankAccountLastFour?: string
  bank_account_holder?: string
  bankAccountHolder?: string
  bank_name?: string
  bankName?: string
  bank_account_type?: 'checking' | 'savings'
  bankAccountType?: 'checking' | 'savings'
  bank_account?: {
    account_holder: string
    account_number: string
    routing_number?: string
    bank_name?: string
    account_type?: 'checking' | 'savings'
  }
  mobile_number?: string
  mobileNumber?: string
  mobile_provider?: string
  mobileProvider?: string
}
