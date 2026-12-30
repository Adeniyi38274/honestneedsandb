import type { Metadata } from 'next'
import Pool from '@/components/sponsor/Pool'

export const metadata: Metadata = { title: 'Sponsorship pool' }

export default function Page() {
  return <Pool />
}
