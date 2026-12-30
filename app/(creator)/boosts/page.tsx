import type { Metadata } from 'next'
import Boosts from '@/components/studio/Boosts'

export const metadata: Metadata = { title: 'Boosts' }

export default function BoostsPage() {
  return <Boosts />
}
