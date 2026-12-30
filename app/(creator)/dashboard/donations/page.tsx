import type { Metadata } from 'next'
import Donations from '@/components/studio/Donations'

export const metadata: Metadata = { title: 'Donations you’ve received' }

export default function CreatorDonationsPage() {
  return <Donations />
}
