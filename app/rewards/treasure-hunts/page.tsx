import type { Metadata } from 'next'
import { Hunts } from '@/components/rewards/Hunts'

export const metadata: Metadata = { title: 'Treasure hunts' }

export default function Page() {
  return <Hunts />
}
