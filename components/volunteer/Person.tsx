'use client'

import Link from 'next/link'
import { useRef, useState, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ExternalLink, UserRound } from 'lucide-react'
import { useVolunteerDetail } from '@/api/hooks/useVolunteerProgram'
import a from '@/components/account/account.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { plural, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { LEVELS, OPEN_TO, TYPES, badge, dateOnly, labelOf, noProfile, rate } from './data'
import { Portrait, Rating } from './Directory'
import Invite from './Invite'
import s from './volunteer.module.css'

/** Links people typed themselves: only ever open web addresses. */
const safe = (url?: string) => (url && /^https?:\/\//i.test(url) ? url : undefined)

export default function Person({ id }: { id: string }) {
  const router = useRouter()
  const { user, isAuthenticated: signedIn } = useAuthStore()
  const { data: v, isLoading, error, refetch } = useVolunteerDetail(id)
  const [asking, setAsking] = useState(false)
  const swing = useRef<HTMLDivElement>(null)
  useScrollProgress(swing, (p) => swing.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.75, end: () => 0, calm: 0.5 })

  if (isLoading) return <PageLoader label="Loading this profile" />
  if (error && !v && !noProfile(error)) return <Failed what="this profile" retry={refetch} />
  if (!v)
    return (
      <StatePage sign={<UserRound size={64} />} title="No volunteer here" actions={<Button as="link" href="/volunteers/directory" size="lg">See all volunteers</Button>}>
        They may have closed their profile, or the link is wrong.
      </StatePage>
    )

  const name = v.user?.display_name || 'A volunteer'
  const mine = !!user && String(v.user_id) === user.id
  const place = [v.location?.city, v.location?.region, v.location?.country].filter(Boolean).join(', ')
  const works = [v.work_preferences?.remote && 'from home', v.work_preferences?.onsite && 'in person', v.work_preferences?.willing_to_travel && 'willing to travel'].filter(Boolean).join(', ')
  const about: [string, string][] = [
    ['Kind of help', labelOf(TYPES, v.volunteering_type)],
    ['Experience', [labelOf(LEVELS, v.experience_level), v.years_experience ? plural(v.years_experience, 'year') : ''].filter(Boolean).join(', ')],
    ['Open to', labelOf(OPEN_TO, v.engagement?.open_to ?? 'volunteer_only')],
    ['Rate', rate(v.engagement)],
    ['Time each week', v.availability?.hours_per_week ? `${plural(v.availability.hours_per_week, 'hour')}${v.availability.flexible_schedule ? ', flexible' : ''}` : ''],
    ['Works', works],
    ['Speaks', v.languages?.join(', ') ?? ''],
  ]
  const links = [
    ['Website', safe(v.links?.portfolio_url)],
    ['LinkedIn', safe(v.links?.linkedin_url)],
    ['Résumé', safe(v.links?.resume_url)],
    [v.contact?.email, v.contact?.preferred_method === 'email' && v.contact.email ? `mailto:${v.contact.email}` : undefined],
    [v.contact?.phone, v.contact?.preferred_method === 'phone' && v.contact.phone ? `tel:${v.contact.phone.replace(/[^\d+]/g, '')}` : undefined],
  ].filter((x): x is [string, string] => !!x[1])

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href="/volunteers/directory" className={st.back}>
          <ArrowLeft size={20} aria-hidden /> All volunteers
        </Link>
        <header className={s.lead}>
          <div>
            <h1>{name}</h1>
            <p className={a.lead}>{[v.headline || labelOf(TYPES, v.volunteering_type), place].filter(Boolean).join('. ')}</p>
            <p style={{ marginTop: 14 }}>
              <Rating rating={v.rating} reviews={v.review_count} />
            </p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              {mine ? (
                <Button as="link" href="/volunteers/profile" size="xl">
                  Edit your profile
                </Button>
              ) : (
                <Button size="xl" variant="gold" onClick={() => (signedIn ? setAsking(true) : router.push(`/login?redirect=${encodeURIComponent(`/volunteers/${id}`)}`))}>
                  Invite to a campaign
                </Button>
              )}
            </div>
          </div>
          <div ref={swing} className={s.hang} aria-hidden="true">
            <div className={s.badge}>
              <div>
                <Portrait name={name} photo={v.user?.profile_picture} />
                <strong>{name}</strong>
                <small>Volunteer</small>
              </div>
            </div>
          </div>
        </header>
        <div className={st.stack}>
          <dl className={a.facts} style={{ marginTop: 0 }}>
            <div>
              <dt>Hours given</dt>
              <dd>{whole(v.total_hours ?? 0)}</dd>
            </div>
            <div>
              <dt>Jobs finished</dt>
              <dd>{whole(v.total_assignments ?? 0)}</dd>
            </div>
            <div>
              <dt>Proofs of kindness</dt>
              <dd>{whole(v.proof_of_kindness_count ?? 0)}</dd>
            </div>
          </dl>
          <div className={s.two}>
            <section>
              {v.bio && (
                <>
                  <h2>About</h2>
                  <p className={s.words}>{v.bio}</p>
                </>
              )}
              {v.skills?.length > 0 && (
                <>
                  <h2 style={{ marginTop: v.bio ? 48 : 0 }}>Good at</h2>
                  <ul className={s.skills}>
                    {v.skills.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </>
              )}
              {!v.bio && !v.skills?.length && <p className={a.soft}>{name} hasn’t written about themselves yet.</p>}
            </section>
            <section>
              <h2>How they help</h2>
              <ul className={a.rows} style={{ marginTop: 0 }}>
                {about
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <li key={label} className={a.row}>
                      <span>
                        <small>{label}</small>
                        {value}
                      </span>
                    </li>
                  ))}
                {links.map(([label, href]) => (
                  <li key={href}>
                    <a className={a.row} href={href} {...(href.startsWith('http') && { target: '_blank', rel: 'noopener noreferrer nofollow' })}>
                      <span>{label}</span>
                      <ExternalLink size={20} aria-hidden />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          {!!v.certifications?.length && (
            <section>
              <h2>Certificates</h2>
              <ul className={a.rows}>
                {v.certifications.map((c, i) => (
                  <li key={i} className={a.row}>
                    <span>
                      {c.name}
                      <small>{[c.issuer, c.issue_date && dateOnly(c.issue_date)].filter(Boolean).join(', ')}</small>
                    </span>
                    {safe(c.credential_url) && (
                      <a className={a.link} href={safe(c.credential_url)} target="_blank" rel="noopener noreferrer nofollow">
                        See it
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {!!v.badges?.length && (
            <section>
              <h2>Badges</h2>
              <ul className={a.coins}>
                {v.badges.map((code, i) => {
                  const [title, how, Icon] = badge(code)
                  return (
                    <li key={code}>
                      <span className={a.coin} style={{ '--i': i } as CSSProperties} aria-hidden="true">
                        {Array.from({ length: 8 }, (_, z) => (
                          <i key={z} style={{ '--z': z } as CSSProperties} />
                        ))}
                        <b>
                          <Icon size={42} />
                        </b>
                        <b />
                      </span>
                      {title}
                      {how && <small>{how}</small>}
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
      {asking && <Invite volunteer={{ id: v._id, name, skills: v.skills }} onClose={() => setAsking(false)} />}
    </div>
  )
}
