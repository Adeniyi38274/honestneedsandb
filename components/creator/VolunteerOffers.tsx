'use client'

import { useState } from 'react'
import {
  useAcceptVolunteerOffer,
  useCampaignVolunteerOffers,
  useCompleteVolunteerOffer,
  useDeclineVolunteerOffer,
} from '@/api/hooks/useVolunteer'
import type { VolunteerOffer, VolunteerStatus } from '@/api/services/volunteerService'
import { Button } from '@/components/ui/Button'
import { MessageButton } from '@/features/messaging/components/MessageButton'
import { timeAgo } from '@/utils/timeAgo'
import s from '@/components/campaign/detail.module.css'

const STATUSES: [VolunteerStatus, string][] = [
  ['pending', 'New'],
  ['accepted', 'Accepted'],
  ['completed', 'Done'],
  ['declined', 'Declined'],
  ['expired', 'Ran out'],
]

const day = (iso?: string) => {
  const d = iso ? new Date(iso) : null
  return d && !isNaN(d.getTime()) ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : ''
}

type Step = 'accept' | 'decline' | 'complete'
const STEPS: Record<Step, { ask: string; button: string }> = {
  accept: { ask: 'Send them a message (optional)', button: 'Accept offer' },
  decline: { ask: 'Tell them why (optional)', button: 'Decline offer' },
  complete: { ask: 'Note to yourself (optional)', button: 'Mark as done' },
}

function OfferItem({ offer }: { offer: VolunteerOffer }) {
  const [step, setStep] = useState<Step | null>(null)
  const [note, setNote] = useState('')
  const [hours, setHours] = useState(String(offer.estimatedHours ?? 1))
  const accept = useAcceptVolunteerOffer()
  const decline = useDeclineVolunteerOffer()
  const complete = useCompleteVolunteerOffer()
  const busy = accept.isPending || decline.isPending || complete.isPending

  const finish = () => {
    setStep(null)
    setNote('')
  }
  const confirmStep = () => {
    const notes = note.trim() || undefined
    if (step === 'accept') accept.mutate({ offerId: offer.id, notes }, { onSuccess: finish })
    if (step === 'complete') complete.mutate({ offerId: offer.id, notes, hours: Number(hours) || 0 }, { onSuccess: finish })
    if (step === 'decline') decline.mutate({ offerId: offer.id, declineReason: notes ?? '' }, { onSuccess: finish })
  }

  const contact = offer.contact_details as { email?: string; phone?: string } | undefined
  const email = offer.contactEmail || contact?.email
  const phone = offer.contactPhone || contact?.phone
  const from = day(offer.availability?.startDate)
  const to = day(offer.availability?.endDate)
  const weekly = offer.availability?.hoursPerWeek
  // The offer form promises contact details are shared only once accepted.
  const showContact = offer.status === 'accepted' || offer.status === 'completed'

  return (
    <li>
      <h4>{offer.title}</h4>
      <small>
        {offer.volunteerName || 'A volunteer'}
        {offer.createdAt && `, ${timeAgo(offer.createdAt).toLowerCase()}`}
      </small>
      {offer.description && <p className={s.prose}>{offer.description}</p>}
      <dl>
        {offer.skillsOffered?.length > 0 && (
          <div>
            <dt>Skills</dt>
            <dd>
              {offer.skillsOffered
                .map((x) => (x.yearsOfExperience ? `${x.name} (${x.yearsOfExperience} years)` : x.name))
                .join(', ')}
            </dd>
          </div>
        )}
        {(from || !!weekly) && (
          <div>
            <dt>Available</dt>
            <dd>{[from && to ? `${from} to ${to}` : from, weekly ? `${weekly} hours a week` : ''].filter(Boolean).join(', ')}</dd>
          </div>
        )}
        {showContact && (email || phone) && (
          <div>
            <dt>Contact</dt>
            <dd>
              {email && <a href={`mailto:${email}`}>{email}</a>} {phone && <a href={`tel:${phone}`}>{phone}</a>}
            </dd>
          </div>
        )}
        {offer.status === 'completed' && !!offer.actualHours && (
          <div>
            <dt>Time given</dt>
            <dd>{offer.actualHours} {offer.actualHours === 1 ? 'hour' : 'hours'}</dd>
          </div>
        )}
        {offer.notes && offer.notes !== 'Marked as done' && (
          <div>
            <dt>Your note</dt>
            <dd>{offer.notes}</dd>
          </div>
        )}
        {offer.status === 'declined' && offer.declineReason && offer.declineReason !== 'Not specified' && (
          <div>
            <dt>Reason given</dt>
            <dd>{offer.declineReason}</dd>
          </div>
        )}
      </dl>

      {step ? (
        <div className={s.form}>
          {step === 'complete' && (
            <label>
              How many hours did they give?
              <span className={s.hint}>These count toward their volunteer level.</span>
              <input type="number" inputMode="decimal" min={0} max={300} step={0.5} value={hours} disabled={busy} onChange={(e) => setHours(e.target.value)} />
            </label>
          )}
          <label>
            {STEPS[step].ask}
            <textarea rows={3} maxLength={500} value={note} disabled={busy} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className={s.row}>
            <Button size="sm" variant={step === 'decline' ? 'danger' : 'primary'} isLoading={busy} onClick={confirmStep}>
              {STEPS[step].button}
            </Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={finish}>
              Back
            </Button>
          </div>
        </div>
      ) : (
        <div className={s.row}>
          {offer.status === 'pending' && (
            <>
              <Button size="sm" onClick={() => setStep('accept')}>
                Accept
              </Button>
              <Button size="sm" variant="outline" onClick={() => setStep('decline')}>
                Decline
              </Button>
            </>
          )}
          {offer.status === 'accepted' && (
            <>
              <Button size="sm" onClick={() => setStep('complete')}>
                Mark as done
              </Button>
              <MessageButton
                recipientId={offer.volunteerId}
                recipientName={offer.volunteerName}
                contextType="volunteer"
                campaignId={offer.campaignId}
                subject={offer.title}
                label="Message"
                variant="outline"
                size="sm"
              />
            </>
          )}
        </div>
      )}
    </li>
  )
}

