import type { Metadata } from 'next'
import Hub from '@/components/volunteer/Hub'

export const metadata: Metadata = { title: 'Volunteering' }

export default function Page() {
  return <Hub />
}
