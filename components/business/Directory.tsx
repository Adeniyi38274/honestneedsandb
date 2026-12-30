'use client'

import { useDeferredValue, useState } from 'react'
import Link from 'next/link'
import { BadgeCheck } from 'lucide-react'
import { useBusinessDirectory, useOwnBusinessProfile } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, SelectField, Switch } from '@/components/account/Field'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Pages } from '@/components/studio/Boosts'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { BusinessIndustry } from '@/types/business'
import { INDUSTRY, placeOf, shopHref } from './data'
import Pic from './Pic'
import Shopfront from './Shopfront'
import s from './business.module.css'

/** Local businesses that give back. The street at the top is built from real ones. */
export default function Directory() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const own = useOwnBusinessProfile(signedIn)
  const [text, setText] = useState('')
  const [city, setCity] = useState('')
  const [industry, setIndustry] = useState('')
  const [verified, setVerified] = useState(false)
  const [page, setPage] = useState(1)
  const q = useDeferredValue(text.trim())
  const where = useDeferredValue(city.trim())
  const street = useBusinessDirectory({ page: 1, limit: 12 })
  const { data, isLoading, isError, refetch, isPlaceholderData } = useBusinessDirectory({ page, limit: 12, q: q || undefined, city: where || undefined, industry: (industry || undefined) as BusinessIndustry | undefined, verified: verified || undefined })
  const shops = (street.data?.businesses ?? []).slice(0, 3).map((b) => ({ name: b.business_name, logo: b.logo_url, photo: b.banner_url }))
  const first = <T,>(set: (v: T) => void) => (v: T) => {
    set(v)
    setPage(1)
  }
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            <h1 data-words="">Businesses that give back</h1>
            <p className={a.lead}>Shops and local groups that sponsor campaigns, look for volunteers and give prizes away.</p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              <Button as="link" href={signedIn ? '/business/dashboard' : '/register?redirect=%2Fbusiness%2Fdashboard'} size="xl" variant="gold">
                {own.data ? 'Go to your business' : 'Add your business'}
              </Button>
              <Button as="link" href="/sponsorships" size="xl" variant="secondary">
                Become a sponsor
              </Button>
            </div>
          </div>
          <Shopfront shops={shops.length ? shops : [{ name: 'Your business' }]} />
        </header>
        <form className={s.filters} role="search" onSubmit={(e) => e.preventDefault()}>
          <Field label="Search" type="search" value={text} onChange={(e) => first(setText)(e.target.value)} />
          <Field label="City" value={city} onChange={(e) => first(setCity)(e.target.value)} />
          <SelectField label="Kind of business" value={industry} onChange={first(setIndustry)} options={[['', 'Any'], ...Object.entries(INDUSTRY)]} />
          <Switch label="Verified only" checked={verified} onChange={first(setVerified)} />
        </form>
        {isLoading ? (
          <PageLoader label="Finding businesses" />
        ) : isError && !data ? (
          <Failed what="the businesses" retry={refetch} />
        ) : !data?.businesses.length ? (
          <p className={st.none}>{q || where || industry || verified ? 'Nothing matches that. Try a wider search.' : 'No business has joined yet. Yours could be the first.'}</p>
        ) : (
          <>
            <ul className={s.shops} data-stale={isPlaceholderData || undefined}>
              {data.businesses.map((b) => (
                <li key={b.id}>
                  <Link href={shopHref(b)}>
                    <span className={s.photo}>
                      <Pic src={b.banner_url || b.logo_url}>{b.business_name.charAt(0).toUpperCase()}</Pic>
                    </span>
                    <div>
                      <h2>{b.business_name}</h2>
                      <p>{[INDUSTRY[b.industry] ?? INDUSTRY.other, placeOf(b)].filter(Boolean).join(', ')}</p>
                      {b.tagline && <p>{b.tagline}</p>}
                      {b.is_verified && (
                        <p className={s.verified}>
                          <BadgeCheck size={20} aria-hidden /> Verified
                        </p>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            {data.pagination.totalPages > 1 && <Pages page={page} pages={data.pagination.totalPages} onPage={setPage} />}
          </>
        )}
      </div>
    </div>
  )
}
