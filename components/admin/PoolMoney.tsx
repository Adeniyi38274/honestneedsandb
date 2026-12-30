'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAdminRefresh } from '@/api/hooks/useAdmin'
import { Field, TextField } from '@/components/account/Field'
import a from '@/components/account/account.module.css'
import { Modal } from '@/components/Modal'
import { cents } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { apiClient, getApiErrorMessage } from '@/lib/api'
import { timeOf, words } from './data'
import { useMay } from './nav'
import { Load, None, Table, Top } from './parts'
import s from './admin.module.css'

interface Pool {
  wallet: { balance_cents: number; reserved_cents: number }
  recent_entries: { _id: string; entry_type: string; delta_cents: number; reserved_delta_cents: number; reason: string; balance_after_cents: number; created_at: string }[]
}
const KIND: Record<string, string> = { reward_reserve: 'Set aside for sharing a video', reward_debit: 'Paid for sharing a video', reward_release: 'Put back', upgrade_grant: 'Paid for an upgrade', upgrade_grant_refund: 'Upgrade undone' }

/** The money that pays for upgrades when an owner can't. */
export default function PoolMoney() {
  const found = useQuery({ queryKey: ['admin', 'pool'], queryFn: async () => (await apiClient.get<{ data: Pool }>('/admin/promo-wallet')).data.data })
  const act = useMay()('finance:act')
  const [adding, setAdding] = useState(false)
  return (
    <>
      <Top title="Sponsorship pool">This pays for campaign upgrades when the owner can’t. Add what sponsors and donors have really paid in.</Top>
      <Load from={found} what="the pool">
        {({ wallet, recent_entries: rows }) => (
          <div className={s.stack}>
            <section>
              <dl className={a.facts} style={{ marginTop: 0 }}>
                <div>
                  <dt>Ready to use</dt>
                  <dd>{cents(wallet.balance_cents - wallet.reserved_cents)}</dd>
                </div>
                <div>
                  <dt>Set aside</dt>
                  <dd>{cents(wallet.reserved_cents)}</dd>
                </div>
              </dl>
              {act && (
                <Button size="lg" style={{ marginTop: 30 }} onClick={() => setAdding(true)}>
                  Add money
                </Button>
              )}
            </section>
            <section>
              <h2>What went in and out</h2>
              {rows.length ? (
                <Table
                  label="The pool’s history"
                  rows={rows}
                  id={(x) => x._id}
                  cols={[
                    { head: 'What', cell: (x) => KIND[x.entry_type] ?? (x.reason || words(x.entry_type)) },
                    { head: 'Amount', num: true, cell: (x) => cents(Math.abs(x.delta_cents || x.reserved_delta_cents)) },
                    { head: 'Pool after', num: true, cell: (x) => cents(x.balance_after_cents) },
                    { head: 'When', cell: (x) => timeOf(x.created_at) },
                  ]}
                />
              ) : (
                <None>Nothing has gone in yet.</None>
              )}
            </section>
          </div>
        )}
      </Load>
      {adding && <Add onClose={() => setAdding(false)} />}
    </>
  )
}

function Add({ onClose }: { onClose: () => void }) {
  const refresh = useAdminRefresh()
  // One key for this window, so a second press can never add it twice.
  const [key] = useState(() => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`)
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const total = Math.round(Number(amount.replace(/[$,\s]/g, '')) * 100)
  const errors = { amount: total > 0 ? (total > 10_000_000 ? 'Add up to $100,000 at a time' : '') : 'Enter an amount above $0', reason: reason.trim().length >= 5 ? '' : 'Say where the money came from' }
  const go = async () => {
    setTried(true)
    if (errors.amount || errors.reason) return
    setBusy(true)
    try {
      await apiClient.post('/admin/promo-wallet/credit', { amount_cents: total, reason: reason.trim(), idempotency_key: key })
      refresh()
      onClose()
    } catch (e) {
      setError(getApiErrorMessage(e, 'It wasn’t added. Try again.'))
      setBusy(false)
    }
  }
  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title="Add money to the pool"
      footer={
        <>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" isLoading={busy} onClick={go}>
            {total > 0 ? `Add ${cents(total)}` : 'Add it'}
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <p style={{ margin: 0 }}>This records money you already have. It doesn’t charge anyone.</p>
        <Field label="Amount" inputMode="decimal" placeholder="$0" value={amount} error={tried ? errors.amount : ''} onChange={(e) => setAmount(e.target.value)} />
        <TextField label="Where did it come from?" rows={3} maxLength={300} value={reason} error={tried ? errors.reason : ''} onChange={(e) => setReason(e.target.value)} />
        {error && (
          <p className={a.problem} role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}
