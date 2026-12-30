'use client'

import { useState, type ChangeEvent } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { BookHeart, Camera, Eye, HandCoins, HandHeart, Images, Loader2, Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { useCampaign, useUpdateCampaign } from '@/api/hooks/useCampaigns'
import { useCampaignEditHistory } from '@/api/hooks/useDonations'
import { useUpdatePrayerSettings } from '@/api/hooks/usePrayers'
import { campaignEngagementService, type JourneyEntry } from '@/api/services/campaignEngagementService'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { TransformationJourney } from '@/components/campaign/TransformationJourney'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { PHOTO_TYPES, photoProblem } from '@/lib/images'
import { campaignPhoto, campaignPlace, needLabel } from '@/utils/campaignFigures'
import { normalizeImageUrl } from '@/utils/imageUtils'
import type { CampaignPrayerConfig } from '@/utils/prayerValidationSchemas'
import { CAMPAIGN_CATEGORY_OPTIONS } from '@/utils/validationSchemas'
import PayWays, { WAYS } from './PayWays'
import PlaceField from './PlaceField'
import PrayerFields from './PrayerFields'
import Preview from './Preview'
import s from './create.module.css'
import { amount, daysProblem, PRAYERS_OFF, wayProblem, type PayWay, type Problems } from './setup'

/** The parts of a campaign this page edits. The API's own type leaves some of them out. */
interface Editable {
  id: string
  title: string
  description?: string
  status?: string
  category?: string
  need_type?: string
  tags?: string[]
  goals?: { goal_type: string; target_amount: number }[]
  duration_days?: number
  payment_methods?: Record<string, string | boolean | undefined>[]
  prayer_config?: Partial<CampaignPrayerConfig>
  transformation_journey?: JourneyEntry[]
}

const TABS = [
  { key: 'details', label: 'Details', Icon: BookHeart },
  { key: 'paid', label: 'Getting paid', Icon: HandCoins },
  { key: 'prayers', label: 'Prayers', Icon: HandHeart },
  { key: 'progress', label: 'Progress', Icon: Images },
] as const

export default function EditCampaign({ id }: { id: string }) {
  const { data, isLoading, isError, refetch } = useCampaign(id)
  const asked = useSearchParams().get('tab')
  const tab = TABS.find((t) => t.key === asked)?.key ?? 'details'

  if (isLoading) return <PageLoader label="Opening your campaign" />
  if (isError || !data)
    return (
      <StatePage
        sign={<BookHeart size={64} />}
        title="We couldn’t open this campaign"
        actions={
          <>
            <Button size="lg" onClick={() => refetch()}>
              Try again
            </Button>
            <Button as="link" href="/dashboard/campaigns" size="lg" variant="secondary">
              Your campaigns
            </Button>
          </>
        }
      >
        It may have been removed, or the connection dropped.
      </StatePage>
    )
  const campaign = data as unknown as Editable

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.editHead}>
          <div>
            <p className={a.soft}>Edit campaign</p>
            <h1>{campaign.title}</h1>
          </div>
          <Button as="link" href={`/campaigns/${id}`} variant="secondary" size="lg" icon={Eye}>
            View it
          </Button>
        </header>
        <nav className={a.tabs} aria-label="Campaign settings">
          {TABS.map(({ key, label, Icon }) => (
            <Link key={key} href={`?tab=${key}`} replace scroll={false} aria-current={tab === key ? 'page' : undefined}>
              <Icon size={20} aria-hidden /> {label}
            </Link>
          ))}
        </nav>
        <div key={tab} className={a.panel}>
          {tab === 'details' && <Details id={id} campaign={campaign} />}
          {tab === 'paid' && <Paid id={id} campaign={campaign} />}
          {tab === 'prayers' && <Prayers id={id} saved={campaign.prayer_config} />}
          {tab === 'progress' && <Progress id={id} saved={campaign.transformation_journey} />}
        </div>
      </div>
    </div>
  )
}

const CHANGED: Record<string, string> = { image_url: 'Photo', description: 'Story', duration_days: 'Length', goals: 'Goal', need_type: 'What it’s for', category: 'What it’s for', payment_methods: 'Payment details' }
const changed = (fields: string[]) => [...new Set(fields.map((f) => CHANGED[f] ?? needLabel(f)))].join(', ')
const stage = ({ status = 'draft' }: Editable) => ({ isDraft: status === 'draft', open: ['draft', 'active', 'paused'].includes(status) })

