import type { Metadata } from 'next'
import { NewMessage } from '@/components/support/Support'

export const metadata: Metadata = { title: 'Write to us' }

export default function Page() {
  return <NewMessage />
}
