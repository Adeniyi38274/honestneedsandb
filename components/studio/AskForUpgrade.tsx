'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Megaphone, Send } from 'lucide-react'
import { toast } from 'react-toastify'
import a from '@/components/account/account.module.css'
import { TextField } from '@/components/account/Field'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { campaignUpgradeService } from '@/services/campaignUpgradeService'
import { cents, STATUS, useMine } from './data'

/** A creator asks the community to pay for sharing rewards on one of their campaigns. */
export default function AskForUpgrade() {
  const router = useRouter()
  const mine = useMine({ limit: 100 })
  const [picked, setPicked] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (mine.isLoading) return <PageLoader label="Finding your campaigns" />
  if (mine.isError)
    return (
      <StatePage sign={<Megaphone size={64} />} title="We couldn’t load your campaigns" actions={<Button size="lg" onClick={() => mine.refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const rows = (mine.data?.campaigns ?? []).filter((c) => c.type !== 'sharing' && c.status !== 'completed' && c.status !== 'rejected')
  if (rows.length === 0)
    return (
      <StatePage sign={<Megaphone size={64} />} title="No campaign to upgrade" actions={<Button as="link" href="/campaigns/new" size="xl" variant="gold">Start a campaign</Button>}>
        You can ask for an upgrade on any open campaign that doesn’t have sharing rewards yet.
      </StatePage>
    )
  const send = async () => {
    if (!picked) return setError('Choose a campaign first')
    setError('')
    setBusy(true)
    try {
      await campaignUpgradeService.createCommunityUpgradeRequest(picked, note.trim() || undefined)
      toast.success('Your request is posted')
      router.push('/upgrade-requests?tab=mine')
    } catch (e) {
      setError(getApiErrorMessage(e, 'Your request didn’t post. Try again.'))
      setBusy(false)
    }
  }
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <form
          noValidate
          style={{ maxWidth: 720 }}
          onSubmit={(e) => {
            e.preventDefault()
            void send()
          }}
        >
          <h1>Ask for an upgrade</h1>
          <p className={a.lead}>Sponsors can pay for sharing rewards, so people earn for spreading the word about your campaign. Tell them which one, and why.</p>
          <fieldset style={{ border: 0, margin: '36px 0 30px', padding: 0 }}>
            <legend className="sr-only">Which campaign?</legend>
            <div className={a.choices}>
              {rows.map((c) => (
                <label key={c.id} className={a.choice}>
                  <input type="radio" name="campaign" checked={picked === c.id} onChange={() => setPicked(c.id)} />
                  <span>
                    {c.title}
                    <small>
                      {STATUS[c.status] ?? c.status}, {cents(c.raised)} raised{c.goal > 0 && ` of ${cents(c.goal)}`}
                    </small>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <TextField label="Why now? (optional)" rows={4} maxLength={280} value={note} hint={`${280 - note.length} characters left`} onChange={(e) => setNote(e.target.value)} />
          {error && (
            <p className={a.problem} role="alert" style={{ marginTop: 20 }}>
              {error}
            </p>
          )}
          <div className={a.buttons} style={{ marginTop: 30 }}>
            <Button type="submit" size="xl" icon={Send} isLoading={busy}>
              Post my request
            </Button>
            <Button as="link" href="/upgrade-requests" size="xl" variant="secondary">
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
