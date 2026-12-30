'use client'

/**
 * Where a supporter asks a campaign's owner to add share rewards. It only ever
 * sends a request: the owner pays the rewards, so the owner decides.
 */
import { useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Clock3, CloudOff, Gift, Send, UserRound } from 'lucide-react'
import { toast } from 'react-toastify'
import Receipt from '@/components/donation/Receipt'
import { ProtectedRoute } from '@/components/ProtectedRoute'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { useUpgradeEligibility } from '@/hooks/useCampaignUpgrade'
import { campaignUpgradeService, newIdempotencyKey } from '@/services/campaignUpgradeService'
import { count, dollars } from '@/utils/campaignFigures'
import s from '@/components/donation/donate.module.css'

const PLATFORMS = [
  ['twitter', 'X'],
  ['facebook', 'Facebook'],
  ['instagram', 'Instagram'],
  ['linkedin', 'LinkedIn'],
  ['tiktok', 'TikTok'],
  ['other', 'Other'],
] as const

function UpgradeRequest() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const { data, isLoading, refetch, isFetching } = useUpgradeEligibility(id)
  const [budget, setBudget] = useState('100')
  const [reward, setReward] = useState('1')
  const [platforms, setPlatforms] = useState<string[]>(['twitter', 'facebook'])
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [key] = useState(newIdempotencyKey)

  const back = (
    <Button as="link" href={`/campaigns/${id}`}>
      Back to the campaign
    </Button>
  )
  if (isLoading) return <PageLoader label="Loading the campaign" />
  if (!data)
    return (
      <StatePage sign={<CloudOff />} title="This campaign didn’t load" actions={<><Button onClick={() => refetch()} isLoading={isFetching}>Try again</Button>{back}</>}>
        <p>We couldn’t check whether it can have share rewards.</p>
      </StatePage>
    )
  if (data.campaign.already_share_campaign)
    return (
      <StatePage sign={<Gift />} title="It already has share rewards" actions={back}>
        <p>You can share this campaign and earn from its page today.</p>
      </StatePage>
    )
  if (data.pending_upgrade)
    return (
      <StatePage sign={<Send />} title="A request is already waiting" actions={back}>
        <p>The owner has been asked to add share rewards and hasn’t answered yet.</p>
      </StatePage>
    )
  if (data.actor_role === 'creator')
    return (
      <StatePage sign={<UserRound />} title="This is your own campaign" actions={back}>
        <p>You can add share rewards yourself, from the tools on your campaign page.</p>
      </StatePage>
    )
  if (data.actor_role !== 'sponsor')
    return (
      <StatePage
        sign={<Clock3 />}
        title="Support it first, then ask"
        actions={
          <>
            <Button as="link" href={`/campaigns/${id}/donate`}>
              Donate
            </Button>
            <Button as="link" variant="outline" href={`/campaigns/${id}`}>
              Back to the campaign
            </Button>
          </>
        }
      >
        <p>People who have given to or shared a campaign, with an account at least a week old, can suggest share rewards.</p>
      </StatePage>
    )

  const b = Math.round(Number(budget) * 100)
  const r = Math.round(Number(reward) * 100)
  const shares = b > 0 && r > 0 ? Math.floor(b / r) : 0
  const note = data.reasons?.find((x) => !x.blocking && x.message)

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!(b > 0)) return setError('Enter a budget above $0.')
    if (!(r > 0)) return setError('Enter a reward above $0.')
    if (r > b) return setError('The reward for one share is more than the whole budget.')
    if (!platforms.length) return setError('Choose at least one place to share.')
    setError('')
    setSending(true)
    try {
      await campaignUpgradeService.requestUpgradeForOther(id, {
        budget: b / 100,
        reward_per_share: r / 100,
        platforms,
        reason: reason.trim() || undefined,
        idempotency_key: key,
      })
      toast.success('Request sent. The owner will decide.')
      router.push(`/campaigns/${id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your request didn’t send. Please try again.')
      setSending(false)
    }
  }

  return (
    <div className={s.page}>
      <div className={s.wrap}>
        <Link href={`/campaigns/${id}`} className={s.back}>
          <ArrowLeft size={20} aria-hidden /> <span>{data.campaign.title}</span>
        </Link>
        <div className={s.layout}>
          <form onSubmit={send} noValidate>
            <h1>Suggest rewards for sharing</h1>
            <p className={s.lead}>
              With share rewards, people earn when someone gives through their link. The owner pays the rewards, so nothing changes
              unless they agree.
            </p>
            <div className={s.fields}>
              {note && <p className={s.note}>{note.message}</p>}
              <div className={s.pair}>
                <label>
                  Total budget, in dollars
                  <input type="number" inputMode="decimal" min={1} step="1" value={budget} onChange={(e) => setBudget(e.target.value)} />
                </label>
                <label>
                  Reward for each gift, in dollars
                  <input type="number" inputMode="decimal" min={0.1} step="0.1" value={reward} onChange={(e) => setReward(e.target.value)} />
                </label>
              </div>
              <fieldset>
                <legend>Where can people share it?</legend>
                <div className={s.chips}>
                  {PLATFORMS.map(([value, name]) => (
                    <label key={value}>
                      <input
                        type="checkbox"
                        checked={platforms.includes(value)}
                        onChange={(e) => setPlatforms(e.target.checked ? [...platforms, value] : platforms.filter((x) => x !== value))}
                      />
                      <span>{name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <label>
                A note to the owner (optional)
                <textarea rows={4} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
              </label>
            </div>
            <p role="alert" className={s.error}>
              {error}
            </p>
            <div className={s.actions}>
              <Button type="submit" size="lg" isLoading={sending}>
                Send request
              </Button>
            </div>
          </form>
          <aside className={s.side} aria-label="What you’re suggesting">
            <Receipt
              title={data.campaign.title}
              lines={[
                ['Rewards', shares ? count(shares) : 'None yet', true],
                ['Budget', b > 0 ? dollars(b) : 'None yet'],
                ['For each gift', r > 0 ? dollars(r) : 'None yet'],
                ['Paid by', 'The owner, if they agree'],
              ]}
            />
          </aside>
        </div>
      </div>
    </div>
  )
}

export default function SponsorUpgradePage() {
  return (
    <ProtectedRoute>
      <UpgradeRequest />
    </ProtectedRoute>
  )
}
