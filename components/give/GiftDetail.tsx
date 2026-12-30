'use client'

import { useState } from 'react'
import { toast } from 'react-toastify'
import { useDonation, useRequestRefund } from '@/api/hooks/useDonations'
import { TextField } from '@/components/account/Field'
import Receipt from '@/components/donation/Receipt'
import { Modal } from '@/components/Modal'
import { PageLoader } from '@/components/StatePage'
import { when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { GIFT_STATE, receiptLines, saveReceipt } from './gift'
import s from './give.module.css'

/** One gift: its paper receipt, where it has got to, and asking for it back. */
export default function GiftDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { data: d, isLoading, isError, refetch } = useDonation(id)
  const refund = useRequestRefund()
  const [asking, setAsking] = useState(false)
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async () => {
    if (!d) return
    setSaving(true)
    try {
      await saveReceipt(d)
    } catch {
      toast.error('We couldn’t make the file. Try again.')
    } finally {
      setSaving(false)
    }
  }
  const back = d?.refundRequest
  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Your gift"
      footer={
        d ? (
          <>
            <Button as="link" href={`/campaigns/${d.campaignId}`} variant="secondary" size="lg">
              See the campaign
            </Button>
            {d.status === 'verified' && (
              <Button size="lg" isLoading={saving} onClick={save}>
                Save a copy
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      <div className={s.sheet}>
        {isLoading && <PageLoader label="Finding this gift" />}
        {isError && (
          <div className={s.note}>
            <p>We couldn’t load this gift.</p>
            <Button variant="secondary" onClick={() => refetch()} style={{ marginTop: 14 }}>
              Try again
            </Button>
          </div>
        )}
        {d && (
          <>
            <Receipt className={s.paper} title={d.campaignTitle || 'A campaign'} lines={receiptLines(d)} seal={d.status === 'pending' ? undefined : GIFT_STATE[d.status]} />
            <div className={s.note}>
              <strong>{GIFT_STATE[d.status]}</strong>
              {d.status === 'pending' && 'The campaign’s owner still has to check their account and say it arrived. Until then it isn’t in their total.'}
              {d.status === 'verified' && `The campaign’s owner confirmed it${d.verifiedAt ? ` ${when(d.verifiedAt)}` : ''}.`}
              {d.status === 'rejected' && `The owner says this payment didn’t reach them.${d.statusReason ? ` They wrote: “${d.statusReason}”` : ''} If you did send it, contact us with your proof.`}
              {d.status === 'refunded' && 'This gift was given back and no longer counts toward the campaign.'}
            </div>
            {back ? (
              <div className={s.note}>
                <strong>{back.status === 'requested' ? 'You asked for this back' : back.status === 'approved' ? 'Your refund was agreed' : 'Your refund wasn’t agreed'}</strong>
                {back.status === 'requested' && `Sent ${when(back.requestedAt)}. The campaign’s owner decides.`}
                {back.status === 'approved' && 'The campaign’s owner sends the money back to you directly.'}
                {back.reason && <p>You wrote: “{back.reason}”</p>}
                {back.decisionNote && <p>They wrote: “{back.decisionNote}”</p>}
              </div>
            ) : (
              d.canRequestRefund &&
              (asking ? (
                <form
                  className={s.ask}
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (reason.trim()) refund.mutate({ donationId: d.transactionId, reason: reason.trim() }, { onSuccess: () => setAsking(false) })
                  }}
                >
                  <TextField label="Why would you like it back?" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} autoFocus required hint="The campaign’s owner will read this." />
                  <div className={s.row}>
                    <Button type="submit" isLoading={refund.isPending} disabled={!reason.trim()}>
                      Send request
                    </Button>
                    <Button type="button" variant="secondary" onClick={() => setAsking(false)}>
                      Not now
                    </Button>
                  </div>
                </form>
              ) : (
                <Button variant="secondary" onClick={() => setAsking(true)}>
                  Ask for this back
                </Button>
              ))
            )}
          </>
        )}
      </div>
    </Modal>
  )
}
