import type { Metadata } from 'next'
import Miracle from '@/components/rewards/Miracle'

export const metadata: Metadata = { title: 'Miracle Mode' }

export default function Page() {
  return <Miracle />
}
