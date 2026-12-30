'use client'

/**
 * Turning on paid sharing. Agreeing to pay sharers is a real obligation, so
 * the box starts unticked and nothing goes through without it.
 */

import { useState, type CSSProperties } from 'react'
import { Field } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import type { UpgradeEligibility } from '@/services/campaignUpgradeService'
import PayoutMethodGate from './PayoutMethodGate'
import s from './upgrade.module.css'

const TILES = 24

export interface UpgradeModalProps {
  eligibility: UpgradeEligibility
  returnTo: string
  isSubmitting: boolean
  errorMessage?: string | null
  onClose: () => void
  onConfirm: (payload: { budget: number; reward_per_share: number; payout_consent: boolean; payment_method_id?: string | null }) => void
}

export function UpgradeModal({ eligibility, returnTo, isSubmitting, errorMessage, onClose, onConfirm }: UpgradeModalProps) {
  const [reward, setReward] = useState('')
  const [budget, setBudget] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [tried, setTried] = useState(false)
  const readiness = eligibility.payout_readiness

  const each = Number(reward)
  const total = Number(budget)
  const errors = {
    reward: each > 0 ? '' : 'Enter what one share earns',
    budget: !(total > 0) ? 'Enter how much you’ll pay in all' : each > 0 && total < each ? 'This has to cover at least one reward' : '',
    agreed: agreed ? '' : 'Tick the box to show you agree',
  }
  // Whole cents, so $1.10 over $0.10 is 11 rewards rather than 10.
  const pays = errors.reward || errors.budget ? 0 : Math.floor(Math.round(total * 100) / Math.max(1, Math.round(each * 100)))

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (Object.values(errors).some(Boolean) || !readiness.ready || isSubmitting) return
    onConfirm({ budget: total, reward_per_share: each, payout_consent: agreed, payment_method_id: readiness.method?.id ?? null })
  }

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Reward people who share"
      footer={
        <>
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="paid-sharing" disabled={!readiness.ready} isLoading={isSubmitting}>
            Turn it on
          </Button>
        </>
      }
    >
      <form id="paid-sharing" className={s.form} onSubmit={submit} noValidate>
        <ul>
          <li>People earn a reward each time their share brings someone in.</li>
          <li>Your page, story, photos and donations stay the same.</li>
          <li>You pay sharers yourself. We keep track of who earned what, and never hold your money.</li>
          <li>You can’t undo this, but you can pause paid sharing at any time.</li>
        </ul>
        {(!readiness.ready || readiness.level === 'provisional') && <PayoutMethodGate level={readiness.level} method={readiness.method} returnTo={returnTo} />}

        <div className={s.pair}>
          <Field label="Each share earns ($)" type="number" min="0.01" step="0.01" inputMode="decimal" value={reward} error={tried ? errors.reward : ''} disabled={isSubmitting} onChange={(e) => setReward(e.target.value)} />
          <Field label="You’ll pay in all ($)" type="number" min="0.01" step="0.01" inputMode="decimal" value={budget} error={tried ? errors.budget : ''} disabled={isSubmitting} onChange={(e) => setBudget(e.target.value)} />
        </div>
        <div className={s.pays}>
          <div className={s.tiles} aria-hidden="true">
            {Array.from({ length: TILES }, (_, i) => (
              <i key={i} data-on={i < pays || undefined} style={{ '--i': i } as CSSProperties} />
            ))}
          </div>
          <p aria-live="polite">
            <strong>{pays.toLocaleString('en-US')}</strong> {pays === 1 ? 'share' : 'shares'} paid for
          </p>
        </div>

        <div>
          <label className={s.agree}>
            <input type="checkbox" checked={agreed} disabled={isSubmitting} aria-invalid={(tried && !agreed) || undefined} onChange={(e) => setAgreed(e.target.checked)} />
            <span>I’ll pay these rewards to sharers myself. Honest Need only keeps track of who has earned and who has been paid.</span>
          </label>
          {tried && errors.agreed && (
            <p className={s.error} role="alert" style={{ marginTop: 8 }}>
              {errors.agreed}
            </p>
          )}
        </div>
        {errorMessage && (
          <p className={s.error} role="alert">
            {errorMessage}
          </p>
        )}
      </form>
    </Modal>
  )
}

export default UpgradeModal
