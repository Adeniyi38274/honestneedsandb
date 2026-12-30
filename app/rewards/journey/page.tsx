import type { Metadata } from 'next'
import Journey from '@/components/rewards/Journey'

export const metadata: Metadata = { title: 'Your journey' }

export default function Page() {
  return <Journey />
}
