'use client'

import React, { useState } from 'react'
import { HandHeart, Share2 } from 'lucide-react'
import { useDonorFeed } from '@/api/hooks/useCampaignEngagement'
import { channelName, dollars } from '@/utils/campaignFigures'
import { timeAgo } from '@/utils/timeAgo'
import s from './detail.module.css'

const SHORT = 6

/** Recent gifts and shares. Renders nothing until someone has helped. */
export const DonorFeed: React.FC<{ campaignId: string; limit?: number }> = ({ campaignId, limit = 20 }) => {
  const [all, setAll] = useState(false)
  const { data, isLoading } = useDonorFeed(campaignId, limit)
  const feed = data?.feed || []
  if (isLoading) return <div className={`${s.block} ${s.waiting}`} aria-label="Loading supporters" />
  if (feed.length === 0) return null

  return (
    <div className={s.block}>
      <h3>Who’s helping</h3>
      <ul className={s.people}>
        {(all ? feed : feed.slice(0, SHORT)).map((item, i) => {
          const gift = item.type === 'donation'
          const cents = item.amount_cents ?? 0
          return (
            <li key={`${item.type}-${i}-${item.date}`}>
              <span className={gift ? s.giftIcon : s.shareIcon}>
                {gift ? <HandHeart size={20} aria-hidden /> : <Share2 size={20} aria-hidden />}
              </span>
              <p>
                <strong>{item.actor_name || 'Someone'}</strong>{' '}
                {gift ? (cents > 0 ? `gave ${dollars(cents)}` : 'gave') : `shared this${item.channel ? ` on ${channelName(item.channel)}` : ''}`}
                {item.message && <q>{item.message}</q>}
                <small>{timeAgo(item.date)}</small>
              </p>
            </li>
          )
        })}
      </ul>
      {!all && feed.length > SHORT && (
        <button type="button" className={s.link} onClick={() => setAll(true)}>
          Show {feed.length - SHORT} more
        </button>
      )}
    </div>
  )
}

export default DonorFeed
