'use client'

import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter, useSearchParams } from 'next/navigation'
import { toast } from 'react-toastify'
import a from '@/components/account/account.module.css'
import { Field, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import { when } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useMyUpgradeRequests, useResolveUpgradeRequest } from '@/hooks/useCampaignUpgrade'
import { getApiErrorMessage } from '@/lib/api'
import { campaignUpgradeService, type UpgradeRequestRecord } from '@/services/campaignUpgradeService'
import v from '@/components/volunteer/volunteer.module.css'
import s from './community.module.css'

type Wish = { _id: string; campaign_id: string; campaign_ref: string; campaign_title: string; message: string | null; status: 'open' | 'fulfilled' | 'cancelled' | 'expired'; is_veteran: boolean; created_at: string; expires_at: string }
type Tab = 'community' | 'mine' | 'proposals'
const TABS: [Tab, string][] = [
  ['community', 'Campaigns asking'],
  ['mine', 'Your requests'],
  ['proposals', 'Offers to you'],
]
const STATE: Record<Wish['status'], [string, string]> = { open: ['Waiting for a sponsor', 'wait'], fulfilled: ['Upgraded', 'good'], cancelled: ['Cancelled', ''], expired: ['Ran out of time', ''] }
const KEY = ['community-upgrades'] as const
const useWishes = (which: 'community' | 'mine', enabled: boolean) =>
  useQuery({
    queryKey: [...KEY, which],
    queryFn: async () => ((await (which === 'community' ? campaignUpgradeService.listCommunityUpgradeRequests({ limit: 50 }) : campaignUpgradeService.listMyCommunityUpgradeRequests({ limit: 50 }))) as { items?: Wish[] }).items ?? [],
    enabled,
    staleTime: 30_000,
  })
const until = (at: string) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

/** Campaigns hoping someone will turn on rewards for sharing. */
export default function Upgrades() {
  const router = useRouter()
  const asked = useSearchParams().get('tab') as Tab | null
  const tab = TABS.some(([id]) => id === asked) ? (asked as Tab) : 'community'
  const offers = useMyUpgradeRequests()
  const waiting = offers.data?.items?.length ?? 0
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={v.lead}>
          <div>
            <h1 data-words="">Help a campaign spread</h1>
            <p className={a.lead}>An upgrade lets people earn a reward for sharing a campaign, so more neighbors see it.</p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              <Button as="link" href="/upgrade-requests/new" size="xl" variant="gold">
                Ask for an upgrade
              </Button>
            </div>
          </div>
          {/* One plain card, and what it becomes: the same card with copies fanning out. */}
          <div className={s.spread} aria-hidden="true">
            <div>
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} style={{ '--i': i } as CSSProperties}>
                  <i />
                  <b />
                  <b />
                </span>
              ))}
            </div>
          </div>
        </header>
        <div className={st.pills} style={{ marginBottom: 12 }}>
          {TABS.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => router.replace(id === 'community' ? '/upgrade-requests' : `/upgrade-requests?tab=${id}`, { scroll: false })}>
              {name}
              {id === 'proposals' && waiting > 0 && ` (${waiting})`}
            </button>
          ))}
        </div>
        {tab === 'community' && <Asking />}
        {tab === 'mine' && <Mine />}
        {tab === 'proposals' &&
          (offers.isLoading ? (
            <PageLoader label="Finding offers" />
          ) : offers.isError && !offers.data ? (
            <Failed what="these offers" retry={offers.refetch} />
          ) : !waiting ? (
            <p className={st.none}>When someone offers to upgrade one of your campaigns, you can say yes or no here.</p>
          ) : (
            <ul className={v.jobs}>
              {offers.data!.items.map((r: UpgradeRequestRecord) => (
                <Offer key={r._id} offer={r} />
              ))}
            </ul>
          ))}
      </div>
    </div>
  )
}

