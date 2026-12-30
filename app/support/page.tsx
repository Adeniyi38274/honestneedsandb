import type { Metadata } from 'next'
import { Messages } from '@/components/support/Support'

export const metadata: Metadata = { title: 'Get help' }

export default function Page() {
  return <Messages />
}
