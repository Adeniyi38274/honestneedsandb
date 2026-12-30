'use client'

import { rewardNow } from '@/utils/shareRewards'
import Link from 'next/link'
import { Campaign } from '@/api/services/campaignService'
import BoostButton from '@/features/campaigns/boost/BoostButton'
import type { BoostSource } from '@/services/campaignBoostService'
import Tilt from '@/components/motion/Tilt'
import { MiracleModeBadge } from '@/components/campaign/MiracleModeBadge'
import UpgradeAnotherCampaignButton from '@/components/campaign/UpgradeAnotherCampaignButton'
import { useAuthUserId, useIsAuthenticated } from '@/store/authStore'
import { campaignMeters, campaignMoney, campaignPhoto, campaignPlace, count, dollars } from '@/utils/campaignFigures'
import s from './browse.module.css'

interface CampaignCardProps {
  campaign: Campaign
  /**
   * Show the community Boost control. Off by default: this card is reused in
   * places (related campaigns, upgrade screens) where boosting makes no sense.
   */
  showBoost?: boolean
  boostSource?: BoostSource
}

type Extras = { miracle_mode?: { active?: boolean; reason?: string | null; expires_at?: string | null } }

const SCOPES: Record<string, string> = { local: 'Local', regional: 'Regional', national: 'National', global: 'Global' }

export function CampaignPhoto({ campaign, eager }: { campaign: Campaign; eager?: boolean }) {
  const src = campaignPhoto(campaign)
  if (!src)
    return (
      <span className={s.noPhoto} aria-hidden>
        {(campaign.title || 'H').charAt(0).toUpperCase()}
      </span>
    )
  // Photos come from creators' own hosts, so next/image can't be used here.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading={eager ? 'eager' : 'lazy'} draggable={false} />
}

/** The whole card opens the campaign; the small actions sit above that link. */
export function CampaignCard({ campaign, showBoost, boostSource = 'discover' }: CampaignCardProps) {
  const viewerId = useAuthUserId()
  const isAuthenticated = useIsAuthenticated()
  const id = String(campaign.id || campaign._id)

  const meters = campaignMeters(campaign)
  const { raised } = campaignMoney(campaign)
  const supporters = campaign.total_donors ?? 0
  const backers =
    supporters > 0 ? `${count(supporters)} ${supporters === 1 ? 'supporter' : 'supporters'}` : raised === 0 ? 'Be the first to help' : ''
  const perShare = campaign.campaign_type === 'sharing' ? rewardNow(campaign.share_config) : 0
  const scope = campaign.geographic_scope && SCOPES[campaign.geographic_scope]
  const by = [campaign.creator_name, campaignPlace(campaign)].filter(Boolean).join(', ')

  const tag =
    campaign.status === 'completed'
      ? 'Completed'
      : perShare > 0
        ? `${campaign.is_boosted ? 'Boosted, earn' : 'Earn'} ${dollars(perShare)}`
        : campaign.is_boosted
          ? 'Boosted'
          : campaign.trending
            ? 'Trending'
            : ''

  return (
    <Tilt className={s.card} max={7}>
      <div className={s.photo}>
        <CampaignPhoto campaign={campaign} />
        <div className={s.tags}>
          <MiracleModeBadge miracleMode={(campaign as Campaign & Extras).miracle_mode} size="sm" />
          {tag && <span className={s.tag}>{tag}</span>}
        </div>
      </div>

      <div className={s.body}>
        <h3 className={s.title}>
          <Link href={`/campaigns/${id}`}>{campaign.title}</Link>
        </h3>
        {by && <p className={s.by}>{by}</p>}

        <div className={s.meters}>
          {meters.map((m) => (
            <div key={m.key} className={s.meter} data-kind={m.key}>
              <p>
                <strong>{m.now}</strong> {m.key === 'money' ? `of ${m.goal}` : `of ${m.goal} ${m.label}`}
              </p>
              <div className={s.track}>
                <i style={{ width: `${m.percent}%` }} />
              </div>
            </div>
          ))}
          {meters.length === 0 && <p className={s.noGoal}>{raised > 0 ? `${dollars(raised)} raised` : 'No money goal set'}</p>}
        </div>

        <div className={s.foot}>
          <span>
            {backers}
            {scope && <span className={s.scope}>{backers ? ` · ${scope}` : scope}</span>}
          </span>
          <UpgradeAnotherCampaignButton
            campaign={{ campaign_id: id, _id: campaign._id, campaign_type: campaign.campaign_type, creator_id: campaign.creator_id }}
            viewerId={viewerId ?? null}
            isAuthenticated={isAuthenticated}
          />
        </div>
        {/* Renders nothing on your own campaign. */}
        {showBoost && (
          <div className={s.boost}>
            <BoostButton campaignId={id} source={boostSource} hideCount />
          </div>
        )}
      </div>
    </Tilt>
  )
}
