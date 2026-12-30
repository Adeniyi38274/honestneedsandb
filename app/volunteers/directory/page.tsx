import type { Metadata } from 'next'
import Directory from '@/components/volunteer/Directory'

export const metadata: Metadata = { title: 'Find volunteers' }

export default function Page() {
  return <Directory />
}
