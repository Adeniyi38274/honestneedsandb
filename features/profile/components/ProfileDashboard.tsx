'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { AtSign, Gift, HeartHandshake, LayoutGrid, MapPin, Megaphone, ShieldCheck } from 'lucide-react'
import { useProfileDashboard } from '@/api/hooks/useProfile'
import s from '@/components/account/account.module.css'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import MemberCard from './MemberCard'
import { CampaignsSection, GivingSection, OverviewSection, RewardsSection } from './sections'
import VerificationSection from './VerificationSection'

const SECTIONS = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'support', label: 'Giving', icon: HeartHandshake },
  { key: 'campaigns', label: 'Campaigns', icon: Megaphone },
  { key: 'rewards', label: 'Rewards', icon: Gift },
  { key: 'verification', label: 'Trust', icon: ShieldCheck },
] as const

/** Sections that used to live here and now have pages of their own. */
const MOVED: Record<string, string> = { messages: '/messages', settings: '/settings/privacy' }

export default function ProfileDashboard() {
  const router = useRouter()
  const tab = useSearchParams().get('tab') ?? 'overview'
  const updateUser = useAuthStore((st) => st.updateUser)
  const { data, isPending, isError, refetch, isFetching } = useProfileDashboard()
  const moved = MOVED[tab]

  useEffect(() => {
    if (moved) router.replace(moved + window.location.hash)
  }, [moved, router])

  // The menus show the name and photo saved at log in. Keep them current.
  const name = data?.identity.display_name || data?.identity.full_name
  const avatar = data?.identity.avatar_url
  useEffect(() => {
    if (name) updateUser({ displayName: name, avatar: avatar ?? undefined })
  }, [name, avatar, updateUser])

  if (isPending || moved) return <PageLoader label="Loading your profile" />
  if (isError || !data)
    return (
      <StatePage sign="…" title="We couldn’t load your profile" actions={<Button size="lg" isLoading={isFetching} onClick={() => refetch()}>Try again</Button>}>
        Nothing has been lost. It may be a slow connection.
      </StatePage>
    )

  const { identity } = data
  const place = [identity.location?.city, identity.location?.state].filter(Boolean).join(', ') || identity.location?.country
  const active = SECTIONS.some((x) => x.key === tab) ? tab : 'overview'

  return (
    <div className={s.page} data-quiet="">
      <div className={s.wrap}>
        <header className={s.who}>
          <div>
            <h1>{identity.full_name || identity.display_name}</h1>
            <p className={s.meta}>
              {identity.username && (
                <span>
                  <AtSign size={18} aria-hidden /> {identity.username}
                </span>
              )}
              {place && (
                <span>
                  <MapPin size={18} aria-hidden /> {place}
                </span>
              )}
            </p>
            {identity.bio && <p className={s.bio}>{identity.bio}</p>}
            <div className={s.buttons}>
              <Button as="link" href="/profile/setup">
                Edit profile
              </Button>
              <Button as="link" href="/settings/privacy" variant="secondary">
                Settings
              </Button>
            </div>
          </div>
          <MemberCard data={data} />
        </header>

        <nav className={s.tabs} aria-label="Profile sections">
          {SECTIONS.map(({ key, label, icon: Icon }) => (
            <Link key={key} href={key === 'overview' ? '/profile' : `/profile?tab=${key}`} replace scroll={false} aria-current={key === active ? 'page' : undefined}>
              <Icon size={20} aria-hidden /> {label}
            </Link>
          ))}
        </nav>

        <div key={active} className={s.panel}>
          {active === 'overview' && <OverviewSection data={data} />}
          {active === 'support' && <GivingSection data={data} />}
          {active === 'campaigns' && <CampaignsSection data={data} />}
          {active === 'rewards' && <RewardsSection data={data} />}
          {active === 'verification' && <VerificationSection data={data} />}
        </div>
      </div>
    </div>
  )
}
