'use client'

/**
 * UpgradeAnotherCampaignButton
 * -------------------------------------------------------------------------
 * Rendered on CampaignCard. Visible to any signed-in viewer; signed-out
 * viewers see a disabled button that routes to login.
 *
 * Visibility rules (purely rendering — server re-checks on mutation):
 *   - Not shown at all on sharing (already-upgraded) campaigns.
 *   - Disabled with a reason when the viewer is not a qualified sponsor,
 *     or when the campaign is in a non-upgradeable state.
 *
 * Eligibility is fetched lazily on hover/click to keep the card list cheap.
 */

import { useCallback, useState } from 'react'
import { useRouter } from 'next/navigation'
import styled, { css } from 'styled-components'
import { ArrowUpCircle } from 'lucide-react'
import { toast } from 'react-toastify'

import { tk } from '@/styles/dashboardTokens'
import { campaignUpgradeService, type UpgradeEligibility } from '@/services/campaignUpgradeService'

// Quiet by default so it never competes with the card's own link; `outline`
// gives it the same weight as the other actions beside a campaign.
const UpgradeBtn = styled.button<{ $outline: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: ${tk.blue};
  font: inherit;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  &:hover:not(:disabled) { text-decoration: underline; text-underline-offset: 4px; }
  &:disabled { opacity: 0.6; cursor: default; }

  ${(p) =>
    p.$outline &&
    css`
      width: 100%;
      min-height: 52px;
      border-radius: 12px;
      box-shadow: inset 0 0 0 2px ${tk.border};
      color: ${tk.ink};
      &:hover:not(:disabled) { text-decoration: none; box-shadow: inset 0 0 0 2px ${tk.blue}; }
    `}
`

interface Campaign {
  campaign_id: string
  _id?: string
  campaign_type?: 'fundraising' | 'sharing'
  creator_id?: string
}

interface Props {
  campaign: Campaign
  viewerId?: string | null
  isAuthenticated: boolean
  variant?: 'link' | 'outline'
}

export default function UpgradeAnotherCampaignButton({ campaign, viewerId, isAuthenticated, variant = 'link' }: Props) {
  const router = useRouter()
  const [working, setWorking] = useState(false)

  const isOwnCampaign = !!(viewerId && campaign.creator_id && String(viewerId) === String(campaign.creator_id))
  const isAlreadyUpgraded = campaign.campaign_type === 'sharing'


  const handleClick = useCallback(async () => {
    if (!isAuthenticated) {
      // useLogin sends people back to this path after they sign in.
      localStorage.setItem('redirect_after_login', `/campaigns/${campaign.campaign_id}`)
      router.push('/login')
      return
    }
    setWorking(true)
    try {
      // getEligibility already unwraps `data.data` into a flat UpgradeEligibility.
      // The sponsor path is allowed when the campaign itself is upgradeable AND
      // the viewer qualifies as a sponsor (actor_role === 'sponsor'). A viewer
      // with no donate/share history on this campaign comes back as 'viewer'
      // with no blocking reason listed — that case needs its own message.
      const el: UpgradeEligibility = await campaignUpgradeService.getEligibility(
        campaign.campaign_id
      )

      if (el.actor_role === 'sponsor' && el.eligible) {
        router.push(`/campaigns/${encodeURIComponent(campaign.campaign_id)}/upgrade?role=sponsor`)
        return
      }

      if (el.actor_role === 'viewer') {
        toast.info(
          'Only supporters who have donated to or shared this campaign can request an upgrade for it. Donate or share first, then try again.'
        )
        return
      }

      const firstBlock = el.reasons?.find((r) => r.blocking)
      toast.info(firstBlock?.message || 'You cannot upgrade this campaign right now.')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not check eligibility'
      toast.error(message)
    } finally {
      setWorking(false)
    }
  }, [campaign.campaign_id, isAuthenticated, router])

  // The whole affordance is suppressed when the campaign is irrelevant for
  // sponsor-upgrade; render nothing rather than a disabled button nobody can
  // ever use.
  if (isAlreadyUpgraded || isOwnCampaign) return null

  return (
    <UpgradeBtn
      $outline={variant === 'outline'}
      type="button"
      onClick={handleClick}
      disabled={working}
      aria-label="Help upgrade this campaign"
    >
      <ArrowUpCircle size={18} aria-hidden />
      {working ? 'Checking…' : 'Help upgrade'}
    </UpgradeBtn>
  )
}
