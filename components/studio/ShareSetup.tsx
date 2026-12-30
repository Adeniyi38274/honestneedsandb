'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { useUpdateShareBudget } from '@/api/hooks/useCampaignEngagement'
import { campaignService } from '@/api/services/campaignService'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { cents, plural } from './data'
import { budgetLeft, minGift, type ShareConfig } from '@/utils/shareRewards'
import s from './studio.module.css'

const toCents = (text: string) => Math.round(Number(text.replace(/[$,\s]/g, '')) * 100) || 0

/** Rewards for sharing: how much, how many the budget covers, and whether they're on. */
export default function ShareSetup({ campaignId, config }: { campaignId: string; config?: ShareConfig | null }) {
  const update = useUpdateShareBudget(campaignId)
  const reward = config?.amount_per_share ?? 0
  const left = budgetLeft(config)
  const covers = reward > 0 ? Math.floor(left / reward) : 0
  const on = !!config?.is_paid_sharing_active && covers > 0
  const agreed = !!config?.creator_payout_consent_at
  const [open, setOpen] = useState<'reward' | 'budget' | 'on' | null>(null)
  const [consent, setConsent] = useState(false)
  const flip = (active: boolean) =>
    update.mutate({ is_paid_sharing_active: active, ...(active && !agreed && { payout_consent: true }) }, { onSuccess: () => setOpen(null) })

  return (
    <div className={s.setup} data-on={on || undefined}>
      <div>
        <h2>{on ? 'Sharing rewards are on' : 'Sharing rewards are off'}</h2>
        <p>
          {on
            ? `Your budget covers ${plural(covers, 'more reward')}. People earn when someone gives ${cents(minGift(reward))} or more through their link, and you pay them directly.`
            : reward === 0
              ? 'Start by choosing what someone earns when their share leads to a gift.'
              : covers === 0
                ? 'Add to the budget so there’s enough for at least one reward.'
                : 'Everything’s ready. Turn them on when you want people to start earning.'}
        </p>
      </div>
      <dl>
        <div>
          <dt>For each share that brings a gift</dt>
          <dd>{reward ? cents(reward) : 'Not set'}</dd>
          <Button variant="secondary" onClick={() => setOpen('reward')}>
            {reward ? 'Change it' : 'Set the reward'}
          </Button>
        </div>
        <div>
          <dt>Left in the budget</dt>
          <dd>{cents(left)}</dd>
          <Button variant="secondary" disabled={!reward} onClick={() => setOpen('budget')}>
            Add to it
          </Button>
        </div>
        <div>
          <dt>Rewards paid so far</dt>
          <dd>{cents(config?.total_rewards_paid ?? 0)}</dd>
          {on ? (
            <Button variant="secondary" isLoading={update.isPending} onClick={() => flip(false)}>
              Turn rewards off
            </Button>
          ) : (
            <Button variant="gold" disabled={covers === 0} isLoading={update.isPending && open === null} onClick={() => (agreed ? flip(true) : setOpen('on'))}>
              Turn rewards on
            </Button>
          )}
        </div>
      </dl>

      {open === 'reward' && (
        <AmountDialog
          title="Reward for a share"
          text="Someone earns this when a person gives at least 10 times as much through their link. It only affects new rewards."
          label="Reward"
          action="Save"
          start={reward ? (reward / 100).toFixed(2) : ''}
          check={(n) => (n < 10 ? 'The smallest reward is $0.10' : n > 10_000 ? 'The largest reward is $100' : '')}
          run={(n) => update.mutateAsync({ amount_per_share_dollars: n / 100 })}
          onClose={() => setOpen(null)}
        />
      )}
      {open === 'budget' && <AddBudget campaignId={campaignId} reward={reward} onClose={() => setOpen(null)} />}
      {open === 'on' && (
        <Modal
          isOpen
          onClose={() => setOpen(null)}
          title="Before you turn rewards on"
          footer={
            <Button size="lg" disabled={!consent} isLoading={update.isPending} onClick={() => flip(true)}>
              Turn rewards on
            </Button>
          }
        >
          <p style={{ marginTop: 0 }}>Honest Need counts shares, but it doesn’t hold this money or send it for you.</p>
          <label className={s.agree}>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>I agree to pay people directly from this budget when they ask for what they’ve earned.</span>
          </label>
        </Modal>
      )}
    </div>
  )
}

function AddBudget({ campaignId, reward, onClose }: { campaignId: string; reward: number; onClose: () => void }) {
  const client = useQueryClient()
  const add = useMutation({
    mutationFn: (n: number) => campaignService.addToShareBudget(campaignId, n),
    onSuccess: (_, n) => {
      void client.invalidateQueries({ queryKey: ['campaigns'] })
      toast.success(`${cents(n)} added to your sharing budget`)
    },
  })
  return (
    <AmountDialog
      title="Add to the budget"
      text="Nothing is charged now. This is the most you’re promising to pay people yourself, as they earn it."
      label="Amount to add"
      action="Add it"
      start=""
      check={(n) => (n < 1000 ? 'Add at least $10' : n > 100_000_000 ? 'Add $1,000,000 or less' : '')}
      note={(n) => (reward > 0 && n >= reward ? `Covers ${plural(Math.floor(n / reward), 'more reward')}` : undefined)}
      run={(n) => add.mutateAsync(n)}
      onClose={onClose}
    />
  )
}

function AmountDialog({ title, text, label, action, start, check, note, run, onClose }: { title: string; text: string; label: string; action: string; start: string; check: (n: number) => string; note?: (n: number) => string | undefined; run: (n: number) => Promise<unknown>; onClose: () => void }) {
  const [value, setValue] = useState(start)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Modal isOpen onClose={onClose} title={title}>
      <form
        className={a.form}
        noValidate
        onSubmit={async (e) => {
          e.preventDefault()
          const n = toCents(value)
          const wrong = check(n)
          setError(wrong)
          if (wrong) return
          setBusy(true)
          try {
            await run(n)
            onClose()
          } catch (err) {
            setError(getApiErrorMessage(err, 'That didn’t save. Try again.'))
            setBusy(false)
          }
        }}
      >
        <p style={{ margin: 0 }}>{text}</p>
        <Field label={label} lead="$" inputMode="decimal" autoComplete="off" value={value} hint={note?.(toCents(value))} error={error || undefined} onChange={(e) => setValue(e.target.value)} />
        <Button type="submit" size="lg" isLoading={busy}>
          {action}
        </Button>
      </form>
    </Modal>
  )
}
