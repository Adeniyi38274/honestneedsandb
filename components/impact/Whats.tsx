'use client'

import Link from 'next/link'
import a from '@/components/account/account.module.css'
import { PageLoader } from '@/components/StatePage'
import { resolveIcon } from '@/features/discovery/spotlightIcons'
import { useFeatureSpotlights, type Spotlight } from '@/hooks/useFeatureSpotlights'
import s from './impact.module.css'

type Item = Pick<Spotlight, 'key' | 'title' | 'body' | 'subtitle' | 'href' | 'cta_label' | 'icon' | 'is_new'>
const item = (href: string, title: string, subtitle: string, cta_label: string, icon: string): Item => ({ key: href, href, title, subtitle, cta_label, icon, body: null, is_new: false })

/** Shown until an admin has written a list of their own. */
const BASICS = [
  item('/campaigns/new', 'Ask for help', 'Tell your story and share it. Starting a campaign is free.', 'Start a campaign', 'Rocket'),
  item('/campaigns', 'Give to a neighbor', 'Your gift goes straight to the person who asked, with no fee.', 'Browse needs', 'HandHeart'),
  item('/shares', 'Earn by sharing', 'Some campaigns pay a reward when someone gives through your link.', 'See your shares', 'TrendingUp'),
  item('/volunteers', 'Give your time', 'Offer a skill, record your hours and collect references.', 'Start volunteering', 'HeartHandshake'),
  item('/hope-responders', 'Answer an urgent call', 'Hear when someone near you needs a meal, a ride or a safe place.', 'See calls for help', 'Siren'),
  item('/community', 'Talk to the community', 'Thank someone, share news or ask a question.', 'Read the posts', 'MessageSquare'),
  item('/business', 'Find local businesses', 'See who is helping near you, or list your own business.', 'Open the directory', 'BadgeCheck'),
  item('/sponsorships', 'Sponsor campaigns', 'Put your name behind people who need a hand.', 'See the levels', 'Gift'),
]

/** Everything the app can do, newest first. Admins can replace the list. */
export default function Whats() {
  const { items, loading } = useFeatureSpotlights('directory')
  if (loading && !items.length) return <PageLoader label="Loading the list" />
  const rows: Item[] = !items.length ? BASICS : [...items].sort((x, y) => Number(y.is_new) - Number(x.is_new))
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <h1 data-words="">What you can do here</h1>
        <p className={a.lead} style={{ margin: '18px 0 48px' }}>
          {items.length ? 'Everything on Honest Need, with the newest first.' : 'The main things people use Honest Need for.'}
        </p>
        <ul className={s.tiles}>
          {rows.map((x) => {
            const Icon = resolveIcon(x.icon)
            return (
              <li key={x.key}>
                <article className={s.tile} data-new={x.is_new || undefined}>
                  {x.is_new && <span className={s.fresh}>New</span>}
                  <Icon aria-hidden />
                  <h2>
                    <Link href={x.href}>{x.title}</Link>
                  </h2>
                  <p>{x.body || x.subtitle}</p>
                  <b aria-hidden="true">{x.cta_label}</b>
                </article>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
