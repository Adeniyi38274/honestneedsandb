import type { Metadata } from 'next'
import { Teams } from '@/components/rewards/Teams'

export const metadata: Metadata = { title: 'Teams' }

export default function Page() {
  return <Teams />
}
