'use client'

import Link from 'next/link'
import { useRef, type CSSProperties } from 'react'
import { ArrowRight, BadgeCheck, CalendarClock, ClipboardList, Inbox, Mail, Search, Send, Siren, Trophy, UserRound } from 'lucide-react'
import { useMyVolunteerProgress } from '@/api/hooks/useVolunteerProgram'
import a from '@/components/account/account.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Failed, SignIn } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { plural, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { badge, noProfile, useMyVolunteer } from './data'
import s from './volunteer.module.css'

/** Where volunteering starts, and where a volunteer sees how far they've come. */
export default function Hub() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const progress = useMyVolunteerProgress(signedIn)
  const { id, jobs } = useMyVolunteer()
  if (signedIn && progress.isLoading) return <PageLoader label="Finding your volunteer profile" />
  // Only a missing profile means “not a volunteer yet”; anything else is a failed load.
  if (progress.isError && !progress.data && !noProfile(progress.error)) return <Failed what="your volunteer profile" retry={progress.refetch} />
  const me = progress.data
  const waiting = (jobs.data?.assignments ?? []).filter((j) => j.status === 'requested').length

  const pages = [
    { href: '/volunteers/invites', icon: Inbox, name: 'Your invitations', note: 'Jobs people have asked you to do' },
    { href: '/opportunities/applied', icon: ClipboardList, name: 'Your applications', note: 'Places you’ve offered to help' },
    { href: '/volunteers/hours', icon: CalendarClock, name: 'Your hours', note: 'Add time you’ve given, and see what’s been approved' },
    { href: '/volunteers/references', icon: Mail, name: 'References', note: 'Ask for a letter, or write one' },
    { href: '/volunteers/leaderboard', icon: Trophy, name: 'Who gives most', note: 'By hours or by points' },
    ...(id ? [{ href: `/volunteers/${id}`, icon: UserRound, name: 'Your profile', note: 'What people see before they invite you' }] : []),
  ]
  const running = [
    { href: '/volunteers/directory', icon: Search, name: 'Find volunteers', note: 'Invite someone to help with your campaign' },
    { href: '/volunteers/sent', icon: Send, name: 'Invitations you’ve sent', note: 'Who said yes, and who to thank' },
    { href: '/volunteers/verify', icon: BadgeCheck, name: 'Approve hours', note: 'Confirm the time people gave you' },
  ]
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            {me ? (
              <>
                <h1>{plural(me.total_hours, 'hour')} given</h1>
                <p className={s.tagline}>
                  You’re level {me.current_level}, {me.current_title}.
                </p>
                <div className={s.next}>
                  <div className={a.bar}>
                    <i style={{ '--to': `${me.percent_to_next}%` } as CSSProperties} />
                  </div>
                  <p className={a.soft}>{me.next_title ? `${plural(me.xp_remaining ?? 0, 'more point')} to reach ${me.next_title}` : 'You’ve reached the top level.'}</p>
                </div>
                <div className={a.buttons} style={{ marginTop: 28 }}>
                  <Button as="link" href="/volunteers/hours" size="xl" variant="gold">
                    Add hours
                  </Button>
                </div>
              </>
            ) : (
              <>
                <h1 data-words="">Give someone your time</h1>
                <p className={a.lead}>Drive, cook, teach, fix or listen. Every hour you give is counted, and you can turn it into a reference.</p>
                <div className={a.buttons} style={{ marginTop: 28 }}>
                  <Button as="link" href={signedIn ? '/volunteers/profile' : '/register?redirect=%2Fvolunteers%2Fprofile'} size="xl" variant="gold">
                    Become a volunteer
                  </Button>
                  <Button as="link" href="/opportunities" size="xl" variant="secondary">
                    See what’s needed
                  </Button>
                </div>
              </>
            )}
          </div>
          <Clock to={me?.percent_to_next ?? 66} />
        </header>

        <div className={st.stack}>
          {waiting > 0 && (
            <section className={st.waiting}>
              <h2>{waiting === 1 ? 'Someone has asked for your help' : `${waiting} people have asked for your help`}</h2>
              <Button as="link" href="/volunteers/invites" size="lg" style={{ justifySelf: 'start' }}>
                {waiting === 1 ? 'See the invitation' : 'See the invitations'}
              </Button>
            </section>
          )}
          {me && (
            <section>
              <h2>What you’ve done</h2>
              <dl className={a.facts}>
                <div>
                  <dt>Jobs finished</dt>
                  <dd>{whole(me.total_assignments)}</dd>
                </div>
                <div>
                  <dt>Proofs of kindness</dt>
                  <dd>{whole(me.proof_of_kindness_count)}</dd>
                </div>
                <div>
                  <dt>Your rating</dt>
                  <dd>{me.rating ? `${me.rating.toFixed(1)} of 5` : 'None yet'}</dd>
                </div>
                <div>
                  <dt>Points</dt>
                  <dd>{whole(me.xp)}</dd>
                </div>
              </dl>
              {me.badges.length > 0 && (
                <ul className={a.coins} style={{ marginTop: 56 }}>
                  {me.badges.map((b, i) => {
                    const [name, how, Icon] = badge(b.code)
                    return (
                      <li key={b.code}>
                        <span className={a.coin} style={{ '--i': i } as CSSProperties} aria-hidden="true">
                          {Array.from({ length: 8 }, (_, z) => (
                            <i key={z} style={{ '--z': z } as CSSProperties} />
                          ))}
                          <b>
                            <Icon size={42} />
                          </b>
                          <b />
                        </span>
                        {name}
                        {how && <small>{how}</small>}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )}
          <section>
            <h2 style={{ marginBottom: 28 }}>Ways to help</h2>
            <ul className={s.ways}>
              {[
                { href: '/opportunities', name: 'Sign up for a job', note: 'Local businesses and groups need people for a day, or every week.' },
                { href: '/hope-responders', name: 'Answer an urgent call', note: 'Food, a ride or a place to stay, needed near you today.' },
                { href: '/campaigns', name: 'Offer help on a campaign', note: 'Many people need a pair of hands more than money.' },
              ].map((w, i) => (
                <li key={w.href} style={{ '--i': i } as CSSProperties}>
                  <Link href={w.href}>
                    {i === 1 ? <Siren size={34} aria-hidden /> : <ArrowRight size={34} aria-hidden />}
                    <span>
                      <strong>{w.name}</strong>
                      <span>{w.note}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          {!signedIn ? (
            <section>
              <h2>Already a volunteer?</h2>
              <SignIn>Log in to see your invitations, hours and references.</SignIn>
            </section>
          ) : (
            <div className={s.two}>
              <section>
                <h2>Your volunteering</h2>
                <Rows rows={pages} />
              </section>
              <section>
                <h2>If you need volunteers</h2>
                <Rows rows={running} />
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function Rows({ rows }: { rows: { href: string; icon: typeof Inbox; name: string; note: string }[] }) {
  return (
    <ul className={a.rows}>
      {rows.map(({ href, icon: Icon, name, note }) => (
        <li key={href}>
          <Link href={href} className={a.row}>
            <Icon size={24} aria-hidden />
            <span>
              {name}
              <small>{note}</small>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function Clock({ to }: { to: number }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.85, end: () => 0, calm: 0.2 })
  return (
    <div ref={ref} className={s.clockBox} aria-hidden="true">
      <div className={s.clock}>
        {Array.from({ length: 9 }, (_, z) => (
          <i key={z} style={{ '--z': z + 1 } as CSSProperties} />
        ))}
        <div className={s.dial} style={{ '--to': `${to}%` } as CSSProperties}>
          {Array.from({ length: 12 }, (_, n) => (
            <b key={n} style={{ '--n': n } as CSSProperties} />
          ))}
        </div>
        <span className={s.hand} />
        <span className={s.hand} />
        <span className={s.pin} />
      </div>
    </div>
  )
}
