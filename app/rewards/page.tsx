import type { Metadata } from 'next'
import Hub from '@/components/rewards/Hub'

export const metadata: Metadata = { title: 'Rewards' }

export default function Page() {
  return <Hub />
}
