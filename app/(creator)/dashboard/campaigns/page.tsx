import { Suspense } from 'react'
import type { Metadata } from 'next'
import CampaignList from '@/components/studio/CampaignList'

export const metadata: Metadata = { title: 'Your campaigns' }

export default function CreatorCampaignsPage() {
  return (
    <Suspense>
      <CampaignList />
    </Suspense>
  )
}
