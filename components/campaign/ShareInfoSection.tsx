'use client'

import Link from 'next/link'
import { count, dollars } from '@/utils/campaignFigures'
import { budgetLeft, minGift, type ShareConfig } from '@/utils/shareRewards'
import s from './detail.module.css'

/** What sharing pays. The campaign's creator chose the reward and the budget. */
export function ShareInfoSection({ share_config, campaignId, mine }: { share_config?: ShareConfig | null; campaignId: string; mine?: boolean }) {
  const reward = share_config?.amount_per_share ?? 0
  if (!share_config || reward <= 0) return null
  const left = budgetLeft(share_config)
  const covers = Math.floor(left / reward)
  const on = !!share_config.is_paid_sharing_active && covers > 0

  return (
    <div className={`${s.block} ${s.rewards}`}>
      <h3>{mine ? 'Your sharing rewards' : 'Get paid to share'}</h3>
      <dl>
        <div>
          <dt>{mine ? 'You pay for each gift' : 'You earn for each gift'}</dt>
          <dd>{dollars(reward)}</dd>
        </div>
        <div>
          <dt>Reward budget left</dt>
          <dd>{dollars(left)}</dd>
        </div>
        <div>
          <dt>Rewards left</dt>
          <dd>{count(covers)}</dd>
        </div>
      </dl>
      {mine ? (
        <>
          <p>
            You set these amounts. Someone earns {dollars(reward)} when a person gives {dollars(minGift(reward))} or more through their link, and you pay them directly.
          </p>
          <p>
            <Link href={`/campaigns/${campaignId}/analytics`}>{on ? 'Change your rewards' : 'Rewards are off. Turn them on'}</Link>
          </p>
        </>
      ) : on ? (
        <ol>
          <li>Choose “Share to earn” to get your own link.</li>
          <li>Post it anywhere you like.</li>
          <li>
            When someone gives {dollars(minGift(reward))} or more through your link, you earn {dollars(reward)}.
          </li>
          <li>Ask to be paid, and the campaign’s creator pays you directly.</li>
        </ol>
      ) : (
        <p>There are no rewards to earn right now. Sharing still helps people find this campaign.</p>
      )}
    </div>
  )
}
