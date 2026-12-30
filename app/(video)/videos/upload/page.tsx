import type { Metadata } from 'next'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import UploadVideo from '@/components/video/UploadVideo'

export const metadata: Metadata = { title: 'Upload a video' }

export default function Page() {
  return (
    <ProtectedRoute>
      <UploadVideo />
    </ProtectedRoute>
  )
}
