import type { Metadata } from 'next'
import PrayerCheck from '@/components/studio/PrayerCheck'

export const metadata: Metadata = { title: 'Prayers to check' }

export default function PrayerModerationRoute() {
  return <PrayerCheck />
}
