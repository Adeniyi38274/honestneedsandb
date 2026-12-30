import type { Metadata } from 'next'
import CampaignHelp from '@/components/assist/CampaignHelp'

export const metadata: Metadata = { title: 'Help with your campaign' }

export default async function CampaignAIPage({ params }: { params: Promise<{ campaignId: string }> }) {
  return <CampaignHelp id={(await params).campaignId} />
}
