'use client'

/**
 * Paid sharing, on the owner's view of their campaign: turn it on, see that
 * it's on, or see why it can't be turned on. Eligibility is fetched again each
 * time, so someone who has just added a payout account isn't still blocked.
 */

import { useState, type ReactNode } from 'react'
import { CircleCheck } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useUpgradeEligibility, useUpgradeCampaign } from '@/hooks/useCampaignUpgrade'
import { getApiErrorMessage } from '@/lib/api'
import PayoutMethodGate from './PayoutMethodGate'
import UpgradeModal from './UpgradeModal'
import s from './upgrade.module.css'

/** Reasons the owner can't do anything about right now. */
const HARD_BLOCKERS = ['CAMPAIGN_STATUS_INELIGIBLE', 'CAMPAIGN_NOT_ELIGIBLE']

export interface UpgradeToShareCardProps {
  campaignId: string
  /** Where the payout account page should send people back to. */
  returnTo?: string
}

const Card = ({ children }: { children: ReactNode }) => (
  <section className={s.card} aria-label="Paid sharing">
    <div>{children}</div>
    <div className={s.spread} aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  </section>
)

export function UpgradeToShareCard({ campaignId, returnTo }: UpgradeToShareCardProps) {
  const [open, setOpen] = useState(false)
  const { data, isLoading, isError } = useUpgradeEligibility(campaignId)
  const upgrade = useUpgradeCampaign(campaignId)

  if (isLoading) return <div className={s.waiting} aria-hidden="true" />
  // A failed check never breaks the campaign page, and only owners see this.
  if (isError || !data || data.actor_role !== 'creator') return null

  const back = returnTo || `/campaigns/${data.campaign.campaign_id}`

  if (data.campaign.already_share_campaign) {
    return (
      <Card>
        <h3>
          <CircleCheck size={24} aria-hidden />
          Paid sharing is on
        </h3>
        <p>People can earn a reward for sharing this campaign.</p>
      </Card>
    )
  }

  const stopped = data.reasons.find((r) => HARD_BLOCKERS.includes(r.code))
  if (stopped) {
    return (
      <Card>
        <h3>You can’t turn on paid sharing now</h3>
        <p>{stopped.message}</p>
      </Card>
    )
  }

  const noPayout = data.reasons.find((r) => r.code === 'NO_PAYOUT_METHOD' || r.code === 'PAYOUT_READINESS_CHECK_FAILED')
  return (
    <>
      <Card>
        <h3>Reward people who share this</h3>
        <p>Your page stays the same. You add a reward for each share that brings someone in.</p>
        {noPayout ? <PayoutMethodGate level="none" returnTo={back} message={noPayout.message} /> : data.payout_readiness.level === 'provisional' && <PayoutMethodGate level="provisional" method={data.payout_readiness.method} returnTo={back} />}
        {!noPayout && <Button onClick={() => setOpen(true)}>Turn on paid sharing</Button>}
      </Card>
      {open && (
        <UpgradeModal
          eligibility={data}
          returnTo={back}
          isSubmitting={upgrade.isPending}
          errorMessage={upgrade.error ? getApiErrorMessage(upgrade.error, 'That didn’t go through. Try again.') : null}
          onClose={() => {
            setOpen(false)
            upgrade.reset()
          }}
          // Stays open if it fails: trying again reuses the same key, so it can't happen twice.
          onConfirm={(payload) => upgrade.mutate(payload, { onSuccess: () => setOpen(false) })}
        />
      )}
    </>
  )
}

export default UpgradeToShareCard
