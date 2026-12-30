'use client'

import { useDeferredValue, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Star } from 'lucide-react'
import { useVolunteerDirectory } from '@/api/hooks/useVolunteerProgram'
import { Field, SelectField } from '@/components/account/Field'
import Shell, { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Pages } from '@/components/studio/Boosts'
import { plural } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import type { DirectoryFilters } from '@/types/volunteer'
import { normalizeImageUrl } from '@/utils/imageUtils'
import { LEVELS, TYPES, labelOf, rate } from './data'
import Invite from './Invite'
import s from './volunteer.module.css'

const PER_PAGE = 24

export function Portrait({ name, photo }: { name: string; photo?: string | null }) {
  return (
    <span className={s.portrait}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photo ? <img src={normalizeImageUrl(photo) || photo} alt="" loading="lazy" /> : name.charAt(0).toUpperCase()}
    </span>
  )
}

export const Rating = ({ rating, reviews }: { rating?: number; reviews?: number }) =>
  rating ? (
    <span className={s.stars}>
      <Star size={19} aria-hidden /> {rating.toFixed(1)} of 5{!!reviews && `, ${plural(reviews, 'review')}`}
    </span>
  ) : null

/** People who’ve said they’ll help, for anyone running a campaign. */
export default function Directory() {
  const router = useRouter()
  const { user, isAuthenticated: signedIn } = useAuthStore()
  const [text, setText] = useState('')
  const [city, setCity] = useState('')
  const [picks, setPicks] = useState({ type: '', level: '', sort: 'rating', open: '' })
  const [page, setPage] = useState(1)
  const [asking, setAsking] = useState<{ id: string; name: string; skills?: string[] } | null>(null)
  const search = useDeferredValue(text.trim())
  const near = useDeferredValue(city.trim())
  const { data, isLoading, isError, refetch, isPlaceholderData } = useVolunteerDirectory({
    search: search || undefined,
    city: near || undefined,
    type: (picks.type || undefined) as DirectoryFilters['type'],
    experience_level: (picks.level || undefined) as DirectoryFilters['experience_level'],
    open_to: (picks.open || undefined) as DirectoryFilters['open_to'],
    sortBy: picks.sort as DirectoryFilters['sortBy'],
    skip: (page - 1) * PER_PAGE,
    limit: PER_PAGE,
  })
  const pick = (key: keyof typeof picks) => (value: string) => {
    setPicks((x) => ({ ...x, [key]: value }))
    setPage(1)
  }
  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PER_PAGE))
  const narrowed = !!(search || near || picks.type || picks.level || picks.open)

  return (
    <Shell title="Find volunteers" lead="Look through people who’ve offered their time, then invite them to help with your campaign." back={['/volunteers', 'Volunteering']}>
      <form className={s.filters} role="search" onSubmit={(e) => e.preventDefault()}>
        <div data-wide="">
          <Field
            label="Name or skill"
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <Field
          label="City"
          value={city}
          onChange={(e) => {
            setCity(e.target.value)
            setPage(1)
          }}
        />
        <SelectField label="Kind of help" value={picks.type} onChange={pick('type')} options={[['', 'Any'], ...TYPES]} />
        <SelectField label="Experience" value={picks.level} onChange={pick('level')} options={[['', 'Any'], ...LEVELS]} />
        <SelectField
          label="Sort by"
          value={picks.sort}
          onChange={pick('sort')}
          options={[
            ['rating', 'Best rated'],
            ['hours', 'Most hours'],
            ['recent', 'Newest'],
          ]}
        />
      </form>
      {isLoading ? (
        <PageLoader label="Finding volunteers" />
      ) : isError && !data ? (
        <Failed what="the volunteers" retry={refetch} />
      ) : !data?.volunteers.length ? (
        <p className={st.none}>{narrowed ? 'Nobody matches that. Try a wider search.' : 'Nobody has made a volunteer profile yet.'}</p>
      ) : (
        <>
          <ul className={s.people} data-stale={isPlaceholderData || undefined}>
            {data.volunteers.map((v) => {
              const mine = !!user && v.user_id === user.id
              const place = [v.location?.city, v.location?.region].filter(Boolean).join(', ')
              return (
                <li key={v.id}>
                  <article className={s.person}>
                    <Link href={`/volunteers/${v.id}`} tabIndex={-1} aria-hidden="true">
                      <Portrait name={v.display_name} photo={v.avatar_url} />
                    </Link>
                    <div>
                      <h2>
                        <Link href={`/volunteers/${v.id}`}>{v.display_name}</Link>
                      </h2>
                      <p>
                        {v.headline || labelOf(TYPES, v.volunteering_type)}
                        {place && <br />}
                        {place}
                      </p>
                      <Rating rating={v.rating} reviews={v.review_count} />
                      {v.total_hours > 0 && <p>{plural(v.total_hours, 'hour')} given</p>}
                      {rate(v.engagement) && <p>{rate(v.engagement)}</p>}
                      <div className={s.foot}>
                        {mine ? (
                          <Button as="link" href="/volunteers/profile" variant="secondary">
                            Edit your profile
                          </Button>
                        ) : (
                          <Button onClick={() => (signedIn ? setAsking({ id: v.id, name: v.display_name, skills: v.skills }) : router.push('/login?redirect=%2Fvolunteers%2Fdirectory'))} aria-label={`Invite ${v.display_name}`}>
                            Invite
                          </Button>
                        )}
                      </div>
                    </div>
                  </article>
                </li>
              )
            })}
          </ul>
          {pages > 1 && <Pages page={page} pages={pages} onPage={setPage} />}
        </>
      )}
      {asking && <Invite volunteer={asking} onClose={() => setAsking(null)} />}
    </Shell>
  )
}
