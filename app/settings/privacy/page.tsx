'use client'

import { useEffect } from 'react'
import { useProfileDashboard, useUpdateProfile } from '@/api/hooks/useProfile'
import s from '@/components/account/account.module.css'
import { Switch } from '@/components/account/Field'
import SocialLinks from '@/components/account/SocialLinks'
import { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import type { PrivacySettings } from '@/types/profile'

const SHOWN: [keyof PrivacySettings, string, string][] = [
  ['show_stats', 'My totals', 'Campaigns supported, hours and shares'],
  ['show_location', 'Where I live', 'City, state and country'],
]

export default function PrivacyPage() {
  const { data, isPending, isError, refetch, isFetching } = useProfileDashboard()
  const update = useUpdateProfile()
  // Show the new position at once. If saving fails, it slides back.
  const privacy = data && { ...data.privacy, ...(update.isPending ? update.variables?.privacy : undefined) }
  const save = (change: Partial<PrivacySettings>) => update.mutate({ privacy: change })
  const isPublic = privacy?.profile_visibility === 'public'

  // "Add your social links" elsewhere in the app points at #social-links.
  const ready = !!data
  useEffect(() => {
    if (ready && window.location.hash === '#social-links') document.getElementById('social-links')?.scrollIntoView()
  }, [ready])

  return (
    <main className={s.main}>
      <section>
        <h1>Privacy and links</h1>
        <p className={s.lead}>Choose what other people can see about you.</p>
        {isPending ? (
          <PageLoader label="Loading your privacy settings" />
        ) : isError || !privacy ? (
          <div className={s.stack}>
            <p className={s.problem} role="alert">
              We couldn’t load your privacy settings.
            </p>
            <div>
              <Button isLoading={isFetching} onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          </div>
        ) : (
          <div style={{ marginTop: 28 }}>
            <Switch
              label="Public profile"
              hint={isPublic ? 'Anyone can see your name, photo and bio' : 'Only your name and photo are shown'}
              checked={isPublic}
              disabled={update.isPending}
              onChange={(on) => save({ profile_visibility: on ? 'public' : 'private' })}
            />
            {isPublic &&
              SHOWN.map(([key, label, hint]) => <Switch key={key} label={label} hint={hint} checked={!!privacy[key]} disabled={update.isPending} onChange={(on) => save({ [key]: on })} />)}
          </div>
        )}
      </section>
      <section id="social-links" style={{ scrollMarginTop: 'calc(var(--header-h) + 24px)' }}>
        <h2>Your links</h2>
        <p className={s.lead}>Shown on your profile and with your campaigns.</p>
        <SocialLinks />
      </section>
    </main>
  )
}
