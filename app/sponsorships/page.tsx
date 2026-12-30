import type { Metadata } from 'next'
import Sponsorships from '@/components/sponsor/Sponsorships'

export const metadata: Metadata = { title: 'Sponsor your neighbors' }

export default function Page() {
  return <Sponsorships />
}
