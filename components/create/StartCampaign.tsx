'use client'

import { Megaphone } from 'lucide-react'
import StatePage from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import CampaignSetup from './CampaignSetup'

/** Only creator accounts can run campaigns, and only our team can turn that on. */
export default function StartCampaign() {
  const role = useAuthStore((st) => st.user?.role)
  if (role === 'creator' || role === 'admin') return <CampaignSetup />
  return (
    <StatePage
      sign={<Megaphone size={64} />}
      title="Your account can’t run campaigns yet"
      actions={
        <>
          <Button as="link" href="/contact" size="lg">
            Ask us to turn it on
          </Button>
          <Button as="link" href="/campaigns" size="lg" variant="secondary">
            Browse campaigns
          </Button>
        </>
      }
    >
      Tell us what you need help with and our team will set your account up.
    </StatePage>
  )
}
