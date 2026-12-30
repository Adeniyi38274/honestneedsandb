'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { BarChart3, ChevronDown, Eye, FolderOpen, Flag, Pause, Pencil, Play, Plus, Rocket, Search, Send, Target, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { campaignService } from '@/api/services/campaignService'
import a from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { BoostModal } from '@/components/boost'
import { Modal } from '@/components/Modal'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { cents, plural, STATUS, useMine, type Mine } from './data'
import Photo from './Photo'
import s from './studio.module.css'

const FILTERS: [string, string][] = [
  ['', 'All'],
  ['active', 'Live'],
  ['draft', 'Drafts'],
  ['paused', 'Paused'],
  ['completed', 'Finished'],
]
type Act = 'publish' | 'pause' | 'resume' | 'finish' | 'delete'
const DO: Record<Act, (id: string) => Promise<unknown>> = {
  publish: (id) => campaignService.publishCampaign(id),
  pause: (id) => campaignService.pauseCampaign(id),
  resume: (id) => campaignService.unpauseCampaign(id),
  finish: (id) => campaignService.completeCampaign(id),
  delete: (id) => campaignService.deleteCampaign(id),
}
const DONE: Record<Act, string> = { publish: 'is live', pause: 'is paused', resume: 'is live again', finish: 'is finished', delete: 'is deleted' }
const FITS: Record<Act, string[]> = { publish: ['draft'], pause: ['active'], resume: ['paused'], finish: ['active', 'paused'], delete: ['draft', 'active', 'paused', 'completed', 'rejected'] }
const PER_PAGE = 12

