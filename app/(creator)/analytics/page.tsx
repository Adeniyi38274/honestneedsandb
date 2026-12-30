import type { Metadata } from 'next'
import Reports from '@/components/studio/Reports'

export const metadata: Metadata = { title: 'Reports' }

export default function CreatorAnalyticsPage() {
  return <Reports />
}
