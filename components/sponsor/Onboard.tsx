'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Clock3 } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { missing, socialUrl, webUrl } from '@/components/business/data'
import { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { apiClient, getApiErrorMessage } from '@/lib/api'
import { metalOf, tierOf, useSponsorship, withKey, type Sponsorship } from './data'
import Plaque from './Plaque'
import s from './sponsor.module.css'

const HEARD: [string, string][] = [
  ['', 'Choose one'],
  ['tiktok', 'TikTok'],
  ['instagram', 'Instagram'],
  ['facebook', 'Facebook'],
  ['email', 'An email from us'],
  ['word_of_mouth', 'Someone told me'],
  ['search', 'A web search'],
  ['other', 'Somewhere else'],
]
export const NotFound = () => (
  <StatePage sign={<Clock3 size={64} />} title="We can’t find this sponsorship" actions={<Button as="link" href="/contact" size="lg">Contact us</Button>}>
    Open the link you had when you paid, or log in if you were logged in then. If you’ve paid and can’t get back in, contact us and we’ll sort it out.
  </StatePage>
)

/** After paying: wait for Stripe to confirm, then finish the plaque. */
export default function Onboard({ id, access }: { id: string; access?: string }) {
  const router = useRouter()
  const { data, isLoading, error, refetch, dataUpdatedAt, isFetching } = useSponsorship(id, true, access)
  const [started] = useState(() => Date.now())
  const active = data?.status === 'active'
  useEffect(() => {
    if (active) router.replace(withKey(`/sponsorships/success/${id}`, access))
  }, [active, access, id, router])
  if (isLoading || active) return <PageLoader label="Finding your sponsorship" />
  if (!data) return missing(error) ? <NotFound /> : <Failed what="your sponsorship" retry={refetch} />
  if (data.status === 'pending_payment') {
    const long = dataUpdatedAt - started > 50_000
    return long ? (
      <StatePage
        sign={<Clock3 size={64} />}
        title="Your payment isn’t confirmed yet"
        actions={
          <>
            <Button size="lg" isLoading={isFetching} onClick={() => refetch()}>
              Check again
            </Button>
            <Button as="link" href="/contact" size="lg" variant="secondary">
              Contact us
            </Button>
          </>
        }
      >
        If you finished paying, please don’t pay again. This page is safe to close, and the same link will work later.
      </StatePage>
    ) : (
      <PageLoader show label="Confirming your payment. This can take a minute." />
    )
  }
  if (data.status !== 'pending_onboarding')
    return (
      <StatePage sign={<Clock3 size={64} />} title="This sponsorship isn’t open" actions={<Button as="link" href="/contact" size="lg">Contact us</Button>}>
        It may have been cancelled or refunded. Contact us if that doesn’t sound right.
      </StatePage>
    )
  return <Details id={id} access={access} data={data} />
}

function Details({ id, access, data }: { id: string; access?: string; data: Sponsorship }) {
  const router = useRouter()
  const cache = useQueryClient()
  const form = useRef<HTMLFormElement>(null)
  const [f, setF] = useState({ logo: '', site: '', tagline: '', why: '', heard: '', facebook: '', instagram: '', linkedin: '', twitter: '' })
  const [wrong, setWrong] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const typed = (key: keyof typeof f) => ({ value: f[key], error: wrong[key], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [key]: e.target.value })) })
  const why = f.why.trim().length

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    if (f.logo.trim() && !webUrl(f.logo)) errors.logo = 'Check this web address'
    if (f.site.trim() && !webUrl(f.site)) errors.site = 'Check this web address'
    if (why < 50) errors.why = `Write a little more. ${50 - why} letters to go`
    for (const key of ['facebook', 'instagram', 'linkedin', 'twitter'] as const) if (f[key].trim() && !socialUrl(key, f[key])) errors[key] = 'Check this address'
    setWrong(errors)
    setError('')
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    setBusy(true)
    try {
      await apiClient.patch(`/sponsorships/${encodeURIComponent(id)}/onboard`, {
        key: access,
        logoUrl: webUrl(f.logo),
        websiteUrl: webUrl(f.site),
        tagline: f.tagline.trim(),
        socialLinks: { facebook: socialUrl('facebook', f.facebook), instagram: socialUrl('instagram', f.instagram), linkedin: socialUrl('linkedin', f.linkedin), twitter: socialUrl('twitter', f.twitter) },
        missionStatement: f.why.trim(),
        referralSource: f.heard,
      })
      await cache.invalidateQueries({ queryKey: ['sponsors'], refetchType: 'none' })
      router.push(withKey(`/sponsorships/success/${id}`, access))
    } catch (err) {
      setError(getApiErrorMessage(err, 'That didn’t save. Try again.'))
      setBusy(false)
    }
  }
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header style={{ marginBottom: 44 }}>
          <h1 style={{ fontSize: 'clamp(40px, 6vw, 76px)' }}>Finish your plaque</h1>
          <p className={a.lead}>Your payment went through. Tell us what to put on the wall.</p>
        </header>
        <div className={s.checkout}>
          <form ref={form} noValidate onSubmit={save}>
            <Field label="Link to your logo (optional)" inputMode="url" autoCapitalize="none" placeholder="yourbusiness.com/logo.png" hint="The web address of the picture itself." {...typed('logo')} />
            <Field label="Website (optional)" inputMode="url" autoCapitalize="none" placeholder="yourbusiness.com" {...typed('site')} />
            <Field label="One line about you (optional)" maxLength={160} {...typed('tagline')} />
            <TextField label="Why are you helping?" rows={4} maxLength={500} hint="Two or three sentences." {...typed('why')} />
            <details>
              <summary className={a.link} style={{ cursor: 'pointer', minHeight: 44 }}>
                Add social pages
              </summary>
              <div style={{ display: 'grid', gap: 20, marginTop: 16 }}>
                <Field label="Facebook" autoCapitalize="none" placeholder="facebook.com/yourpage" {...typed('facebook')} />
                <Field label="Instagram" autoCapitalize="none" placeholder="@yourname" {...typed('instagram')} />
                <Field label="LinkedIn" autoCapitalize="none" placeholder="linkedin.com/company/yourname" {...typed('linkedin')} />
                <Field label="X" autoCapitalize="none" placeholder="@yourname" {...typed('twitter')} />
              </div>
            </details>
            <SelectField label="How did you hear about us? (optional)" value={f.heard} onChange={(heard) => setF((x) => ({ ...x, heard }))} options={HEARD} />
            {error && (
              <p className={a.problem} role="alert">
                {error}
              </p>
            )}
            <Button type="submit" size="xl" variant="gold" isLoading={busy} style={{ justifySelf: 'start' }}>
              Put it on the wall
            </Button>
          </form>
          <aside className={s.side} aria-hidden="true">
            <div className={s.stand}>
              <div>
                <Plaque metal={metalOf(tierOf(data)?.id)} name={data.businessName || data.sponsorName || 'Your name'} note={f.tagline} logo={webUrl(f.logo)} />
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
