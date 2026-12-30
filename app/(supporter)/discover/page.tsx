import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Discover from '@/components/give/Discover'

export const metadata: Metadata = { title: 'For you' }

export default function Page() {
  return (
    <ProtectedRoute>
      <Discover />
    </ProtectedRoute>
  )
}
