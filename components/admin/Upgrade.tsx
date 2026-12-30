'use client'

import { useState } from 'react'
import { toast } from 'react-toastify'
import { useAdminRefresh, useCampaignUpgradeContext } from '@/api/hooks/useAdmin'
import { adminService, type CampaignUpgradeContext } from '@/api/services/adminService'
import { Field, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { plural, usd } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { dateOf, stateOf } from './data'
import { Load, Pairs } from './parts'
import a from '@/components/account/account.module.css'
import s from './admin.module.css'

const INITIATOR: Record<string, string> = { creator: 'its owner', sponsor: 'a sponsor', admin: 'staff' }

/** Turns a free campaign into one that can pay people to share it. */
export default function Upgrade({ id, onClose }: { id: string; onClose: () => void }) {
  const found = useCampaignUpgradeContext(id)
  const refresh = useAdminRefresh()
  // One key for this window, so a second press can never upgrade twice.
  const [key] = useState(() => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`)
  const [reward, setReward] = useState('')
  const [budget, setBudget] = useState('')
  const [note, setNote] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const ctx = found.data as CampaignUpgradeContext | undefined

  const each = Number(reward)
  const total = Number(budget)
  const errors = {
    reward: each > 0 ? '' : 'Enter an amount above $0',
    budget: !(total > 0) ? 'Enter an amount above $0' : total < each ? 'This has to pay for at least one share' : '',
    note: note.trim().length >= 10 ? '' : 'Write at least 10 letters',
  }
  const go = async () => {
    setTried(true)
    if (errors.reward || errors.budget || errors.note) return
    setBusy(true)
    try {
      await adminService.upgradeCampaign(id, { budget: total, reward_per_share: each, admin_note: note.trim(), idempotency_key: key })
      refresh()
      setDone(true)
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'The campaign wasn’t upgraded. Try again.'))
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <Modal isOpen onClose={onClose} title="Upgraded" footer={<Button size="lg" onClick={onClose}>Done</Button>}>
        <p style={{ margin: 0 }}>“{ctx?.campaign.title}” can now pay people to share it. That starts once its owner adds a payout method and agrees to pay sharers. We’ve told them how.</p>
      </Modal>
    )
  }
  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title="Upgrade this campaign"
      footer={
        <>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" isLoading={busy} disabled={!ctx?.can_upgrade} onClick={go}>
            Upgrade
          </Button>
        </>
      }
    >
      <Load from={found} what="this campaign">
        {(raw) => {
          const c = raw as CampaignUpgradeContext
          return (
            <div className={s.form}>
              <Pairs
                rows={[
                  ['Campaign', c.campaign.title],
                  ['Status', stateOf(c.campaign.status)[0]],
                  ['Owner', c.owner?.display_name],
                  ['Member since', dateOf(c.owner?.created_at)],
                  ['ID checked', c.owner ? (c.owner.identity_verified ? 'Yes' : 'No') : null],
                  ['Can pay sharers', c.payout_readiness.ready ? 'Yes' : 'Not until they add a payout method'],
                  ['Reports', c.risk.report_count || null],
                  ['Risk score', c.risk.risk_score],
                  ['Upgraded before', c.upgrade_history.map((u) => `${dateOf(u.created_at)} by ${INITIATOR[u.initiator_type] ?? 'someone'}`).join(', ')],
                ]}
              />
              {c.blockers.map((b) => (
                <p key={b.code} className={a.problem}>
                  {b.message}
                </p>
              ))}
              {c.warnings?.map((w) => (
                <p key={w.code} className={s.note} style={{ margin: 0 }}>
                  {w.message}
                </p>
              ))}
              {c.can_upgrade && (
                <>
                  <div className={a.pair}>
                    <Field label="Pay for each share" lead="$" inputMode="decimal" value={reward} error={tried ? errors.reward : ''} onChange={(e) => setReward(e.target.value)} />
                    <Field label="Budget" lead="$" inputMode="decimal" value={budget} error={tried ? errors.budget : ''} onChange={(e) => setBudget(e.target.value)} hint={!errors.reward && !errors.budget && `Pays for ${plural(Math.floor(total / each + 1e-9), 'share')} at ${usd(each)}`} />
                  </div>
                  <TextField label="Why are you upgrading it?" hint="Kept in the audit log" value={note} error={tried ? errors.note : ''} onChange={(e) => setNote(e.target.value)} rows={3} />
                </>
              )}
            </div>
          )
        }}
      </Load>
    </Modal>
  )
}
