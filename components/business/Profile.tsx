'use client'

import Link from 'next/link'
import { ArrowLeft, BadgeCheck, ExternalLink, Store } from 'lucide-react'
import { useOwnBusinessProfile, usePublicBusinessProfile } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { cents, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { INDUSTRY, hostOf, missing, socialUrl, webUrl } from './data'
import Shopfront from './Shopfront'
import s from './business.module.css'

/** One business, as everyone sees it. */
export default function Profile({ id }: { id: string }) {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data: b, isLoading, error, refetch } = usePublicBusinessProfile(id)
  const own = useOwnBusinessProfile(signedIn)
  if (isLoading) return <PageLoader label="Loading this business" />
  if (error && !b && !missing(error)) return <Failed what="this business" retry={refetch} />
  if (!b)
    return (
      <StatePage sign={<Store size={64} />} title="This business isn’t here" actions={<Button as="link" href="/business" size="lg">See all businesses</Button>}>
        It may have been taken down, or the address is wrong.
      </StatePage>
    )
  const mine = own.data?.id === b.id
  const site = webUrl(b.website_url)
  const place = [b.location?.city, b.location?.state, b.location?.country].filter(Boolean).join(', ')
  const social = (
    [
      ['Facebook', 'facebook'],
      ['Instagram', 'instagram'],
      ['LinkedIn', 'linkedin'],
      ['X', 'twitter'],
    ] as const
  )
    .map(([name, key]) => [name, socialUrl(key, b.social_links?.[key])] as const)
    .filter(([, url]) => url)
  const facts: [string, number, string][] = [
    ['Given in sponsorships', b.stats?.total_sponsored_cents ?? 0, cents(b.stats?.total_sponsored_cents ?? 0)],
    ['Sponsorships', b.stats?.sponsorships_count ?? 0, whole(b.stats?.sponsorships_count ?? 0)],
    ['Volunteer jobs posted', b.stats?.opportunities_posted ?? 0, whole(b.stats?.opportunities_posted ?? 0)],
    ['Giveaways', b.stats?.giveaways_count ?? 0, whole(b.stats?.giveaways_count ?? 0)],
  ]
  const shown = facts.filter(([, n]) => n > 0)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/business" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> All businesses
        </Link>
        <header className={s.lead}>
          <div>
            <h1>{b.business_name}</h1>
            {b.tagline && <p className={a.lead}>{b.tagline}</p>}
            <p className={a.lead}>
              {[INDUSTRY[b.industry] ?? INDUSTRY.other, place].filter(Boolean).join(', ')}
            </p>
            {b.is_verified && (
              <p className={s.verified} style={{ marginTop: 14 }}>
                <BadgeCheck size={20} aria-hidden /> We’ve checked this business’s papers
              </p>
            )}
            <div className={a.buttons} style={{ marginTop: 28 }}>
              {mine && (
                <Button as="link" href="/business/dashboard" size="xl">
                  Manage your business
                </Button>
              )}
              {site && (
                <Button as="link" href={site} target="_blank" rel="noopener noreferrer" size="xl" variant={mine ? 'secondary' : 'gold'} icon={<ExternalLink size={20} />}>
                  {hostOf(site)}
                </Button>
              )}
            </div>
          </div>
          <Shopfront shops={[{ name: b.business_name, logo: b.logo_url, photo: b.banner_url }]} />
        </header>
        <div className={st.stack}>
          {shown.length > 0 && (
            <dl className={a.facts} style={{ marginTop: 0 }}>
              {shown.map(([label, , value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {(b.description || b.mission_statement) && (
            <div className={s.about}>
              {b.description && (
                <section>
                  <h2>About us</h2>
                  <p className={s.words}>{b.description}</p>
                </section>
              )}
              {b.mission_statement && (
                <section>
                  <h2>Why we give</h2>
                  <p className={s.words}>{b.mission_statement}</p>
                </section>
              )}
            </div>
          )}
          {social.length > 0 && (
            <section>
              <h2>Find them online</h2>
              <ul className={a.rows}>
                {social.map(([name, url]) => (
                  <li key={name}>
                    <a className={a.row} href={url} target="_blank" rel="noopener noreferrer">
                      <span>{name}</span>
                      <ExternalLink size={20} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}
