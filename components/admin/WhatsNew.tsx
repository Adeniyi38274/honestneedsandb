'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAdminDo, useSpotlights } from '@/api/hooks/useAdmin'
import { adminService, type StaffSpotlight } from '@/api/services/adminService'
import { Field, SelectField, Switch, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { useMay } from './nav'
import { Load, None, State, Top } from './parts'
import s from './admin.module.css'

const ICONS: [string, string][] = [
  ['Sparkles', 'Sparkles'], ['Rocket', 'Rocket'], ['HandHeart', 'Hand with a heart'], ['HeartHandshake', 'Handshake'], ['TrendingUp', 'Rising line'], ['ArrowUpCircle', 'Arrow up'],
  ['Gift', 'Gift'], ['Siren', 'Siren'], ['MessageSquare', 'Speech bubble'], ['ShieldCheck', 'Shield'], ['BadgeCheck', 'Badge'], ['Globe', 'Globe'],
]
const DAY = 86_400_000
const isNew = (x: StaffSpotlight) => !!x.is_new_until && new Date(x.is_new_until) > new Date()
/** A short name for the server, made from the title once and never changed. */
const keyOf = (title: string) => `${title.toLowerCase().replace(/[^a-z\d]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'item'}-${Date.now().toString(36)}`

/** The list on the "What you can do here" page. */
export default function WhatsNew() {
  const found = useSpotlights()
  const act = useMay()('marketing:send')
  const run = useAdminDo()
  const [editing, setEditing] = useState<StaffSpotlight | 'new' | null>(null)
  return (
    <>
      <Top title="What’s new page">
        What people see on <Link href="/whats-new" target="_blank">What you can do here</Link>. Until something is showing, the page lists the main things people use the site for.
      </Top>
      {act && (
        <Button size="lg" onClick={() => setEditing('new')} style={{ marginBottom: 34 }}>
          Add something
        </Button>
      )}
      <Load from={found} what="this list">
        {(items) =>
          items.length ? (
            <ul className={s.list}>
              {items.map((x) => (
                <li key={x._id} className={s.item}>
                  <div>
                    <h3>{x.title}</h3>
                    <p className={s.meta}>
                      <span>{x.href}</span>
                      {isNew(x) && <span>Marked as new</span>}
                    </p>
                    <p className={s.words}>{x.subtitle}</p>
                  </div>
                  <State as={x.active ? ['Showing', 'good'] : ['Hidden', '']} />
                  {act && (
                    <div className={s.acts}>
                      <Button size="sm" onClick={() => setEditing(x)}>
                        Change
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => run(() => adminService.saveSpotlight(x.key, { active: !x.active }), x.active ? 'Hidden' : 'Showing')}>
                        {x.active ? 'Hide' : 'Show it'}
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <None>You haven’t added anything yet.</None>
          )
        }
      </Load>
      {editing && <Editor of={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  )
}

function Editor({ of, onClose }: { of: StaffSpotlight | null; onClose: () => void }) {
  const run = useAdminDo()
  const [title, setTitle] = useState(of?.title ?? '')
  const [subtitle, setSubtitle] = useState(of?.subtitle ?? '')
  const [href, setHref] = useState(of?.href ?? '')
  const [cta, setCta] = useState(of?.cta_label ?? 'Try it')
  const [icon, setIcon] = useState(of?.icon ?? 'Sparkles')
  const [fresh, setFresh] = useState(of ? isNew(of) : true)
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const errors = {
    title: title.trim() ? '' : 'Write a title',
    subtitle: subtitle.trim() ? '' : 'Write a line about it',
    href: /^(\/(?!\/)|https?:\/\/)\S*$/.test(href.trim()) ? '' : 'Start with / for a page here, or https:// for another site',
    cta: cta.trim() ? '' : 'Write what the button says',
  }
  const go = async () => {
    setTried(true)
    if (Object.values(errors).some(Boolean)) return
    setBusy(true)
    const saved = await run(
      () =>
        adminService.saveSpotlight(of?.key ?? keyOf(title), {
          title: title.trim(),
          subtitle: subtitle.trim(),
          href: href.trim(),
          cta_label: cta.trim(),
          icon,
          is_new_until: !fresh ? null : of && isNew(of) ? of.is_new_until : new Date(Date.now() + 30 * DAY).toISOString(),
        }),
      of ? 'Saved' : 'Added'
    )
    if (saved) onClose()
    else setBusy(false)
  }
  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={of ? 'Change this' : 'Add something'}
      footer={
        <>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" isLoading={busy} onClick={go}>
            {of ? 'Save' : 'Add it'}
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <Field label="Title" maxLength={80} value={title} error={tried ? errors.title : ''} onChange={(e) => setTitle(e.target.value)} />
        <TextField label="What it does" rows={3} maxLength={200} value={subtitle} error={tried ? errors.subtitle : ''} onChange={(e) => setSubtitle(e.target.value)} />
        <Field label="Where it goes" placeholder="/campaigns/new" autoCapitalize="none" maxLength={500} value={href} error={tried ? errors.href : ''} onChange={(e) => setHref(e.target.value)} />
        <Field label="What the button says" maxLength={40} value={cta} error={tried ? errors.cta : ''} onChange={(e) => setCta(e.target.value)} />
        <SelectField label="Picture" value={icon} onChange={setIcon} options={ICONS} />
        <Switch label="Mark it as new" hint="For 30 days" checked={fresh} onChange={setFresh} />
      </div>
    </Modal>
  )
}
