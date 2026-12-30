import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Prayers from '@/components/give/Prayers'

export const metadata: Metadata = { title: 'My prayers' }

export default function Page() {
  return (
    <ProtectedRoute>
      <Prayers />
    </ProtectedRoute>
  )
}