function Slip({ wish: w, children, state }: { wish: Wish; children?: ReactNode; state?: boolean }) {
  return (
    <li className={v.job}>
      <header>
        <h2>{w.campaign_title}</h2>
        {state ? (
          <span className={v.state} data-tone={STATE[w.status][1]}>
            {STATE[w.status][0]}
          </span>
        ) : (
          w.is_veteran && (
            <span className={v.state} data-tone="good">
              Veteran
            </span>
          )
        )}
      </header>
      <p className={v.from}>
        Asked {when(w.created_at)}
        {w.status === 'open' && w.expires_at && `, open until ${until(w.expires_at)}`}
      </p>
      {w.message && <p className={v.words}>{w.message}</p>}
      <div className={v.acts}>
        {children}
        <Button as="link" href={`/campaigns/${w.campaign_ref || w.campaign_id}`} size="lg" variant="secondary">
          See the campaign
        </Button>
      </div>
    </li>
  )
}

function Asking() {
  const { data, isLoading, isError, refetch } = useWishes('community', true)
  const qc = useQueryClient()
  const [pick, setPick] = useState<Wish | null>(null)
  const give = useMutation({
    mutationFn: (id: string) => campaignUpgradeService.fulfilCommunityUpgradeRequest(id),
    onSuccess: () => {
      setPick(null)
      toast.success('Upgraded. We’ve told the person running it.')
      void qc.invalidateQueries({ queryKey: KEY })
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'That upgrade didn’t go through. Try again.')),
  })
  if (isLoading) return <PageLoader label="Finding campaigns" />
  if (isError && !data) return <Failed what="these campaigns" retry={refetch} />
  return (
    <>
      {!data?.length ? (
        <p className={st.none}>No campaign is asking for an upgrade right now.</p>
      ) : (
        <ul className={v.jobs}>
          {data.map((w) => (
            <Slip key={w._id} wish={w}>
              <Button size="lg" onClick={() => setPick(w)} aria-label={`Upgrade ${w.campaign_title}`}>
                Upgrade it
              </Button>
            </Slip>
          ))}
        </ul>
      )}
      <Modal
        isOpen={!!pick}
        onClose={() => setPick(null)}
        title="Upgrade this campaign?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setPick(null)}>
              Not now
            </Button>
            <Button size="lg" isLoading={give.isPending} onClick={() => pick && give.mutate(pick._id)}>
              Upgrade it
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>People will be able to earn rewards for sharing “{pick?.campaign_title}”. You can’t undo this yourself.</p>
      </Modal>
    </>
  )
}

function Mine() {
  const { data, isLoading, isError, refetch } = useWishes('mine', true)
  const qc = useQueryClient()
  const [pick, setPick] = useState<Wish | null>(null)
  const [why, setWhy] = useState('')
  const stop = useMutation({
    mutationFn: (id: string) => campaignUpgradeService.cancelMyCommunityUpgradeRequest(id, why.trim() || undefined),
    onSuccess: () => {
      setPick(null)
      toast.success('Request cancelled')
      void qc.invalidateQueries({ queryKey: KEY })
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'We couldn’t cancel that. Try again.')),
  })
  if (isLoading) return <PageLoader label="Finding your requests" />
  if (isError && !data) return <Failed what="your requests" retry={refetch} />
  return (
    <>
      {!data?.length ? (
        <p className={st.none}>You haven’t asked for an upgrade yet.</p>
      ) : (
        <ul className={v.jobs}>
          {data.map((w) => (
            <Slip key={w._id} wish={w} state>
              {w.status === 'open' && (
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => {
                    setWhy('')
                    setPick(w)
                  }}
                >
                  Cancel request
                </Button>
              )}
            </Slip>
          ))}
        </ul>
      )}
      <Modal
        isOpen={!!pick}
        onClose={() => setPick(null)}
        title="Cancel this request?"
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setPick(null)}>
              Keep it
            </Button>
            <Button size="lg" variant="danger" isLoading={stop.isPending} onClick={() => pick && stop.mutate(pick._id)}>
              Cancel request
            </Button>
          </>
        }
      >
        <TextField label="Why? (optional)" rows={3} maxLength={300} value={why} onChange={(e) => setWhy(e.target.value)} />
      </Modal>
    </>
  )
}

