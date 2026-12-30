'use client'

import { useState } from 'react'
import { useFieldArray, useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus, X } from 'lucide-react'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { useCreateVolunteerOffer } from '@/api/hooks/useVolunteer'
import { volunteerOfferSchema, type VolunteerOfferFormData } from '@/utils/validationSchemas'
import s from '@/components/campaign/detail.module.css'

const OFFER_TYPES = [
  ['community_support', 'Community support'],
  ['direct_assistance', 'Hands-on help'],
  ['fundraising', 'Fundraising'],
  ['other', 'Something else'],
] as const

/** One labelled field with its error underneath. */
function Field({ label, hint, error, children }: { label: string; hint?: string; error?: { message?: unknown }; children: React.ReactNode }) {
  return (
    <label>
      {label}
      {hint && <span className={s.hint}>{hint}</span>}
      {children}
      {error?.message ? (
        <span className={s.error} role="alert">
          {String(error.message)}
        </span>
      ) : null}
    </label>
  )
}

interface OfferHelpModalProps {
  isOpen: boolean
  onClose: () => void
  campaignId: string
  campaignTitle: string
}

function OfferForm({ campaignId, campaignTitle, onClose }: Omit<OfferHelpModalProps, 'isOpen'>) {
  const { mutate: createOffer, isPending } = useCreateVolunteerOffer()
  // The start date has to be after today.
  const [tomorrow] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10))
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<VolunteerOfferFormData>({
    resolver: zodResolver(volunteerOfferSchema),
    mode: 'onTouched',
    defaultValues: {
      title: '',
      description: '',
      offerType: 'community_support',
      skillsOffered: [{ name: '', yearsOfExperience: 0 }],
      availability: { startDate: '', endDate: '', hoursPerWeek: 5 },
      estimatedHours: 20,
      experienceLevel: 'beginner',
      contactDetails: { email: '', phone: '' },
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: 'skillsOffered' })
  const start = useWatch({ control, name: 'availability.startDate' })

  const send = (data: VolunteerOfferFormData) =>
    createOffer(
      {
        campaignId,
        offerType: data.offerType,
        title: data.title,
        description: data.description,
        skills: data.skillsOffered.map((x) => (x.yearsOfExperience ? `${x.name}, ${x.yearsOfExperience} ${x.yearsOfExperience === 1 ? 'year' : 'years'}` : x.name).slice(0, 50)),
        availabilityStartDate: new Date(data.availability.startDate).toISOString(),
        availabilityEndDate: new Date(data.availability.endDate).toISOString(),
        hoursPerWeek: Number(data.availability.hoursPerWeek),
        estimatedHours: Number(data.estimatedHours),
        experienceLevel: data.experienceLevel,
        contactEmail: data.contactDetails.email,
        contactPhone: data.contactDetails.phone || undefined,
      },
      { onSuccess: onClose }
    )
  const bad = (e: unknown) => (e ? true : undefined)

  return (
    <form className={s.form} onSubmit={handleSubmit(send)} noValidate>
      <p>Tell the organizer of “{campaignTitle}” what you can do. They’ll decide whether to accept.</p>

      <Field label="What are you offering?" hint="For example: rides to appointments, carpentry, cooking" error={errors.title}>
        <input type="text" maxLength={100} aria-invalid={bad(errors.title)} {...register('title')} />
      </Field>
      <Field label="Tell them more" hint="At least 20 characters" error={errors.description}>
        <textarea rows={4} maxLength={1000} aria-invalid={bad(errors.description)} {...register('description')} />
      </Field>
      <div className={s.pairRow}>
        <Field label="Kind of help" error={errors.offerType}>
          <select {...register('offerType')}>
            {OFFER_TYPES.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Your experience" error={errors.experienceLevel}>
          <select {...register('experienceLevel')}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Some experience</option>
            <option value="expert">Expert</option>
          </select>
        </Field>
      </div>

      <fieldset className={s.skills}>
        <legend>Skills</legend>
        {fields.map((field, i) => (
          <div key={field.id}>
            <Field label={`Skill ${i + 1}`} error={errors.skillsOffered?.[i]?.name}>
              <input type="text" aria-invalid={bad(errors.skillsOffered?.[i]?.name)} {...register(`skillsOffered.${i}.name`)} />
            </Field>
            <Field label="Years">
              <input type="number" min={0} max={70} inputMode="numeric" {...register(`skillsOffered.${i}.yearsOfExperience`)} />
            </Field>
            {fields.length > 1 && (
              <button type="button" onClick={() => remove(i)} aria-label={`Remove skill ${i + 1}`}>
                <X size={20} aria-hidden />
              </button>
            )}
          </div>
        ))}
        {fields.length < 10 && (
          <button type="button" className={s.link} onClick={() => append({ name: '', yearsOfExperience: 0 })}>
            <Plus size={18} aria-hidden /> Add another skill
          </button>
        )}
      </fieldset>

      <div className={s.pairRow}>
        <Field label="You can start" error={errors.availability?.startDate}>
          <input type="date" min={tomorrow} aria-invalid={bad(errors.availability?.startDate)} {...register('availability.startDate')} />
        </Field>
        <Field label="You can help until" error={errors.availability?.endDate}>
          <input type="date" min={start || tomorrow} aria-invalid={bad(errors.availability?.endDate)} {...register('availability.endDate')} />
        </Field>
        <Field label="Hours a week" error={errors.availability?.hoursPerWeek as { message?: unknown } | undefined}>
          <input type="number" min={1} max={168} inputMode="numeric" {...register('availability.hoursPerWeek')} />
        </Field>
        <Field label="Hours in total" error={errors.estimatedHours as { message?: unknown } | undefined}>
          <input type="number" min={0.5} max={500} step={0.5} inputMode="decimal" {...register('estimatedHours')} />
        </Field>
      </div>

      <p className={s.hint}>The organizer sees your email and phone only if they accept.</p>
      <div className={s.pairRow}>
        <Field label="Email" error={errors.contactDetails?.email}>
          <input type="email" autoComplete="email" aria-invalid={bad(errors.contactDetails?.email)} {...register('contactDetails.email')} />
        </Field>
        <Field label="Phone (optional)" error={errors.contactDetails?.phone}>
          <input type="tel" autoComplete="tel" aria-invalid={bad(errors.contactDetails?.phone)} {...register('contactDetails.phone')} />
        </Field>
      </div>
      <Button type="submit" size="lg" fullWidth isLoading={isPending}>
        Send offer
      </Button>
    </form>
  )
}

/** Offer time or skills instead of money. */
export function OfferHelpModal({ isOpen, onClose, ...rest }: OfferHelpModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Offer help">
      <OfferForm {...rest} onClose={onClose} />
    </Modal>
  )
}
