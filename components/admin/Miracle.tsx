'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useActivateMiracleMode, useDeactivateMiracleMode, useMiracleCampaigns } from '@/api/hooks/useRewards'
import { useCampaigns } from '@/api/hooks/useCampaigns'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { timeOf } from './data'
import { Load, None, Top } from './parts'
import s from './admin.module.css'

/** Staff put an emergency in front of the whole community for a short time. */
export default function Miracle() {
  const on = useMiracleCampaigns(50)
  const stop = useDeactivateMiracleMode()
  const [typed, setTyped] = useState('')
  const [search, setSearch] = useState('')
  const [picked, setPicked] = useState<{ id: string; title: string } | null>(null)
  const ids = new Set(on.data?.map((c) => c._id))
  return (
    <>
      <Top title="Miracle Mode">For real emergencies only. We ask the whole community to help these campaigns first, for a short time.</Top>
      <div className={s.stack}>
        <section>
          <h2>On right now</h2>
          <Load from={on} what="these campaigns">
            {(list) =>
              list.length ? (
                <ul className={s.list}>
                  {list.map((c) => (
                    <li key={c._id} className={s.item}>
                      <div>
                        <h3>
                          <Link href={`/campaigns/${c._id}`} target="_blank">
                            {c.title}
                          </Link>
                        </h3>
                        <p className={s.meta}>
                          <span>{c.miracle_mode.expires_at ? `Until ${timeOf(c.miracle_mode.expires_at)}` : 'Until you turn it off'}</span>
                          {c.location?.city && <span>{c.location.city}</span>}
                        </p>
                        {c.miracle_mode.reason && <p className={s.words}>{c.miracle_mode.reason}</p>}
                      </div>
                      <div>
                        <Button size="sm" variant="secondary" isLoading={stop.isPending && stop.variables === c._id} onClick={() => stop.mutate(c._id)}>
                          Turn off
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <None>No campaign is in Miracle Mode.</None>
              )
            }
          </Load>
        </section>
        <section>
          <h2>Turn it on for a campaign</h2>
          <form
            className={s.form}
            style={{ maxWidth: 520, marginTop: 24 }}
            onSubmit={(e) => {
              e.preventDefault()
              setSearch(typed.trim())
            }}
          >
            <Field label="Find a campaign" type="search" placeholder="Words from its title" value={typed} onChange={(e) => setTyped(e.target.value)} />
            <Button type="submit" size="lg" style={{ justifySelf: 'start' }}>
              Find it
            </Button>
          </form>
          {search && <Results search={search} on={ids} onPick={setPicked} />}
        </section>
      </div>
      {picked && <TurnOn campaign={picked} onClose={() => setPicked(null)} />}
    </>
  )
}

function Results({ search, on, onPick }: { search: string; on: Set<string>; onPick: (c: { id: string; title: string }) => void }) {
  const found = useCampaigns(1, 10, { searchQuery: search })
  return (
    <Load from={found} what="campaigns">
      {({ campaigns }) =>
        campaigns.length ? (
          <ul className={s.list}>
            {campaigns.map((c) => {
              const id = String((c as { _id?: string })._id ?? c.id)
              return (
                <li key={id} className={s.item}>
                  <h3>{c.title}</h3>
                  <div>
                    {on.has(id) ? 'Already on' : <Button size="sm" onClick={() => onPick({ id, title: c.title })}>Choose</Button>}
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <None>No live campaign matches “{search}”.</None>
        )
      }
    </Load>
  )
}

function TurnOn({ campaign, onClose }: { campaign: { id: string; title: string }; onClose: () => void }) {
  const start = useActivateMiracleMode()
  const [reason, setReason] = useState('')
  const [hours, setHours] = useState('24')
  const [error, setError] = useState('')
  const go = () => {
    if (reason.trim().length < 5) return setError('Say what the emergency is')
    start.mutate({ campaignId: campaign.id, reason: reason.trim(), duration_hours: +hours }, { onSuccess: onClose })
  }
  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Turn on Miracle Mode"
      footer={
        <>
          <Button variant="secondary" size="lg" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="gold" size="lg" isLoading={start.isPending} onClick={go}>
            Turn it on
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <p style={{ margin: 0 }}>Everyone will see “{campaign.title}” marked as an emergency.</p>
        <TextField label="What’s the emergency?" hint="Everyone can read this" value={reason} error={error} maxLength={200} onChange={(e) => setReason(e.target.value)} rows={3} />
        <SelectField label="For how long?" value={hours} onChange={setHours} options={[['12', '12 hours'], ['24', '1 day'], ['48', '2 days'], ['72', '3 days'], ['168', '1 week']]} />
      </div>
    </Modal>
  )
}
