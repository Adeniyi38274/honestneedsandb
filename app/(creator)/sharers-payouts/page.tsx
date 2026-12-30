import type { Metadata } from 'next'
import PaySharers from '@/components/pay/PaySharers'

export const metadata: Metadata = { title: 'Pay sharers' }

export default function SharersPayoutsPage() {
  return <PaySharers />
}
