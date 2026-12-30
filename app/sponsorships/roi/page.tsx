import type { Metadata } from 'next'
import SponsorResults from '@/components/sponsor/SponsorResults'

export const metadata: Metadata = { title: 'Your sponsorships' }

export default function Page() {
  return <SponsorResults />
}
