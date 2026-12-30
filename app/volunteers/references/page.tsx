import type { Metadata } from 'next'
import References from '@/components/volunteer/References'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export const metadata: Metadata = { title: 'References' }

export default function Page() {
  return (
    <ProtectedRoute>
      <References />
    </ProtectedRoute>
  )
}