interface VolunteerOffersProps {
  campaignId: string
  /** Shows every status with tabs. Otherwise only new offers. */
  expandedView?: boolean
}

/** For the organizer: people who have offered their time or skills. */
export function VolunteerOffers({ campaignId, expandedView = false }: VolunteerOffersProps) {
  const [tab, setTab] = useState<VolunteerStatus>('pending')
  const { data: offers = [], isLoading, error, refetch } = useCampaignVolunteerOffers(campaignId, expandedView ? undefined : 'pending')
  const shown = offers.filter((o) => o.status === tab)

  return (
    <div className={s.offers}>
      <h3>Offers of help</h3>
      {isLoading ? (
        <div className={s.waiting} aria-label="Loading offers" />
      ) : error ? (
        <div className={s.row}>
          <p>Offers couldn’t be loaded.</p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : offers.length === 0 ? (
        <p>Nobody has offered yet. When someone does, you can read, accept or decline it here.</p>
      ) : (
        <>
          {expandedView && (
            <div className={s.segments} role="radiogroup" aria-label="Show offers">
              {STATUSES.map(([id, name]) => (
                <label key={id}>
                  <input type="radio" name="offer-status" checked={tab === id} onChange={() => setTab(id)} />
                  <span>
                    {name} {offers.filter((o) => o.status === id).length || ''}
                  </span>
                </label>
              ))}
            </div>
          )}
          {shown.length ? (
            <ul>
              {shown.map((o) => (
                <OfferItem key={o.id} offer={o} />
              ))}
            </ul>
          ) : (
            <p>None here at the moment.</p>
          )}
        </>
      )}
    </div>
  )
}