/** Someone wants to upgrade this person's campaign. They set the rewards, because they pay them. */
function Offer({ offer }: { offer: UpgradeRequestRecord }) {
  const { approve, reject } = useResolveUpgradeRequest()
  const [open, setOpen] = useState(false)
  const [reward, setReward] = useState('')
  const [budget, setBudget] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [error, setError] = useState('')
  const r = Number(reward)
  const b = Number(budget)
  const shares = r > 0 && b >= r ? Math.floor(Math.round(b * 100) / Math.round(r * 100)) : 0
  const busy = approve.isPending || reject.isPending
  const name = offer.campaign_title || 'your campaign'
  const save = (e: FormEvent) => {
    e.preventDefault()
    const wrong = (!(r >= 0.01) && 'Enter the reward') || (!(b >= r) && 'The total needs to cover at least one reward') || (!agreed && 'Tick the box to agree to pay the rewards')
    if (wrong) return setError(wrong)
    setError('')
    approve.mutate({ upgradeId: offer._id, budget: b, reward_per_share: r, payout_consent: true })
  }
  return (
    <li className={v.job}>
      <header>
        <h2>{name}</h2>
        <span className={v.state} data-tone="wait">
          Waiting for you
        </span>
      </header>
      <p className={v.from}>
        A supporter offered an upgrade {when(offer.created_at)}
        {offer.expires_at && `, open until ${until(offer.expires_at)}`}
      </p>
      <p className={v.words}>People would earn a reward when their link brings a gift. You choose how much, and you pay them yourself.</p>
      {offer.reason && <p className={v.words}>“{offer.reason}”</p>}
      {open ? (
        <form noValidate onSubmit={save}>
          <div className={v.pair}>
            <Field label="Reward for each gift ($)" type="number" inputMode="decimal" min={0.01} step={0.01} value={reward} disabled={busy} onChange={(e) => setReward(e.target.value)} />
            <Field label="Most you’ll pay ($)" type="number" inputMode="decimal" min={0.01} step={0.01} value={budget} disabled={busy} onChange={(e) => setBudget(e.target.value)} />
          </div>
          {shares > 0 && <p>That pays for up to {shares.toLocaleString('en-US')} {shares === 1 ? 'reward' : 'rewards'}. Someone earns one when their link brings a gift of at least 10 times as much.</p>}
          <label className={a.tick}>
            <input type="checkbox" checked={agreed} disabled={busy} onChange={(e) => setAgreed(e.target.checked)} />I will pay these rewards myself
            <small>Honest Need keeps track of who has earned and who has been paid.</small>
          </label>
          {error && (
            <p className={a.problem} role="alert">
              {error}
            </p>
          )}
          <div className={a.buttons}>
            <Button type="submit" size="lg" isLoading={approve.isPending} disabled={reject.isPending}>
              Accept the upgrade
            </Button>
            <Button size="lg" variant="secondary" disabled={busy} onClick={() => setOpen(false)}>
              Back
            </Button>
          </div>
        </form>
      ) : (
        <div className={v.acts}>
          <Button size="lg" disabled={busy} onClick={() => setOpen(true)}>
            Set the rewards
          </Button>
          <Button size="lg" variant="secondary" isLoading={reject.isPending} onClick={() => reject.mutate({ upgradeId: offer._id })}>
            No, thanks
          </Button>
          {offer.campaign_ref && (
            <Button as="link" href={`/campaigns/${offer.campaign_ref}`} size="lg" variant="ghost">
              See the campaign
            </Button>
          )}
        </div>
      )}
    </li>
  )
}
