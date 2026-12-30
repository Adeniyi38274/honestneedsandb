import type { Metadata } from 'next'
import Hours from '@/components/volunteer/Hours'

export const metadata: Metadata = { title: 'Your hours' }

export default function Page() {
  return <Hours />
}
