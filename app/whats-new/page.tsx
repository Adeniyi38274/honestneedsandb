import type { Metadata } from 'next'
import Whats from '@/components/impact/Whats'

export const metadata: Metadata = { title: 'What’s new' }

export default function Page() {
  return <Whats />
}