export default function CampaignList() {
  const router = useRouter()
  const params = useSearchParams()
  const status = params.get('status') ?? ''
  const page = Math.max(1, Number(params.get('page')) || 1)
  const search = params.get('q') ?? ''
  const [typed, setTyped] = useState(search)
  const { data, isLoading, isError, isPlaceholderData, refetch } = useMine({ status, search, page, limit: PER_PAGE })
  const [picked, setPicked] = useState<string[]>([])
  const [asking, setAsking] = useState<{ act: 'finish' | 'delete'; on: Mine[] } | null>(null)
  const [raising, setRaising] = useState<Mine | null>(null)
  const [boosting, setBoosting] = useState<Mine | null>(null)
  const client = useQueryClient()

  const run = useMutation({
    // One at a time, so a failure says exactly which campaign it was.
    mutationFn: async ({ act, on }: { act: Act; on: Mine[] }) => {
      const failed: string[] = []
      let why: unknown
      for (const c of on) {
        try {
          await DO[act](c.id)
        } catch (e) {
          failed.push(c.title)
          why = e
        }
      }
      return { failed, why }
    },
    onSuccess: ({ failed, why }, { act, on }) => {
      void client.invalidateQueries({ queryKey: ['campaigns'] })
      setPicked([])
      setAsking(null)
      const worked = on.length - failed.length
      if (worked) toast.success(on.length === 1 ? `“${on[0].title}” ${DONE[act]}` : `${plural(worked, 'campaign')} changed`)
      if (failed.length) toast.error(`“${failed.join('”, “')}” didn’t change. ${getApiErrorMessage(why, 'Try again.')}`)
    },
  })
  const act = (what: Act, on: Mine[]) => (what === 'finish' || what === 'delete' ? setAsking({ act: what, on }) : run.mutate({ act: what, on }))
  const show = (next: Record<string, string>) => {
    const q = new URLSearchParams({ ...(status && { status }), ...(search && { q: search }), ...next })
    for (const [k, v] of [...q]) if (!v || (k === 'page' && v === '1')) q.delete(k)
    setPicked([])
    router.replace(`/dashboard/campaigns${q.size ? `?${q}` : ''}`, { scroll: false })
  }

  if (isLoading) return <PageLoader label="Finding your campaigns" />
  if (isError || !data)
    return (
      <StatePage sign={<FolderOpen size={64} />} title="We couldn’t load your campaigns" actions={<Button size="lg" onClick={() => refetch()}>Try again</Button>}>
        Check your connection, then try again.
      </StatePage>
    )
  const rows = data.campaigns
  const chosen = rows.filter((c) => picked.includes(c.id))
  const filtered = !!status || !!search

  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.headRow} style={{ padding: '16px 0 28px' }}>
          <h1>Your campaigns</h1>
          <Button as="link" href="/campaigns/new" size="xl" variant="gold" icon={Plus}>
            Start a campaign
          </Button>
        </header>

        <div className={s.tools}>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault()
              show({ q: typed.trim(), page: '1' })
            }}
          >
            <Field label="Search your campaigns" type="search" lead={<Search size={20} aria-hidden />} value={typed} onChange={(e) => setTyped(e.target.value)} onBlur={() => typed.trim() !== search && show({ q: typed.trim(), page: '1' })} />
          </form>
          <div className={s.pills} role="group" aria-label="Show">
            {FILTERS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={status === key} onClick={() => show({ status: key, page: '1' })}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {rows.length === 0 ? (
          <div className={s.nothing}>
            <h2>{filtered ? 'Nothing here' : 'You haven’t started one yet'}</h2>
            <p>{filtered ? 'No campaigns match that. Try another word, or show them all.' : 'It takes about ten minutes, and you can save it and come back.'}</p>
            {filtered && (
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  setTyped('')
                  show({ status: '', q: '', page: '1' })
                }}
              >
                Show all campaigns
              </Button>
            )}
          </div>
        ) : (
          <ul className={s.list} data-stale={isPlaceholderData || undefined}>
            {rows.map((c) => (
              <Item
                key={c.id}
                c={c}
                picked={picked.includes(c.id)}
                busy={run.isPending && !!run.variables?.on.some((x) => x.id === c.id)}
                onPick={() => setPicked(picked.includes(c.id) ? picked.filter((x) => x !== c.id) : [...picked, c.id])}
                onAct={(what) => act(what, [c])}
                onRaise={() => setRaising(c)}
                onBoost={() => setBoosting(c)}
              />
            ))}
          </ul>
        )}

        {data.pages > 1 && (
          <nav className={s.pages} aria-label="Pages">
            <Button variant="secondary" disabled={page <= 1} onClick={() => show({ page: String(page - 1) })}>
              Back
            </Button>
            <span>
              Page {page} of {data.pages}
            </span>
            <Button variant="secondary" disabled={page >= data.pages} onClick={() => show({ page: String(page + 1) })}>
              Next
            </Button>
          </nav>
        )}
      </div>

      {chosen.length > 0 && (
        <div className={s.batch} data-action-bar="" role="region" aria-label="Change several campaigns">
          <strong>{plural(chosen.length, 'campaign')}</strong>
          {(['publish', 'pause', 'resume', 'finish', 'delete'] as Act[])
            .filter((x) => chosen.every((c) => FITS[x].includes(c.status) && !(x === 'delete' && c.gifts > 0)))
            .map((x) => (
              <button key={x} type="button" disabled={run.isPending} onClick={() => act(x, chosen)}>
                {{ publish: 'Publish', pause: 'Pause', resume: 'Start again', finish: 'Finish', delete: 'Delete' }[x]}
              </button>
            ))}
          <button type="button" onClick={() => setPicked([])}>
            Clear
          </button>
        </div>
      )}

      {asking && (
        <Modal
          isOpen
          onClose={() => setAsking(null)}
          title={asking.act === 'delete' ? `Delete ${asking.on.length === 1 ? 'this campaign' : plural(asking.on.length, 'campaign')}?` : `Finish ${asking.on.length === 1 ? 'this campaign' : plural(asking.on.length, 'campaign')}?`}
          footer={
            <>
              <Button variant="secondary" size="lg" onClick={() => setAsking(null)}>
                Keep {asking.on.length === 1 ? 'it' : 'them'}
              </Button>
              <Button variant={asking.act === 'delete' ? 'danger' : 'primary'} size="lg" isLoading={run.isPending} onClick={() => run.mutate(asking)}>
                {asking.act === 'delete' ? 'Delete' : 'Finish'}
              </Button>
            </>
          }
        >
          <p style={{ margin: 0 }}>{asking.act === 'delete' ? 'This can’t be undone:' : 'It will stop taking donations and can’t be started again:'}</p>
          <ul className={s.names}>
            {asking.on.map((c) => (
              <li key={c.id}>
                {c.title}
                {c.raised > 0 && <small>{cents(c.raised)} raised</small>}
              </li>
            ))}
          </ul>
        </Modal>
      )}
      {raising && <RaiseGoal c={raising} onClose={() => setRaising(null)} />}
      {boosting && <BoostModal isOpen campaignId={boosting.id} campaignTitle={boosting.title} onClose={() => setBoosting(null)} />}
    </div>
  )
}

