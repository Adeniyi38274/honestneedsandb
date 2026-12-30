import { Suspense } from 'react'
import type { Metadata } from 'next'
import StartCampaign from '@/components/create/StartCampaign'
import { ProtectedRoute } from '@/components/ProtectedRoute'

export const metadata: Metadata = {
  title: 'Start a campaign',
  description: 'Tell your story, set a goal and choose how people can pay you.',
}

export default function NewCampaignPage() {
  return (
    <ProtectedRoute>
      <Suspense>
        <StartCampaign />
      </Suspense>
    </ProtectedRoute>
  )
}
