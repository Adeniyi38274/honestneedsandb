import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import Shares from '@/components/shares/Shares'

export const metadata: Metadata = { title: 'Your shares' }

export default function Page() {
  return (
    <ProtectedRoute>
      <Shares />
    </ProtectedRoute>
  )
}
