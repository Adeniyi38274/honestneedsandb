'use client'

import a from '@/components/account/account.module.css'
import { missing } from '@/components/business/data'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { dollars, tierOf, metalOf, useSponsorship, withKey } from './data'
import { NotFound } from './Onboard'
import Plaque from './Plaque'
import s from './sponsor.module.css'

/** Only says the plaque is up when it really is. */
export default function Success({ id, access }: { id: string; access?: string }) {
  const { data, isLoading, error, refetch } = useSponsorship(id, true, access)
  if (isLoading) return <PageLoader label="Finding your sponsorship" />
  if (!data) return missing(error) ? <NotFound /> : <Failed what="your sponsorship" retry={refetch} />
  const live = data.status === 'active'
  const paid = live || data.status === 'pending_onboarding'
  const tier = tierOf(data)
  return (
    <div className={a.page} data-quiet="">
      <div className={`${a.wrap} ${s.done}`}>
        <div className={s.stand} aria-hidden="true">
          <div>
            <Plaque metal={metalOf(tier?.id)} name={data.businessName || data.sponsorName || 'Thank you'} note={data.tierName} />
          </div>
        </div>
        <div>
          <h1 style={{ fontSize: 'clamp(42px, 6.4vw, 84px)' }}>{live ? 'You’re on the wall' : paid ? 'Thank you' : 'Almost there'}</h1>
          <p className={a.lead} style={{ marginInline: 'auto' }}>
            {live ? 'Thank you for standing with your neighbors.' : paid ? 'Your payment went through. Your plaque still needs a few words from you.' : 'We’re waiting for your payment to be confirmed.'}
          </p>
        </div>
        <dl className={s.sum}>
          {data.tierName && (
            <div>
              <dt>Level</dt>
              <dd>{data.tierName}</dd>
            </div>
          )}
          {data.grossAmount != null && (
            <div>
              <dt>{paid ? 'You gave' : 'Amount'}</dt>
              <dd>
                {dollars(data.grossAmount)}
              </dd>
            </div>
          )}
        </dl>
        <div className={a.buttons} style={{ justifyContent: 'center' }}>
          {live ? (
            <Button as="link" href="/sponsor-wall" size="xl" variant="gold">
              See the wall
            </Button>
          ) : (
            <Button as="link" href={withKey(`/sponsorships/onboard/${id}`, access)} size="xl" variant="gold">
              {paid ? 'Finish your plaque' : 'Check your payment'}
            </Button>
          )}
          <Button as="link" href="/campaigns" size="xl" variant="secondary">
            See campaigns
          </Button>
        </div>
      </div>
    </div>
  )
}
