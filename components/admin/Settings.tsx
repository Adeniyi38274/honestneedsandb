'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useAdminConfig, useAdminDo } from '@/api/hooks/useAdmin'
import { adminService, type SiteSettings } from '@/api/services/adminService'
import { Field, SelectField } from '@/components/account/Field'
import { Button } from '@/components/ui/Button'
import { useMay } from './nav'
import { Load, Pairs, Top } from './parts'
import s from './admin.module.css'

/** Everything staff can change about how the site behaves. */
export default function Settings() {
  const found = useAdminConfig()
  const act = useMay()('config:manage')
  return (
    <>
      <Top title="Settings">These change the site for everyone as soon as you save.</Top>
      <Load from={found} what="settings">
        {(all) => (
          <div className={s.stack}>
            <Rules key={JSON.stringify(all.moderation_rules)} value={all.moderation_rules} act={act} />
            <Links key={JSON.stringify(all.external_links)} value={all.external_links} act={act} />
            <section>
              <h2>Fees</h2>
              <p style={{ margin: '14px 0 20px' }}>These are set on the server, so nobody can change them here by mistake.</p>
              <Pairs rows={([['donation', 'Donations'], ['share_budget', 'Sharing rewards'], ['withdrawal', 'Withdrawals']] as const).map(([key, name]) => [name, all.fees[key] ? `${+(all.fees[key] * 100).toFixed(2)}%` : 'No fee'])} />
            </section>
          </div>
        )}
      </Load>
    </>
  )
}

function useSave(key: string) {
  const run = useAdminDo()
  const [busy, setBusy] = useState(false)
  const save = async (value: unknown) => {
    setBusy(true)
    await run(() => adminService.updateConfig(key, value), 'Settings saved')
    setBusy(false)
  }
  return { busy, save }
}

const RULES: [string, string][] = [
  ['campaign_report_flag_threshold', 'Reports before a campaign is flagged for staff'],
  ['comment_report_flag_threshold', 'Reports before a comment is flagged for staff'],
  ['comment_report_hide_threshold', 'Reports before a comment is hidden by itself'],
]
const whole = (text: string) => /^\d{1,3}$/.test(text.trim()) && +text >= 1 && +text <= 100

function Rules({ value, act }: { value: SiteSettings['moderation_rules']; act: boolean }) {
  const [draft, setDraft] = useState<Record<string, string>>(() => Object.fromEntries(RULES.map(([key]) => [key, String(value[key])])))
  const { busy, save } = useSave('moderation_rules')
  const [, flag, hide] = RULES.map(([key]) => draft[key])
  const order = whole(flag) && whole(hide) && +hide < +flag
  const changed = RULES.some(([key]) => draft[key] !== String(value[key]))
  return (
    <section>
      <h2>When people report something</h2>
      <div className={s.form} style={{ marginTop: 26, maxWidth: 560 }}>
        {RULES.map(([key, label], i) => (
          <Field
            key={key}
            label={label}
            inputMode="numeric"
            disabled={!act}
            value={draft[key]}
            error={!whole(draft[key]) ? 'Use a whole number from 1 to 100' : i === 2 && order ? 'This can’t be fewer than it takes to flag one' : ''}
            onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
          />
        ))}
        {act && (
          <Button size="lg" isLoading={busy} disabled={!changed || order || !RULES.every(([key]) => whole(draft[key]))} style={{ justifySelf: 'start' }} onClick={() => save(Object.fromEntries(RULES.map(([key]) => [key, +draft[key]])))}>
            Save
          </Button>
        )}
      </div>
    </section>
  )
}

const SITES: [string, string][] = [['facebook', 'Facebook'], ['instagram', 'Instagram'], ['x', 'X'], ['linkedin', 'LinkedIn'], ['tiktok', 'TikTok'], ['youtube', 'YouTube']]
const isLink = (text: string) => /^https?:\/\/[^\s/]+\.[^\s]+$/.test(text.trim())

function Links({ value, act }: { value: SiteSettings['external_links']; act: boolean }) {
  const [social, setSocial] = useState(value.social)
  const [programs, setPrograms] = useState(value.programs)
  const [tried, setTried] = useState(false)
  const { busy, save } = useSave('external_links')
  const changed = JSON.stringify({ social, programs }) !== JSON.stringify({ social: value.social, programs: value.programs })
  const fine = [...social, ...programs].every((x) => isLink(x.url)) && programs.every((x) => x.label.trim())
  const wrong = (url: string) => (tried && !isLink(url) ? 'Use a full address that starts with https://' : '')
  const put = <T,>(list: T[], i: number, part: Partial<T>) => list.map((x, k) => (k === i ? { ...x, ...part } : x))
  const drop = <T,>(list: T[], i: number) => list.filter((_, k) => k !== i)
  if (!act) {
    return (
      <section>
        <h2>Links at the bottom of the site</h2>
        <Pairs rows={[...social.map((x): [string, string] => [SITES.find(([k]) => k === x.platform)?.[1] ?? x.platform, x.url]), ...programs.map((x): [string, string] => [x.label, x.url])]} />
        {!social.length && !programs.length && <p>None yet.</p>}
      </section>
    )
  }
  return (
    <section>
      <h2>Links at the bottom of the site</h2>
      <div className={s.form} style={{ marginTop: 26, maxWidth: 680 }}>
        {social.map((x, i) => (
          <fieldset key={i}>
            <SelectField label="Social site" value={x.platform} onChange={(platform) => setSocial(put(social, i, { platform }))} options={SITES} />
            <Field label="Address" type="url" placeholder="https://" value={x.url} error={wrong(x.url)} onChange={(e) => setSocial(put(social, i, { url: e.target.value }))} />
            <Button size="sm" variant="secondary" style={{ justifySelf: 'start' }} onClick={() => setSocial(drop(social, i))}>
              Take it out
            </Button>
          </fieldset>
        ))}
        {programs.map((x, i) => (
          <fieldset key={i}>
            <Field label="Program name" maxLength={60} value={x.label} error={tried && !x.label.trim() ? 'Give it a name' : ''} onChange={(e) => setPrograms(put(programs, i, { label: e.target.value }))} />
            <Field label="Address" type="url" placeholder="https://" value={x.url} error={wrong(x.url)} onChange={(e) => setPrograms(put(programs, i, { url: e.target.value }))} />
            <Button size="sm" variant="secondary" style={{ justifySelf: 'start' }} onClick={() => setPrograms(drop(programs, i))}>
              Take it out
            </Button>
          </fieldset>
        ))}
        <div className={s.acts} style={{ margin: 0 }}>
          {social.length < 10 && (
            <Button variant="secondary" icon={Plus} onClick={() => setSocial([...social, { platform: SITES.find(([k]) => !social.some((x) => x.platform === k))?.[0] ?? 'facebook', url: '' }])}>
              Social site
            </Button>
          )}
          {programs.length < 10 && (
            <Button variant="secondary" icon={Plus} onClick={() => setPrograms([...programs, { label: '', url: '' }])}>
              Program
            </Button>
          )}
        </div>
        {changed && (
          <Button size="lg" isLoading={busy} style={{ justifySelf: 'start' }} onClick={() => (setTried(true), fine && void save({ social, programs }))}>
            Save
          </Button>
        )}
      </div>
    </section>
  )
}
