'use client'

import { Campaign } from '@/api/services/campaignService'
import { CampaignCard } from './CampaignCard'
import s from './browse.module.css'

interface CampaignGridProps {
  campaigns: Campaign[]
  isLoading?: boolean
  /** Dim the current cards while the next set loads. */
  isUpdating?: boolean
}

export function CampaignGrid({ campaigns, isLoading, isUpdating }: CampaignGridProps) {
  if (isLoading)
    return (
      <div className={s.grid} aria-busy="true" aria-label="Loading campaigns">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className={`${s.card} ${s.ghost}`}>
            <div className={s.photo} />
            <div className={s.body}>
              <i />
              <i />
              <i />
            </div>
          </div>
        ))}
      </div>
    )

  return (
    <ul className={s.grid} data-updating={isUpdating || undefined}>
      {campaigns.map((c) => (
        <li key={c.id || c._id}>
          <CampaignCard campaign={c} />
        </li>
      ))}
    </ul>
  )
}