function Item({ c, picked, busy, onPick, onAct, onRaise, onBoost }: { c: Mine; picked: boolean; busy: boolean; onPick: () => void; onAct: (act: Act) => void; onRaise: () => void; onBoost: () => void }) {
  const [open, setOpen] = useState(false)
  const part = c.goal ? Math.min(1, c.raised / c.goal) : c.shareGoal ? Math.min(1, c.shares / c.shareGoal) : 0
  const live = c.status === 'active'
  return (
    <li data-rise="" data-picked={picked || undefined}>
      <div className={s.item}>
        <label className={s.pick}>
          <input type="checkbox" checked={picked} onChange={onPick} />
          <span className="sr-only">Choose {c.title}</span>
        </label>
        <Link href={`/campaigns/${c.id}`} className={s.itemPhoto} tabIndex={-1} aria-hidden="true">
          <Photo src={c.photo} title={c.title} />
        </Link>
        <div className={s.itemMain}>
          <p className={s.status} data-status={c.status}>
            {STATUS[c.status] ?? c.status}
          </p>
          <h2>
            <Link href={`/campaigns/${c.id}`}>{c.title}</Link>
          </h2>
          <div className={a.bar}>
            <i style={{ '--to': `${part * 100}%` } as React.CSSProperties} />
          </div>
          <p>{c.goal ? `${cents(c.raised)} of ${cents(c.goal)}` : c.shareGoal ? `${c.shares} of ${plural(c.shareGoal, 'share')}` : `${cents(c.raised)} raised`}</p>
        </div>
        <div className={s.itemActions}>
          {c.status === 'draft' && (
            <Button icon={Send} isLoading={busy} onClick={() => onAct('publish')}>
              Publish
            </Button>
          )}
          {c.status === 'paused' && (
            <Button icon={Play} isLoading={busy} onClick={() => onAct('resume')}>
              Start again
            </Button>
          )}
          {live && (
            <Button as="link" href={`/campaigns/${c.id}/analytics`} icon={BarChart3}>
              Results
            </Button>
          )}
          <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)} icon={ChevronDown}>
            More
          </Button>
        </div>
      </div>
      {open && (
        <div className={s.more}>
          <Link href={`/campaigns/${c.id}`}>
            <Eye aria-hidden /> View
          </Link>
          <Link href={`/dashboard/campaigns/${c.id}/edit`}>
            <Pencil aria-hidden /> Edit
          </Link>
          {!live && (
            <Link href={`/campaigns/${c.id}/analytics`}>
              <BarChart3 aria-hidden /> Results
            </Link>
          )}
          {live && (
            <>
              <button type="button" onClick={onBoost}>
                <Rocket aria-hidden /> Boost
              </button>
              <button type="button" disabled={busy} onClick={() => onAct('pause')}>
                <Pause aria-hidden /> Pause
              </button>
            </>
          )}
          {(live || c.status === 'paused') && c.goal > 0 && (
            <button type="button" onClick={onRaise}>
              <Target aria-hidden /> Raise the goal
            </button>
          )}
          {(live || c.status === 'paused') && (
            <button type="button" onClick={() => onAct('finish')}>
              <Flag aria-hidden /> Finish
            </button>
          )}
          {c.gifts === 0 && (
            <button type="button" data-danger="" onClick={() => onAct('delete')}>
              <Trash2 aria-hidden /> Delete
            </button>
          )}
        </div>
      )}
    </li>
  )
}

function RaiseGoal({ c, onClose }: { c: Mine; onClose: () => void }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const client = useQueryClient()
  const goal = Math.round(Number(text.replace(/[$,\s]/g, '')) * 100) || 0
  const save = useMutation({
    mutationFn: () => campaignService.increaseGoal(c.id, goal),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['campaigns'] })
      toast.success(`The goal is now ${cents(goal)}`)
      onClose()
    },
    onError: (e) => setError(getApiErrorMessage(e, 'The goal didn’t change. Try again.')),
  })
  return (
    <Modal isOpen onClose={onClose} title="Raise the goal">
      <form
        className={a.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (goal <= c.goal) return setError(`Enter more than ${cents(c.goal)}, the goal now`)
          if (goal > 100_000_000) return setError('The largest goal is $1,000,000')
          setError('')
          save.mutate()
        }}
      >
        <p style={{ margin: 0 }}>
          “{c.title}” has raised {cents(c.raised)} of {cents(c.goal)}. You can raise the goal, but not lower it.
        </p>
        <Field label="New goal" lead="$" inputMode="decimal" autoComplete="off" value={text} error={error || undefined} onChange={(e) => setText(e.target.value)} />
        <Button type="submit" size="lg" isLoading={save.isPending}>
          Raise the goal
        </Button>
      </form>
    </Modal>
  )
}
