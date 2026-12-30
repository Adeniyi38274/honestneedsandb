import type { Metadata } from 'next'
import { Opportunities } from '@/components/volunteer/Opportunities'

export const metadata: Metadata = { title: 'Volunteer near you' }

export default function Page() {
  return <Opportunities />
}
