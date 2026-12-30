import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Giving from '@/components/give/Giving'

export const metadata: Metadata = { title: 'My giving' }

export default function Page() {
  return (
    <ProtectedRoute>
      <Giving />
    </ProtectedRoute>
  )
}
