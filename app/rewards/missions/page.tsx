import type { Metadata } from 'next'
import Missions from '@/components/rewards/Missions'

export const metadata: Metadata = { title: 'Missions' }

export default function Page() {
  return <Missions />
}
