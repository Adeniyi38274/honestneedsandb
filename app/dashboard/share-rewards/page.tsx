import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import AskToBePaid from '@/components/shares/AskToBePaid'

export const metadata: Metadata = { title: 'Ask to be paid' }

export default function Page() {
  return (
    <ProtectedRoute>
      <AskToBePaid />
    </ProtectedRoute>
  )
}
