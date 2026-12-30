'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, Plus } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { Button } from '@/components/ui/Button'
import { TIERS, dollars, metalOf, useSponsors, type Tier } from './data'
import Plaque, { SponsorList, Wall } from './Plaque'
import s from './sponsor.module.css'

const QUESTIONS = [
  ['What happens after I pay?', 'You add your logo, website and a few words about why you’re helping. Then your plaque goes up on our sponsor wall.'],
  ['Where does my money go?', 'Honest Need keeps 20% to run the site. The other 80% goes to community programs.'],
  ['How do I pay?', 'By card, on a secure Stripe page. It’s one payment, whatever level you choose. We never see your card number.'],
  ['Can I move up a level later?', 'Yes. Contact us and we’ll help you change. You only pay the difference.'],
  ['Is it tax-deductible?', 'Sponsoring counts as promoting your business, not as a gift to charity. Your tax advisor can tell you more.'],
]

export default function Sponsorships() {
  const { data = [], isError, refetch } = useSponsors()
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            <h1 data-words="">Put your name behind your neighbors</h1>
            <p className={a.lead}>Sponsors help pay for community campaigns, and get a place on our wall for it.</p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              <Button as="link" href="#levels" size="xl" variant="gold">
                Choose a level
              </Button>
              <Button as="link" href="/contact" size="xl" variant="secondary">
                Talk to us
              </Button>
            </div>
          </div>
          <Wall sponsors={data} />
        </header>
        <div className={s.sections}>
          <Levels />
          <section>
            <h2>See the community you’d be helping</h2>
            <video
              className={s.video}
              style={{ marginTop: 28 }}
              src="https://res.cloudinary.com/dctvil2gu/video/upload/v1779616053/modified-video_lotu6r.mp4"
              poster="/landing/park.webp"
              controls
              playsInline
              preload="none"
              aria-label="Honest Need community video"
            />
          </section>
          {isError && !data.length ? (
            <section>
              <h2>Our sponsors</h2>
              <p className={a.lead}>We couldn’t load them just now.</p>
              <div style={{ marginTop: 18 }}>
                <Button size="lg" variant="secondary" onClick={() => refetch()}>
                  Try again
                </Button>
              </div>
            </section>
          ) : (
            <SponsorList sponsors={data} />
          )}
          <section className={s.faq}>
            <h2 style={{ marginBottom: 22 }}>Before you decide</h2>
            {QUESTIONS.map(([q, text], i) => (
              <details key={q} name="sponsor-questions" open={i === 0}>
                <summary>
                  {q}
                  <Plus size={24} aria-hidden />
                </summary>
                <p>{text}</p>
              </details>
            ))}
            <p style={{ paddingTop: 24 }}>
              Something else?{' '}
              <Link className={a.link} href="/contact">
                Ask us
              </Link>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}

/** Tap a level and its plaque turns to face you. */
function Levels() {
  const [open, setOpen] = useState('gold')
  const tier = TIERS.find((t) => t.id === open) ?? TIERS[0]
  const rows = (list: Tier[]) => (
    <div>
      {list.map((t) => (
        <div key={t.id} className={s.level} data-open={t.id === open || undefined}>
          <button type="button" aria-expanded={t.id === open} onClick={() => setOpen(t.id)}>
            <span>{t.name}</span>
            <strong>
              {dollars(t.price)}
            </strong>
            <Plus size={22} aria-hidden />
          </button>
          <div className={s.more}>
            <div>
              <ul className={s.perks}>
                {t.benefits.map((b) => (
                  <li key={b}>
                    <Check size={20} aria-hidden />
                    {b}
                  </li>
                ))}
              </ul>
              <Button as="link" href={`/sponsorships/checkout/${t.id}`} size="lg" aria-label={`Sponsor at ${t.name}, ${dollars(t.price)}`}>
                Sponsor at this level
              </Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
  return (
    <section id="levels" style={{ scrollMarginTop: 'calc(var(--header-h) + 20px)' }}>
      <h2 style={{ marginBottom: 30 }}>Choose your level</h2>
      <div className={s.levels}>
        <div>
          <h3>People and small businesses</h3>
          {rows(TIERS.filter((t) => t.price < 5000))}
          <h3>Longer partnerships</h3>
          {rows(TIERS.filter((t) => t.price >= 5000))}
        </div>
        <div className={s.stand} aria-hidden="true">
          <div key={tier.id}>
            <Plaque metal={metalOf(tier.id)} name={tier.name} note={dollars(tier.price)} />
          </div>
        </div>
      </div>
    </section>
  )
}
