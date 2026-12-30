import { Suspense } from 'react'
import type { Metadata } from 'next'
import Inbox from '@/components/messages/Inbox'

export const metadata: Metadata = { title: 'Messages' }

export default function MessagesPage() {
  return (
    <Suspense>
      <Inbox />
    </Suspense>
  )
}
