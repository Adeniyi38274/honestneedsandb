import type { Metadata } from 'next'
import SponsorWall from '@/components/sponsor/SponsorWall'

export const metadata: Metadata = { title: 'Our sponsors' }

export default function Page() {
  return <SponsorWall />
}
