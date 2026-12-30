import type { Metadata } from 'next'
import Leaderboards from '@/components/rewards/Leaderboards'

export const metadata: Metadata = { title: 'Leaderboards' }

export default function Page() {
  return <Leaderboards />
}
