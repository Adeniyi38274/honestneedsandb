'use client'

/**
 * "Ask the creator to turn this into a Share Campaign" — the supporter's side
 * of a sponsored upgrade.
 *
 * This is the entry point for the user-to-user upgrade. It is a REQUEST, never
 * a change: the upgrade obliges the campaign OWNER to pay sharers directly out
 * of their own pocket, and no third party can take on someone else's financial
 * obligation. So this component can only ever create a pending request that the
 * owner approves or declines in their inbox.
 *
 * Who sees it: only supporters the server has already qualified — people who
 * donated to or verifiably shared this campaign, on an account at least a week
 * old. Everyone else gets `actor_role: 'viewer'` and this renders nothing,
 * which keeps it from becoming a nag button on every campaign.
 *
 * States: available · request pending (yours, cancellable) · request pending
 * (someone else's) · owner not payout-ready · hidden.
 */

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import s from '@/components/campaign/detail.module.css'
import {
  useUpgradeEligibility,
  useRequestUpgradeForOther,
  useResolveUpgradeRequest,
} from '@/hooks/useCampaignUpgrade'
import { useUser } from '@/hooks/useUser'

export interface SponsorUpgradeRequestProps {
  campaignId: string
}

export function SponsorUpgradeRequest({ campaignId }: SponsorUpgradeRequestProps) {
  const { user } = useUser()
  const { data, isLoading, isError } = useUpgradeEligibility(campaignId, !!user)
  const request = useRequestUpgradeForOther(campaignId)
  const { cancel } = useResolveUpgradeRequest()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')

  // Quiet by design: no skeleton, no error block. This is a secondary
  // affordance on someone else's campaign page and must never be noise.
  if (isLoading || isError || !data) return null

  // Owners use UpgradeToShareCard; unqualified viewers get nothing at all.
  if (data.actor_role !== 'sponsor') return null

  // Already a Share Campaign, or blocked for a reason a supporter can't fix.
  if (data.campaign.already_share_campaign) return null

  const pending = data.pending_upgrade
  const isMyRequest = pending && user && String(pending.initiated_by) === String(user.id)

  if (pending) {
    return (
      <div role="group" className={s.ask} aria-label="Upgrade request status">
        <h3>
          {isMyRequest ? 'Your request is with the creator' : 'An upgrade request is pending'}
        </h3>
        <p>
          {isMyRequest
            ? "The creator has been notified. They'll decide whether to turn this into a Share Campaign."
            : 'Someone has already asked the creator to turn this into a Share Campaign.'}
        </p>
        {isMyRequest && (
          <div className={s.row}>
            <Button
              size="sm"
              variant="ghost"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate({ upgradeId: pending.id })}
            >
              {cancel.isPending ? 'Cancelling…' : 'Cancel my request'}
            </Button>
          </div>
        )}
      </div>
    )
  }

  // The one blocker worth surfacing to a supporter: the creator has no payout
  // method, so nobody could be paid even if they said yes. Stated plainly, and
  // without exposing anything about their payment details.
  const ownerNotReady = !data.payout_readiness.ready
  if (ownerNotReady) {
    return (
      <div role="group" className={s.ask} aria-label="Upgrade request unavailable">
        <h3> Share rewards aren&apos;t set up here
        </h3>
        <p>
          This creator hasn&apos;t set up a way to pay share rewards yet, so this campaign
          can&apos;t become a Share Campaign right now.
        </p>
      </div>
    )
  }

  return (
    <div role="group" className={s.ask} aria-label="Ask the creator to add share rewards">
      <h3> Help this campaign go further
      </h3>
      <p>
        You can ask the creator to turn this into a Share Campaign, so supporters earn a reward for
        sharing it. They decide the amounts, and nothing changes unless they agree.
      </p>

      {!open ? (
        <div className={s.row}>
          <Button size="sm" onClick={() => setOpen(true)}>
            Ask the creator
          </Button>
        </div>
      ) : (
        <>
          <textarea rows={3}
            placeholder="Add a short note for the creator (optional)"
            maxLength={500}
            value={reason}
            disabled={request.isPending}
            onChange={(e) => setReason(e.target.value)}
            aria-label="Note for the creator"
          />
          <div className={s.row}>
            <Button
              size="sm"
              disabled={request.isPending}
              onClick={() =>
                request.mutate(
                  { reason: reason.trim() || undefined },
                  {
                    onSuccess: () => {
                      setOpen(false)
                      setReason('')
                    },
                  }
                )
              }
            >
              {request.isPending ? 'Sending…' : 'Send request'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={request.isPending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

export default SponsorUpgradeRequest
