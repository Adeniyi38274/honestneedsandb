'use client'

import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, FileText } from 'lucide-react'
import { toast } from 'react-toastify'
import { donationService } from '@/api/services/donationService'
import a from '@/components/account/account.module.css'
import { TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { normalizeImageUrl } from '@/utils/imageUtils'
import { byWay, when, type RefundRow, type ToConfirmRow } from './data'
import s from './studio.module.css'

/** Everything a yes or no changes: the queue itself, totals, and reports. */
function useRefresh() {
  const client = useQueryClient()
  return () => Promise.all([['donations'], ['campaigns'], ['creator-metrics']].map((queryKey) => client.invalidateQueries({ queryKey })))
}

/** Payments that people say they sent. Each is a slip that folds away once it's dealt with. */
export function ToConfirm({ rows, showCampaign = true }: { rows: ToConfirmRow[]; showCampaign?: boolean }) {
  const refresh = useRefresh()
  const [gone, setGone] = useState<string[]>([])
  const [refusing, setRefusing] = useState<ToConfirmRow | null>(null)
  const [proof, setProof] = useState<string | null>(null)
  const settle = (id: string) => {
    setGone((old) => [...old, id])
    setTimeout(() => void refresh(), 450)
  }
  const yes = useMutation({
    mutationFn: (d: ToConfirmRow) => donationService.confirmDonationReceipt(d.campaignId, d.transaction_id || d._id),
    onSuccess: (_, d) => {
      toast.success(`$${d.amount_dollars} from ${d.donor_name} now counts toward your total`)
      settle(d._id)
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'That didn’t go through. Try again.')),
  })

  return (
    <>
      <ul className={s.slips}>
        {rows.map((d) => (
          <li key={d._id} data-gone={gone.includes(d._id) || undefined}>
            <div>
              <strong>${d.amount_dollars}</strong>
              <p>
                from {d.donor_name}
                {byWay(d.payment_method)}
                {showCampaign && <small>{d.campaign}</small>}
              </p>
            </div>
            <p>
              {d.payment_marked_sent ? `They say it was sent ${when(d.payment_sent_at || d.created_at)}` : `Started ${when(d.created_at)}, not marked as sent yet`}
              {d.proof_url && (
                <button type="button" className={a.link} onClick={() => setProof(d.proof_url)}>
                  See their proof
                </button>
              )}
            </p>
            <div className={s.slipActions}>
              <Button icon={Check} isLoading={yes.isPending && yes.variables?._id === d._id} onClick={() => yes.mutate(d)}>
                It arrived
              </Button>
              <Button variant="secondary" onClick={() => setRefusing(d)}>
                It didn’t
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {refusing && (
        <Refuse
          title={`$${refusing.amount_dollars} from ${refusing.donor_name}`}
          text="We’ll mark this as not received, and it won’t count toward your total. Check your payment account first."
          label="What happened?"
          action="Mark as not received"
          required
          onClose={() => setRefusing(null)}
          run={(reason) => donationService.rejectDonationReceipt(refusing.campaignId, refusing.transaction_id || refusing._id, reason)}
          onDone={() => {
            toast.success('Marked as not received')
            settle(refusing._id)
          }}
        />
      )}
      <Modal isOpen={!!proof} onClose={() => setProof(null)} title="Their proof of payment">
        {proof && (
          <div className={s.proof}>
            {/\.(png|jpe?g|gif|webp)(\?|$)/i.test(proof) ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={normalizeImageUrl(proof) || proof} alt="Proof of payment sent by the donor" />
            ) : (
              <FileText size={56} aria-hidden />
            )}
            {/^https?:/i.test(proof) && (
              <Button as="link" href={proof} target="_blank" rel="noopener noreferrer" variant="secondary">
                Open it in a new tab
              </Button>
            )}
          </div>
        )}
      </Modal>
    </>
  )
}

export function Refunds({ rows, showCampaign = true }: { rows: RefundRow[]; showCampaign?: boolean }) {
  const refresh = useRefresh()
  const [asking, setAsking] = useState<{ row: RefundRow; decision: 'approve' | 'decline' } | null>(null)
  const [gone, setGone] = useState<string[]>([])
  const refund = asking?.decision === 'approve'
  return (
    <>
      <ul className={s.slips}>
        {rows.map((r) => (
          <li key={r._id} data-gone={gone.includes(r._id) || undefined}>
            <div>
              <strong>${r.amount_dollars}</strong>
              <p>
                {r.donor_name} asked for a refund
                {showCampaign && <small>{r.campaign}</small>}
              </p>
            </div>
            <p>
              {r.refund_request?.reason ? `“${r.refund_request.reason}”` : 'No reason given'} {when(r.refund_request?.requested_at)}
            </p>
            <div className={s.slipActions}>
              <Button onClick={() => setAsking({ row: r, decision: 'approve' })}>Agree</Button>
              <Button variant="secondary" onClick={() => setAsking({ row: r, decision: 'decline' })}>
                Decline
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {asking && (
        <Refuse
          title={refund ? `Refund $${asking.row.amount_dollars}?` : 'Decline this refund?'}
          text={refund ? `You were paid directly, so you’ll need to send the money back to ${asking.row.donor_name} yourself. This takes it off your total.` : `${asking.row.donor_name} will see your answer.`}
          label="A note for them (optional)"
          action={refund ? 'Agree to refund' : 'Decline'}
          onClose={() => setAsking(null)}
          run={(note) => donationService.decideRefundRequest(asking.row._id, asking.decision, note || undefined)}
          onDone={() => {
            toast.success(refund ? 'Refund agreed' : 'Refund declined')
            setGone((old) => [...old, asking.row._id])
            setTimeout(() => void refresh(), 450)
          }}
        />
      )}
    </>
  )
}

/** Asks for a few words before a decision that affects somebody's money. */
export function Refuse({ title, text, label, action, required, run, onDone, onClose }: { title: string; text: string; label: string; action: string; required?: boolean; run: (words: string) => Promise<unknown>; onDone: () => void; onClose: () => void }) {
  const [words, setWords] = useState('')
  const [error, setError] = useState('')
  const send = useMutation({
    mutationFn: () => run(words.trim()),
    onSuccess: () => {
      onDone()
      onClose()
    },
    onError: (e) => setError(getApiErrorMessage(e, 'That didn’t go through. Try again.')),
  })
  return (
    <Modal isOpen onClose={onClose} title={title}>
      <form
        className={a.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (required && words.trim().length < 3) return setError('Write a few words first')
          setError('')
          send.mutate()
        }}
      >
        <p style={{ margin: 0 }}>{text}</p>
        <TextField label={label} rows={3} maxLength={500} value={words} error={error || undefined} onChange={(e) => setWords(e.target.value)} />
        <Button type="submit" size="lg" isLoading={send.isPending}>
          {action}
        </Button>
      </form>
    </Modal>
  )
}