function Details({ id, campaign }: { id: string; campaign: Editable }) {
  const { isDraft, open } = stage(campaign)
  const wasGoal = campaign.goals?.find((g) => g.goal_type === 'fundraising')?.target_amount ?? 0
  const wasPlace = campaignPlace(campaign as Parameters<typeof campaignPlace>[0]) ?? ''
  const [title, setTitle] = useState(campaign.title)
  const [description, setDescription] = useState(campaign.description ?? '')
  const [category, setCategory] = useState(campaign.category || campaign.need_type || 'other')
  const [tags, setTags] = useState((campaign.tags ?? []).join(', '))
  const [goal, setGoal] = useState(wasGoal ? String(wasGoal / 100) : '')
  const [days, setDays] = useState(String(campaign.duration_days ?? 30))
  const [place, setPlace] = useState(wasPlace)
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const save = useUpdateCampaign()
  const history = useCampaignEditHistory(id)

  const options: [string, string][] = CAMPAIGN_CATEGORY_OPTIONS.map((c) => [c.id, c.name])
  if (!options.some(([v]) => v === category)) options.unshift([category, needLabel(category)])
  const picture = photo?.url || campaignPhoto(campaign as Parameters<typeof campaignPhoto>[0])

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const wrong = photoProblem(file)
    setErrors((old) => ({ ...old, photo: wrong ?? '' }))
    if (!wrong) setPhoto({ file, url: URL.createObjectURL(file) })
  }
  const submit = () => {
    const list = tags.split(',').map((t) => t.trim()).filter(Boolean)
    const found: Record<string, string> = {}
    if (title.trim().length < 5) found.title = 'Give it a title of at least 5 letters'
    if (description.trim().length < 20) found.description = 'Write a sentence or two about what you need'
    if (list.length > 10) found.tags = 'Use up to 10 tags'
    const cents = Math.round(amount(goal) * 100)
    if (isDraft) {
      if ((cents || wasGoal) && cents < 500) found.goal = 'The smallest goal is $5'
      if (cents > 100_000_000) found.goal = 'The largest goal is $1,000,000'
      const wrong = daysProblem(days)
      if (wrong) found.days = wrong
    }
    setErrors(found)
    if (Object.keys(found).length) return
    const others = (campaign.goals ?? []).filter((g) => g.goal_type !== 'fundraising')
    save.mutate(
      { id, data: {
          ...(isDraft && {
            title: title.trim(),
            days: Number(days),
            ...(place.trim() !== wasPlace && { location: place.trim() }),
            ...(cents !== wasGoal && { goals: [{ goal_type: 'fundraising', goal_name: 'Fundraising Goal', target_amount: cents, current_amount: 0 }, ...others] }),
          }),
          description: description.trim(),
          category,
          tags: list,
        }, imageFile: photo?.file },
      {
        onSuccess: () => {
          toast.success('Your changes are saved')
          setPhoto(null)
          void history.refetch()
        },
      }
    )
  }

  return (
    <div className={s.editor}>
      <form
        className={a.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        {!open && <p className={a.problem}>This campaign has ended, so it can’t be changed.</p>}
        {open && !isDraft && <p className={a.soft}>The title, location and length are locked once a campaign is live, so people can trust what they gave to. You can raise the goal from your campaigns.</p>}
        {isDraft && <Field label="Title" maxLength={200} value={title} error={errors.title} onChange={(e) => setTitle(e.target.value)} />}
        <TextField label="Story" rows={12} maxLength={30000} value={description} error={errors.description} disabled={!open} onChange={(e) => setDescription(e.target.value)} />
        {open && (
          <>
            {picture && <Preview src={picture} name={photo?.file.name} />}
            <label className={a.drop}>
              <input type="file" accept={PHOTO_TYPES} onChange={pick} />
              <Camera size={30} aria-hidden />
              {picture ? 'Choose a different photo' : 'Add a photo'}
              <small>JPG, PNG, WebP or HEIC, up to 10 MB</small>
            </label>
            {errors.photo && (
              <p className={a.problem} role="alert">
                {errors.photo}
              </p>
            )}
          </>
        )}
        {isDraft && (
          <>
            <div className={a.pair}>
              {(wasGoal > 0 || goal) && <Field label="Goal" lead="$" inputMode="decimal" autoComplete="off" value={goal} error={errors.goal} onChange={(e) => setGoal(e.target.value)} />}
              <Field label="For how many days?" inputMode="numeric" autoComplete="off" value={days} error={errors.days} hint="Counted from when you publish it" onChange={(e) => setDays(e.target.value.replace(/\D/g, ''))} />
            </div>
            <PlaceField value={place} onChange={setPlace} />
          </>
        )}
        <SelectField label="What it’s for" value={category} onChange={setCategory} options={options} disabled={!open} />
        <Field label="Tags" value={tags} error={errors.tags} disabled={!open} hint="Up to 10, with commas between them" onChange={(e) => setTags(e.target.value)} />
        {save.isError && (
          <p className={a.problem} role="alert">
            {getApiErrorMessage(save.error, 'Your changes didn’t save. Try again.')}
          </p>
        )}
        {open && (
          <Button type="submit" size="xl" isLoading={save.isPending}>
            Save changes
          </Button>
        )}
      </form>
      <aside>
        <h2>Changes so far</h2>
        <p className={a.soft}>{isDraft ? 'Changes are listed here once your campaign is live.' : 'Every change to a live campaign is kept here.'}</p>
        <ol className={a.rows}>
          {(history.data ?? []).map((h) => (
            <li key={h.id} className={s.change}>
              <strong>{h.changes?.after ? changed(Object.keys(h.changes.after)) : needLabel(h.action)}</strong>
              <span>
                {new Date(h.at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                {h.editedBy?.name && ` by ${h.editedBy.name}`}
              </span>
            </li>
          ))}
        </ol>
      </aside>
    </div>
  )
}

/** Saved payment details, in the form's own names. */
const toWay = (m: Record<string, string | boolean | undefined>): PayWay => {
  const text = (key: string) => (typeof m[key] === 'string' ? (m[key] as string) : undefined)
  return {
    type: m.type as PayWay['type'],
    username: text('username'),
    email: text('email'),
    cashtag: text('cashtag'),
    accountHolder: text('account_holder'),
    routingNumber: text('routing_number'),
    accountNumber: text('account_number'),
    cryptoType: text('crypto_type')?.toLowerCase(),
    walletAddress: text('wallet_address'),
    details: text('details'),
  }
}

/** Where gifts are sent. This can change while a campaign is live, so a wrong username isn't there for good. */
function Paid({ id, campaign }: { id: string; campaign: Editable }) {
  const { open } = stage(campaign)
  const saved = campaign.payment_methods ?? []
  const known = (type: unknown) => WAYS.some(([t]) => t === type)
  const [ways, setWays] = useState(() => saved.filter((m) => known(m.type)).map(toWay))
  // Older kinds this form can't show are kept as they are. "stripe" only ever meant "none yet".
  const others = saved.filter((m) => !known(m.type) && m.type !== 'stripe')
  const [errors, setErrors] = useState<Problems>({})
  const save = useUpdateCampaign()

  const submit = () => {
    const found: Problems = {}
    if (ways.length + others.length === 0) found.ways = 'Choose at least one way for people to pay you'
    for (const w of ways) {
      const wrong = wayProblem(w)
      if (wrong) found[w.type] = wrong
    }
    setErrors(found)
    if (Object.keys(found).length) return
    save.mutate({ id, data: { paymentMethods: [...ways, ...others] } }, { onSuccess: () => toast.success('Your payment details are saved') })
  }
  if (!open) return <p className={a.soft}>This campaign has ended, so its payment details can’t be changed.</p>
  return (
    <form
      className={`${a.form} ${s.narrow}`}
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <p className={a.lead}>Gifts go straight to these, so check each one carefully.</p>
      <PayWays ways={ways} errors={errors} onChange={setWays} />
      {save.isError && (
        <p className={a.problem} role="alert">
          {getApiErrorMessage(save.error, 'Your payment details didn’t save. Try again.')}
        </p>
      )}
      <Button type="submit" size="xl" isLoading={save.isPending}>
        Save payment details
      </Button>
    </form>
  )
}

function Prayers({ id, saved }: { id: string; saved?: Partial<CampaignPrayerConfig> }) {
  const [value, setValue] = useState<CampaignPrayerConfig>({ ...PRAYERS_OFF, ...saved, settings: { ...PRAYERS_OFF.settings, ...saved?.settings } })
  const save = useUpdatePrayerSettings()
  return (
    <form
      className={`${a.form} ${s.narrow}`}
      onSubmit={(e) => {
        e.preventDefault()
        save.mutate({ campaignId: id, settings: value }, { onSuccess: () => toast.success('Your prayer settings are saved') })
      }}
    >
      <PrayerFields value={value} onChange={setValue} disabled={save.isPending} />
      {save.isError && (
        <p className={a.problem} role="alert">
          {getApiErrorMessage(save.error, 'Your prayer settings didn’t save. Try again.')}
        </p>
      )}
      <Button type="submit" size="xl" isLoading={save.isPending}>
        Save prayer settings
      </Button>
    </form>
  )
}

type Moment = JourneyEntry & { key: number; busy?: boolean }
let nextKey = 0
const KINDS: [JourneyEntry['type'], string][] = [
  ['before', 'Before'],
  ['milestone', 'Along the way'],
  ['after', 'After'],
]

function Progress({ id, saved }: { id: string; saved?: JourneyEntry[] }) {
  const [moments, setMoments] = useState<Moment[]>(() => (saved ?? []).map((m) => ({ ...m, key: nextKey++ })))
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const { refetch } = useCampaign(id)
  const set = (key: number, patch: Partial<Moment>) => setMoments((old) => old.map((m) => (m.key === key ? { ...m, ...patch } : m)))

  const upload = async (key: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    const wrong = photoProblem(file)
    setError(wrong ?? '')
    if (wrong) return
    set(key, { busy: true })
    try {
      set(key, { image_url: await campaignEngagementService.uploadJourneyImage(id, file) })
    } catch (err) {
      setError(getApiErrorMessage(err, 'That photo didn’t upload. Try again.'))
    } finally {
      set(key, { busy: false })
    }
  }
  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const entries = moments.filter((m) => m.image_url || m.caption?.trim()).map(({ type, image_url, caption, occurred_at }) => ({ type, image_url, caption: caption?.trim(), occurred_at }))
      await campaignEngagementService.updateJourney(id, entries)
      toast.success('Your progress is saved')
      void refetch()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Your progress didn’t save. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <h2>Show how it’s going</h2>
      <p className={a.lead}>Add photos from before, along the way and after. People who gave see what they made possible.</p>
      <ol className={s.moments}>
        {moments.map((m, i) => (
          <li key={m.key}>
            <label className={s.shot}>
              {m.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={normalizeImageUrl(m.image_url) || m.image_url} alt="" />
              )}
              <span>
                {m.busy ? <Loader2 className={a.spin} aria-hidden /> : <Camera aria-hidden />}
                {m.busy ? 'Uploading' : m.image_url ? 'Change photo' : 'Add a photo'}
              </span>
              <input type="file" accept={PHOTO_TYPES} disabled={m.busy} onChange={(e) => upload(m.key, e)} />
            </label>
            <div className={a.form}>
              <SelectField label="When was this?" value={m.type} onChange={(type) => set(m.key, { type: type as JourneyEntry['type'] })} options={KINDS} />
              <TextField label="What does it show?" rows={3} maxLength={500} value={m.caption ?? ''} onChange={(e) => set(m.key, { caption: e.target.value })} />
              <div>
                <Button variant="ghost" size="sm" icon={Trash2} aria-label={`Remove moment ${i + 1}`} onClick={() => setMoments(moments.filter((x) => x.key !== m.key))}>
                  Remove
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {error && (
        <p className={a.problem} role="alert">
          {error}
        </p>
      )}
      <div className={a.actions}>
        <Button
          variant="secondary"
          size="xl"
          icon={Plus}
          disabled={moments.length >= 30}
          onClick={() => setMoments([...moments, { key: nextKey++, type: moments.length ? 'milestone' : 'before', image_url: '', caption: '', occurred_at: new Date().toISOString() }])}
        >
          Add a moment
        </Button>
        <Button size="xl" isLoading={saving} disabled={moments.some((m) => m.busy)} onClick={save}>
          Save
        </Button>
      </div>
      <div className={s.preview}>
        <TransformationJourney journey={moments} />
      </div>
    </div>
  )
}
