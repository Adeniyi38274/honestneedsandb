'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ImagePlus } from 'lucide-react'
import { toast } from 'react-toastify'
import { useCreateBusinessProfile, useUpdateBusinessProfile, useUploadBusinessAsset } from '@/api/hooks/useBusiness'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import type { BusinessIndustry, OwnBusinessProfile } from '@/types/business'
import { INDUSTRY, socialUrl, webUrl } from './data'
import Pic from './Pic'
import Shopfront from './Shopfront'
import s from './business.module.css'

const SOCIAL = [
  ['facebook', 'Facebook', 'facebook.com/yourpage'],
  ['instagram', 'Instagram', '@yourname'],
  ['linkedin', 'LinkedIn', 'linkedin.com/company/yourname'],
  ['twitter', 'X', '@yourname'],
] as const

/** The shopfront beside the form changes while the owner types. */
export default function ProfileForm({ profile: b }: { profile: OwnBusinessProfile | null }) {
  const router = useRouter()
  const form = useRef<HTMLFormElement>(null)
  const create = useCreateBusinessProfile()
  const update = useUpdateBusinessProfile()
  const [f, setF] = useState({
    name: b?.business_name ?? '',
    tagline: b?.tagline ?? '',
    words: b?.description ?? '',
    industry: b?.industry ?? 'other',
    site: b?.website_url ?? '',
    email: b?.contact_email ?? '',
    phone: b?.contact_phone ?? '',
    why: b?.mission_statement ?? '',
    logo: b?.logo_url ?? '',
    logoId: '',
    photo: b?.banner_url ?? '',
    photoId: '',
    city: b?.location?.city ?? '',
    state: b?.location?.state ?? '',
    country: b?.location?.country ?? '',
    facebook: b?.social_links?.facebook ?? '',
    instagram: b?.social_links?.instagram ?? '',
    linkedin: b?.social_links?.linkedin ?? '',
    twitter: b?.social_links?.twitter ?? '',
  })
  const [wrong, setWrong] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const typed = (key: keyof typeof f) => ({ value: f[key], error: wrong[key], onChange: (e: { target: { value: string } }) => setF((x) => ({ ...x, [key]: e.target.value })) })

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    if (f.name.trim().length < 2) errors.name = 'Enter your business’s name'
    if (f.site.trim() && !webUrl(f.site)) errors.site = 'Check this web address'
    if (f.email.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) errors.email = 'That doesn’t look like an email address'
    for (const [key] of SOCIAL) if (f[key].trim() && !socialUrl(key, f[key])) errors[key] = 'Check this address'
    setWrong(errors)
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const payload = {
      business_name: f.name.trim(),
      tagline: f.tagline.trim(),
      description: f.words.trim(),
      industry: f.industry as BusinessIndustry,
      website_url: webUrl(f.site),
      contact_email: f.email.trim(),
      contact_phone: f.phone.trim(),
      mission_statement: f.why.trim(),
      logo_url: f.logo,
      ...(f.logoId && { logo_public_id: f.logoId }),
      banner_url: f.photo,
      ...(f.photoId && { banner_public_id: f.photoId }),
      location: { city: f.city.trim(), state: f.state.trim(), country: f.country.trim() },
      social_links: Object.fromEntries(SOCIAL.map(([key]) => [key, socialUrl(key, f[key])])),
    }
    try {
      if (b) await update.mutateAsync(payload)
      else await create.mutateAsync(payload)
      toast.success(b ? 'Your shopfront is saved' : 'Your shopfront is open')
      router.push(b ? '/business/dashboard' : '/business/dashboard?tab=verify')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'That didn’t save. Try again.'))
    }
  }

  return (
    <div className={s.formGrid}>
      <form ref={form} className={s.form} noValidate onSubmit={save}>
        <fieldset>
          <legend>The sign</legend>
          <Field
            label="Business name"
            maxLength={120}
            autoComplete="organization"
            hint={b?.is_verified ? (f.name.trim().toLowerCase() === b.business_name.trim().toLowerCase() ? undefined : 'A new name takes off your verified mark until we’ve checked papers with that name.') : undefined}
            {...typed('name')}
          />
          <Field label="In one line (optional)" maxLength={160} placeholder="Fresh bread, baked on Tenth Street" {...typed('tagline')} />
          <SelectField label="Kind of business" value={f.industry} onChange={(industry) => setF((x) => ({ ...x, industry: industry as BusinessIndustry }))} options={Object.entries(INDUSTRY)} />
          <Picture name="Logo" src={f.logo} onBusy={setBusy} onPicked={(logo, logoId) => setF((x) => ({ ...x, logo, logoId }))} />
          <Picture name="Photo of your business" src={f.photo} onBusy={setBusy} onPicked={(photo, photoId) => setF((x) => ({ ...x, photo, photoId }))} />
        </fieldset>
        <fieldset>
          <legend>About you</legend>
          <TextField label="What you do (optional)" rows={5} maxLength={3000} {...typed('words')} />
          <TextField label="Why you give (optional)" rows={3} maxLength={1000} {...typed('why')} />
        </fieldset>
        <fieldset>
          <legend>Where to find you</legend>
          <div className={a.pair}>
            <Field label="City (optional)" autoComplete="address-level2" {...typed('city')} />
            <Field label="State (optional)" autoComplete="address-level1" {...typed('state')} />
          </div>
          <Field label="Country (optional)" autoComplete="country-name" {...typed('country')} />
          <Field label="Website (optional)" inputMode="url" autoCapitalize="none" placeholder="yourbusiness.com" {...typed('site')} />
          {SOCIAL.map(([key, name, example]) => (
            <Field key={key} label={`${name} (optional)`} autoCapitalize="none" placeholder={example} {...typed(key)} />
          ))}
        </fieldset>
        <fieldset>
          <legend>How we reach you</legend>
          <p className={a.soft} style={{ marginTop: -14 }}>
            These don’t appear on your public page.
          </p>
          <Field label="Email (optional)" type="email" autoComplete="email" {...typed('email')} />
          <Field label="Phone (optional)" type="tel" autoComplete="tel" {...typed('phone')} />
        </fieldset>
        <div className={a.buttons}>
          <Button type="submit" size="xl" variant={b ? 'primary' : 'gold'} disabled={busy} isLoading={create.isPending || update.isPending}>
            {b ? 'Save' : 'Open my shopfront'}
          </Button>
          {b && (
            <Button as="link" href="/business/dashboard" size="xl" variant="secondary">
              Cancel
            </Button>
          )}
        </div>
      </form>
      <aside className={s.preview} aria-hidden="true">
        <Shopfront shops={[{ name: f.name, logo: f.logo, photo: f.photo }]} />
      </aside>
    </div>
  )
}

/** Choose a picture; it uploads straight away and shows here. */
export function Picture({ name, src, onPicked, onBusy }: { name: string; src: string; onPicked: (url: string, id: string) => void; onBusy?: (busy: boolean) => void }) {
  const upload = useUploadBusinessAsset()
  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return void toast.error('Choose a picture, such as a JPG or PNG')
    onBusy?.(true)
    try {
      const saved = await upload.mutateAsync(file)
      onPicked(saved.url, saved.public_id)
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'That picture didn’t upload. Try again.'))
    } finally {
      onBusy?.(false)
    }
  }
  return (
    <label className={s.pick}>
      <input type="file" accept="image/*" disabled={upload.isPending} onChange={(e) => pick(e.target)} />
      <span>
        <Pic src={src}>
          <ImagePlus size={28} aria-hidden />
        </Pic>
      </span>
      <span>
        {name}
        <small>{src ? 'Added' : 'Optional'}</small>
      </span>
      <em>{upload.isPending ? 'Uploading…' : src ? 'Change' : 'Choose'}</em>
    </label>
  )
}
