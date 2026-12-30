'use client'

import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Camera, Check, Loader2, Plus, X } from 'lucide-react'
import { toast } from 'react-toastify'
import { z } from 'zod'
import { useProfileDashboard, useUpdateProfile, useUploadAvatar, useUsernameAvailability } from '@/api/hooks/useProfile'
import s from '@/components/account/account.module.css'
import { Field, TextField } from '@/components/account/Field'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { CAUSES } from '@/lib/causes'
import { photoProblem } from '@/lib/images'
import type { ProfileDashboard, ProfileUpdatePayload } from '@/types/profile'
import MemberCard from './MemberCard'

const USERNAME = /^[a-z0-9_.]{3,30}$/i
const short = z.string().trim().max(100, 'Use 100 characters or fewer')
const schema = z.object({
  display_name: z.string().trim().min(2, 'Enter at least 2 characters').max(100, 'Use 100 characters or fewer'),
  first_name: z.string().trim().min(1, 'Enter your first name').max(60, 'Use 60 characters or fewer'),
  last_name: z.string().trim().min(1, 'Enter your last name').max(60, 'Use 60 characters or fewer'),
  username: z.string().trim().regex(USERNAME, 'Use 3 to 30 letters, numbers, dots or underscores'),
  bio: z.string().trim().max(2000, 'Use 2,000 characters or fewer'),
  city: short,
  state: short,
  country: short,
  personal_story: z.string().trim().max(5000, 'Use 5,000 characters or fewer'),
  why_joined: z.string().trim().max(2000, 'Use 2,000 characters or fewer'),
})
type Form = z.infer<typeof schema>

type Key = 'about' | 'photo' | 'causes' | 'location' | 'story'
const STEPS: { key: Key; short: string; title: string; lead: string; fields: (keyof Form)[] }[] = [
  { key: 'about', short: 'About you', title: 'Tell people who you are', lead: 'This is what others see when you ask for help or offer it.', fields: ['first_name', 'last_name', 'display_name', 'username', 'bio'] },
  { key: 'photo', short: 'Photo', title: 'Add a photo', lead: 'A clear picture of your face helps people trust they’re dealing with a real person.', fields: [] },
  { key: 'causes', short: 'Causes', title: 'What do you care about?', lead: 'We’ll show you more campaigns like these.', fields: [] },
  { key: 'location', short: 'Location', title: 'Where do you live?', lead: 'So neighbors can find each other. Leave out your street address.', fields: ['city', 'state', 'country'] },
  { key: 'story', short: 'Story', title: 'Share your story', lead: 'Shown with your campaigns.', fields: ['personal_story', 'why_joined'] },
]

/** First-time setup, and the "Edit profile" page. */
export default function ProfileSetupWizard() {
  const { data, isPending, isError, refetch, isFetching } = useProfileDashboard()
  if (isPending) return <PageLoader label="Loading your profile" />
  if (isError || !data)
    return (
      <StatePage sign="…" title="We couldn’t load your profile" actions={<Button size="lg" isLoading={isFetching} onClick={() => refetch()}>Try again</Button>}>
        Nothing has been changed. It may be a slow connection.
      </StatePage>
    )
  // Filled in once from here, so saving a step can't wipe what's typed in the next.
  return <Wizard data={data} />
}

