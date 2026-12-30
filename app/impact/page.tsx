import type { Metadata } from 'next'
import Impact from '@/components/impact/Impact'

export const metadata: Metadata = { title: 'Our impact' }

export default function Page() {
  return <Impact />
}
