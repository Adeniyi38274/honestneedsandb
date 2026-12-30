'use client'

import { useCampaignVirality } from '@/api/hooks/useCampaignEngagement'
import { count } from '@/utils/campaignFigures'
import s from './detail.module.css'

/** For the organizer: how far sharing is carrying the campaign. */
export function ViralityCard({ campaignId }: { campaignId: string }) {
  const { data, isLoading } = useCampaignVirality(campaignId)
  if (isLoading) return <div className={s.waiting} aria-label="Loading sharing figures" />
  if (!data) return null

  const each = data.viral_coefficient || 0
  const stats: [string, string][] = [
    ['Shares', count(data.total_shares)],
    ['People sharing', count(data.unique_sharers)],
    ['Visits from shares', count(data.referral_clicks)],
    ['Gifts from shares', count(data.referral_conversions)],
  ]
  return (
    <div className={s.spreadStats}>
      <h3>How far it’s spreading</h3>
      <dl>
        {stats.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p>
        {each >= 1
          ? 'Each person who shares brings in at least one more, so it’s growing by itself.'
          : 'Growth picks up once each person who shares brings in at least one more. Asking supporters directly helps most.'}
      </p>
    </div>
  )
}

export default ViralityCard
