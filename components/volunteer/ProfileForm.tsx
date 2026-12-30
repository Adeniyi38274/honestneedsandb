'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { useRegisterVolunteer, useUpdateVolunteer } from '@/api/hooks/useVolunteerProgram'
import a from '@/components/account/account.module.css'
import { Field, SelectField, Switch, TextField } from '@/components/account/Field'
import Shell, { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import type { RegisterVolunteerPayload, VolunteerProfile } from '@/types/volunteer'
import { LEVELS, OPEN_TO, PERIODS, TYPES, list, useMyVolunteer } from './data'
import s from './volunteer.module.css'

const web = (url: string) => (url.trim() && !/^https?:\/\//i.test(url.trim()) ? `https://${url.trim()}` : url.trim())

/** Make a volunteer profile, or change the one you have. */
export default function ProfileForm() {
  const { profile, loading, failed, retry } = useMyVolunteer()
  if (loading) return <PageLoader label="Finding your profile" />
  if (failed) return <Failed what="your profile" retry={retry} />
  return <Form key={profile.data?._id ?? 'new'} was={profile.data} />
}

function Form({ was }: { was?: VolunteerProfile }) {
  const router = useRouter()
  const create = useRegisterVolunteer()
  const update = useUpdateVolunteer(was?._id ?? '')
  const [f, setF] = useState({
    type: was?.volunteering_type ?? 'community_support',
    headline: was?.headline ?? '',
    bio: was?.bio ?? '',
    level: was?.experience_level ?? 'beginner',
    years: String(was?.years_experience ?? ''),
    skills: was?.skills?.join(', ') ?? '',
    languages: was?.languages?.join(', ') ?? '',
    city: was?.location?.city ?? '',
    region: was?.location?.region ?? '',
    country: was?.location?.country ?? '',
    hours: String(was?.availability?.hours_per_week ?? ''),
    flexible: was?.availability?.flexible_schedule ?? true,
    remote: was?.work_preferences?.remote ?? true,
    onsite: was?.work_preferences?.onsite ?? true,
    travel: was?.work_preferences?.willing_to_travel ?? false,
    openTo: was?.engagement?.open_to ?? 'volunteer_only',
    rate: was?.engagement?.expected_rate ? String(was.engagement.expected_rate) : '',
    currency: was?.engagement?.rate_currency || 'USD',
    period: was?.engagement?.rate_period ?? 'hour',
    portfolio: was?.links?.portfolio_url ?? '',
    linkedin: was?.links?.linkedin_url ?? '',
    resume: was?.links?.resume_url ?? '',
    reach: was?.contact?.preferred_method ?? 'inApp',
    email: was?.contact?.email ?? '',
    phone: was?.contact?.phone ?? '',
  })
  const [error, setError] = useState('')
  const set = <K extends keyof typeof f>(key: K) => (value: (typeof f)[K]) => setF((x) => ({ ...x, [key]: value }))
  const typed = (key: 'headline' | 'bio' | 'years' | 'skills' | 'languages' | 'city' | 'region' | 'country' | 'hours' | 'rate' | 'currency' | 'portfolio' | 'linkedin' | 'resume' | 'email' | 'phone') => ({
    value: f[key],
    onChange: (e: { target: { value: string } }) => set(key)(e.target.value),
  })
  const paid = f.openTo !== 'volunteer_only'
  const busy = create.isPending || update.isPending

  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (f.reach === 'email' && !/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError('Add the email address people should write to.')
    if (f.reach === 'phone' && f.phone.replace(/\D/g, '').length < 7) return setError('Add the phone number people should call.')
    if (Number(f.hours) > 168) return setError('There are only 168 hours in a week.')
    setError('')
    const payload: RegisterVolunteerPayload = {
      volunteering_type: f.type,
      headline: f.headline.trim(),
      bio: f.bio.trim(),
      skills: list(f.skills, 10),
      languages: list(f.languages, 15),
      experience_level: f.level,
      years_experience: Number(f.years) || 0,
      location: { city: f.city.trim(), region: f.region.trim(), country: f.country.trim() },
      availability: { ...(was?.availability ?? {}), hours_per_week: Number(f.hours) || 0, flexible_schedule: f.flexible },
      engagement: { open_to: f.openTo, expected_rate: paid && f.rate ? Number(f.rate) : null, rate_currency: f.currency.trim().toUpperCase(), rate_period: f.period },
      work_preferences: { remote: f.remote, onsite: f.onsite, willing_to_travel: f.travel },
      links: { portfolio_url: web(f.portfolio), linkedin_url: web(f.linkedin), resume_url: web(f.resume) },
      contact: { email: f.email.trim(), phone: f.phone.trim(), preferred_method: f.reach },
    }
    try {
      await (was ? update.mutateAsync(payload) : create.mutateAsync(payload))
      router.push(was ? `/volunteers/${was._id}` : '/volunteers')
    } catch {
      // The message is already on screen, and nothing they typed is lost.
    }
  }

  return (
    <Shell title={was ? 'Your volunteer profile' : 'Become a volunteer'} lead="People read this before they ask for your help. Only the first question needs an answer." back={['/volunteers', 'Volunteering']}>
      <form className={s.form} noValidate onSubmit={save}>
        <fieldset>
          <legend>How would you like to help?</legend>
          <div className={a.choices}>
            {TYPES.map(([id, name]) => (
              <label key={id} className={a.choice}>
                <input type="radio" name="type" checked={f.type === id} onChange={() => set('type')(id)} />
                <span>
                  {name}
                  <small>{{ community_support: 'Events, outreach and looking after people', fundraising_help: 'Spreading the word and bringing in gifts', direct_assistance: 'Driving, cooking, repairs and errands' }[id]}</small>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>About you</legend>
          <Field label="You in one line" placeholder="Registered nurse, five years in community care" maxLength={120} {...typed('headline')} />
          <TextField label="A little more" rows={4} maxLength={500} hint={f.bio.length > 400 ? `${500 - f.bio.length} characters left` : undefined} {...typed('bio')} />
          <div className={s.pair}>
            <SelectField label="Experience" value={f.level} onChange={(v) => set('level')(v as typeof f.level)} options={LEVELS} />
            <Field label="Years doing it" type="number" inputMode="numeric" min={0} max={70} {...typed('years')} />
          </div>
          <Field label="What you’re good at" placeholder="Teaching, first aid, driving" hint="Up to 10, with commas between them." {...typed('skills')} />
          <Field label="Languages you speak" placeholder="English, Spanish" hint="With commas between them." {...typed('languages')} />
        </fieldset>
        <fieldset>
          <legend>Where and when</legend>
          <Field label="City" autoComplete="address-level2" {...typed('city')} />
          <div className={s.pair}>
            <Field label="State or region" autoComplete="address-level1" {...typed('region')} />
            <Field label="Country" autoComplete="country-name" {...typed('country')} />
          </div>
          <Field label="Hours you could give each week" type="number" inputMode="numeric" min={0} max={168} {...typed('hours')} />
          <div>
            <Switch label="My times are flexible" checked={f.flexible} onChange={set('flexible')} />
            <Switch label="I can help from home" checked={f.remote} onChange={set('remote')} />
            <Switch label="I can help in person" checked={f.onsite} onChange={set('onsite')} />
            <Switch label="I’m willing to travel" checked={f.travel} onChange={set('travel')} />
          </div>
        </fieldset>
        <fieldset>
          <legend>Paid work</legend>
          <SelectField label="I’m open to" value={f.openTo} onChange={(v) => set('openTo')(v as typeof f.openTo)} options={OPEN_TO} />
          {paid && (
            <>
              <Field label="What you’d charge" type="number" inputMode="decimal" min={0} hint="Leave this empty if you’d rather agree it each time." {...typed('rate')} />
              <div className={s.pair}>
                <SelectField label="For" value={f.period} onChange={(v) => set('period')(v as typeof f.period)} options={PERIODS} />
                <Field label="Currency" maxLength={3} {...typed('currency')} />
              </div>
            </>
          )}
        </fieldset>
        <fieldset>
          <legend>Links and contact</legend>
          <Field label="Your website" type="url" inputMode="url" {...typed('portfolio')} />
          <Field label="LinkedIn" type="url" inputMode="url" {...typed('linkedin')} />
          <Field label="Résumé link" type="url" inputMode="url" {...typed('resume')} />
          <SelectField
            label="How should people reach you?"
            value={f.reach}
            onChange={(v) => set('reach')(v as typeof f.reach)}
            options={[
              ['inApp', 'Messages on Honest Need'],
              ['email', 'Email'],
              ['phone', 'Phone'],
            ]}
          />
          {f.reach === 'email' && <Field label="Email" type="email" autoComplete="email" hint="Anyone who opens your profile can see this." {...typed('email')} />}
          {f.reach === 'phone' && <Field label="Phone number" type="tel" autoComplete="tel" hint="Anyone who opens your profile can see this." {...typed('phone')} />}
        </fieldset>
        <div>
          {error && (
            <p className={a.problem} role="alert" style={{ marginBottom: 20 }}>
              {error}
            </p>
          )}
          <div className={a.buttons}>
            <Button type="submit" size="xl" variant={was ? 'primary' : 'gold'} isLoading={busy}>
              {was ? 'Save changes' : 'Create my profile'}
            </Button>
            <Button as="link" href="/volunteers" size="xl" variant="secondary">
              Cancel
            </Button>
          </div>
        </div>
      </form>
    </Shell>
  )
}