function Wizard({ data }: { data: ProfileDashboard }) {
  const router = useRouter()
  const { identity, creator_profile: story } = data
  const save = useUpdateProfile()
  const upload = useUploadAvatar(identity.id)
  const steps = identity.role === 'user' ? STEPS.slice(0, 4) : STEPS

  const asked = useSearchParams().get('step')
  const [at, setAt] = useState(() => Math.max(0, steps.findIndex((x) => x.key === asked)))
  const step = steps[at]
  const last = at === steps.length - 1
  const title = useRef<HTMLHeadingElement>(null)

  const [interests, setInterests] = useState(identity.interests ?? [])
  const [areas, setAreas] = useState(story?.areas_of_need ?? [])
  const [area, setArea] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState('')

  const { register, control, trigger, getValues, setFocus, formState } = useForm<Form>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: {
      display_name: identity.display_name ?? '',
      first_name: identity.first_name ?? '',
      last_name: identity.last_name ?? '',
      username: identity.username ?? '',
      bio: identity.bio ?? '',
      city: identity.location?.city ?? '',
      state: identity.location?.state ?? '',
      country: identity.location?.country ?? '',
      personal_story: story?.personal_story ?? '',
      why_joined: story?.why_joined ?? '',
    },
  })
  const { errors } = formState
  const live = useWatch({ control })

  // Wait for a pause in typing before asking whether a username is free.
  const [wanted, setWanted] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setWanted((live.username ?? '').trim().toLowerCase()), 400)
    return () => clearTimeout(t)
  }, [live.username])
  const mine = wanted === (identity.username ?? '').toLowerCase()
  const name = useUsernameAvailability(wanted, USERNAME.test(wanted) && !mine)
  const taken = !mine && name.data?.username.toLowerCase() === wanted && !name.data.available
  const free = !mine && USERNAME.test(wanted) && !!name.data?.available && !name.isFetching

  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])

  const pickPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // so the same photo can be tried again
    if (!file) return
    const problem = photoProblem(file)
    setPhotoError(problem ?? '')
    if (problem) return
    setPreview(URL.createObjectURL(file))
    try {
      await upload.mutateAsync(file)
    } catch {
      setPreview(null)
      setPhotoError('That photo didn’t upload. Try again.')
    }
  }

  const addArea = () => {
    const next = area.trim()
    if (next && areas.length < 20 && !areas.some((a) => a.toLowerCase() === next.toLowerCase())) setAreas([...areas, next])
    setArea('')
  }

  const payload = (): ProfileUpdatePayload | null => {
    const v = getValues()
    switch (step.key) {
      case 'about':
        return { display_name: v.display_name.trim(), first_name: v.first_name.trim(), last_name: v.last_name.trim(), username: v.username.trim(), bio: v.bio.trim() }
      case 'causes':
        return { interests }
      case 'location':
        return { location: { city: v.city.trim(), state: v.state.trim(), country: v.country.trim() } }
      case 'story':
        return { creator_profile: { personal_story: v.personal_story.trim(), why_joined: v.why_joined.trim(), areas_of_need: areas } }
      default:
        return null // the photo is saved as soon as it's picked
    }
  }

  const go = (to: number) => {
    setAt(to)
    window.scrollTo({ top: 0 })
    requestAnimationFrame(() => title.current?.focus({ preventScroll: true }))
  }

  const next = async () => {
    if (!(await trigger(step.fields, { shouldFocus: true }))) return
    if (step.key === 'about' && taken) return setFocus('username') // the box already says it's taken
    const body = payload()
    if (body) {
      try {
        await save.mutateAsync(body)
      } catch {
        return // the app shows why; stay here so nothing typed is lost
      }
    }
    if (!last) return go(at + 1)
    toast.success('Your profile is saved')
    router.push('/profile')
  }

  // The card beside the form shows the profile as it's being written.
  const card: ProfileDashboard = {
    ...data,
    identity: { ...identity, full_name: `${live.first_name ?? ''} ${live.last_name ?? ''}`.trim(), avatar_url: preview ?? identity.avatar_url },
  }

  return (
    <div className={s.page} data-quiet="">
      <div className={`${s.wrap} ${s.guide}`}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void next()
          }}
        >
          <ol className={s.progress}>
            {steps.map((x, i) => (
              <li key={x.key} data-done={i < at || undefined} aria-current={i === at ? 'step' : undefined}>
                {x.short}
              </li>
            ))}
          </ol>

          <div key={step.key} className={s.step}>
            <h1 ref={title} tabIndex={-1}>
              {step.title}
            </h1>
            <p className={s.lead}>{step.lead}</p>

            {step.key === 'about' && (
              <>
                <div className={s.pair}>
                  <Field label="First name" autoComplete="given-name" error={errors.first_name?.message} {...register('first_name')} />
                  <Field label="Last name" autoComplete="family-name" error={errors.last_name?.message} {...register('last_name')} />
                </div>
                <Field label="Name people see" autoComplete="nickname" hint="On your posts, comments and campaigns" error={errors.display_name?.message} {...register('display_name')} />
                <Field
                  label="Username"
                  lead="@"
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  error={errors.username?.message ?? (taken ? 'That username is taken' : undefined)}
                  hint={free ? 'That one’s free' : 'Letters, numbers, dots and underscores'}
                  trail={name.isFetching ? <Loader2 size={20} className={s.spin} aria-label="Checking" /> : free ? <Check size={20} color="#0b5e3f" strokeWidth={3} aria-hidden /> : undefined}
                  {...register('username')}
                />
                <TextField label="Short bio" rows={4} hint={`${(live.bio ?? '').length.toLocaleString('en-US')} of 2,000 characters`} error={errors.bio?.message} {...register('bio')} />
              </>
            )}

            {step.key === 'photo' && (
              <>
                <label className={s.drop}>
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" onChange={pickPhoto} disabled={upload.isPending} />
                  {upload.isPending ? <Loader2 size={34} className={s.spin} aria-hidden /> : <Camera size={34} aria-hidden />}
                  {upload.isPending ? 'Uploading' : identity.avatar_url || preview ? 'Choose a different photo' : 'Choose a photo'}
                  <small>JPG, PNG, WebP or HEIC, up to 10 MB</small>
                </label>
                {photoError && (
                  <p className={s.problem} role="alert">
                    {photoError}
                  </p>
                )}
              </>
            )}

            {step.key === 'causes' && (
              <div className={s.chips}>
                {CAUSES.map(({ code, label }) => {
                  const on = interests.includes(code)
                  return (
                    <button key={code} type="button" aria-pressed={on} onClick={() => setInterests(on ? interests.filter((x) => x !== code) : [...interests, code])}>
                      {label} {on && <Check size={18} strokeWidth={3} aria-hidden />}
                    </button>
                  )
                })}
              </div>
            )}

            {step.key === 'location' && (
              <>
                <Field label="City" autoComplete="address-level2" error={errors.city?.message} {...register('city')} />
                <div className={s.pair}>
                  <Field label="State or region" autoComplete="address-level1" error={errors.state?.message} {...register('state')} />
                  <Field label="Country" autoComplete="country-name" error={errors.country?.message} {...register('country')} />
                </div>
              </>
            )}

            {step.key === 'story' && (
              <>
                <TextField label="Your story" rows={6} error={errors.personal_story?.message} {...register('personal_story')} />
                <TextField label="Why you joined" rows={3} error={errors.why_joined?.message} {...register('why_joined')} />
                <div className={s.inline}>
                  <Field
                    label="What you need help with"
                    placeholder="Such as housing"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key !== 'Enter') return
                      e.preventDefault()
                      addArea()
                    }}
                  />
                  <Button type="button" variant="secondary" size="xl" icon={Plus} onClick={addArea}>
                    Add
                  </Button>
                </div>
                {areas.length > 0 && (
                  <div className={s.tags}>
                    {areas.map((a) => (
                      <button key={a} type="button" aria-label={`Remove ${a}`} onClick={() => setAreas(areas.filter((x) => x !== a))}>
                        {a} <X size={18} aria-hidden />
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div className={s.actions}>
            {at > 0 ? (
              <Button type="button" variant="secondary" size="xl" onClick={() => go(at - 1)}>
                Back
              </Button>
            ) : (
              <Button as="link" href="/profile" variant="secondary" size="xl">
                Cancel
              </Button>
            )}
            <Button type="submit" size="xl" isLoading={save.isPending} disabled={upload.isPending}>
              {last ? 'Save and finish' : 'Save and continue'}
            </Button>
          </div>
        </form>

        <aside className={s.side}>
          <MemberCard data={card} />
        </aside>
      </div>
    </div>
  )
}
