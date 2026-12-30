'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAdminRefresh } from '@/api/hooks/useAdmin'
import { SelectField, TextField } from '@/components/account/Field'
import { Button } from '@/components/ui/Button'
import { apiClient } from '@/lib/api'
import { words } from './data'
import { useMay } from './nav'
import { Ask, Load, None, State, Top, type Question } from './parts'
import s from './admin.module.css'

interface Flag {
  name: string
  type: 'boolean' | 'mode' | 'scoped'
  modes: string[] | null
  label: string
  description: string
  default: unknown
  value: unknown
  overridden: boolean
}
const say = (x: unknown) => (typeof x === 'boolean' ? (x ? 'On' : 'Off') : typeof x === 'string' ? words(x) : 'Custom')

export default function Features() {
  const found = useQuery({ queryKey: ['admin', 'feature-flags'], queryFn: async () => (await apiClient.get<{ data: { flags: Flag[] } }>('/admin/feature-flags')).data.data.flags })
  const [q, setQ] = useState<Question | null>(null)
  const refresh = useAdminRefresh()
  const act = useMay()('config:manage')
  const url = (f: Flag) => `/admin/feature-flags/${encodeURIComponent(f.name)}`
  const change = (f: Flag, value: unknown) =>
    setQ({
      title: typeof value === 'boolean' ? `Turn ${value ? 'on' : 'off'} “${f.label}”?` : `Change “${f.label}”?`,
      text: typeof value === 'string' ? `From “${say(f.value)}” to “${say(value)}”, for everyone, straight away.` : 'This changes the site for everyone, straight away.',
      action: typeof value === 'boolean' ? (value ? 'Turn on' : 'Turn off') : 'Change it',
      done: 'Changed',
      run: () => apiClient.post(url(f), { value }).then(refresh),
    })
  return (
    <>
      <Top title="Features">Turn parts of the site on or off.</Top>
      <Load from={found} what="features">
        {(flags) =>
          flags.length ? (
            <ul className={s.list}>
              {flags.map((f) => (
                <li key={f.name + JSON.stringify(f.value)} className={s.item}>
                  <div>
                    <h3>{f.label}</h3>
                    {f.description && <p>{f.description}</p>}
                    <p className={s.meta}>Normally {say(f.default).toLowerCase()}</p>
                  </div>
                  <State as={[say(f.value), f.value === true ? 'good' : f.value === false ? '' : 'wait']} />
                  {act && <div className={s.acts}>
                    {f.type === 'boolean' && (
                      <Button size="sm" variant={f.value ? 'secondary' : 'primary'} onClick={() => change(f, !f.value)}>
                        Turn {f.value ? 'off' : 'on'}
                      </Button>
                    )}
                    {f.type === 'mode' && f.modes && (
                      <div style={{ width: 280 }}>
                        <SelectField label="Setting" value={String(f.value)} onChange={(v) => v !== f.value && change(f, v)} options={f.modes.map((m) => [m, words(m)])} />
                      </div>
                    )}
                    {f.type === 'scoped' && <Scoped f={f} save={(v) => change(f, v)} />}
                    {f.overridden && (
                      <Button size="sm" variant="secondary" style={{ alignSelf: 'end' }} onClick={() => setQ({ title: `Put “${f.label}” back to normal?`, text: `It goes back to “${say(f.default)}”.`, action: 'Put it back', done: 'Back to normal', run: () => apiClient.delete(url(f)).then(refresh) })}>
                        Back to normal
                      </Button>
                    )}
                  </div>}
                </li>
              ))}
            </ul>
          ) : (
            <None>There’s nothing to turn on or off yet.</None>
          )
        }
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}

/** Some features carry their own rules, which only make sense as data. */
function Scoped({ f, save }: { f: Flag; save: (v: unknown) => void }) {
  const [text, setText] = useState(JSON.stringify(f.value, null, 2))
  const [error, setError] = useState('')
  return (
    <details className={s.more} style={{ width: '100%', margin: 0 }}>
      <summary>Change its rules</summary>
      <div className={s.form} style={{ marginTop: 12 }}>
        <TextField label="Rules" className={s.code} rows={8} spellCheck={false} value={text} error={error} hint="Written as JSON" onChange={(e) => (setText(e.target.value), setError(''))} />
        <Button
          style={{ justifySelf: 'start' }}
          onClick={() => {
            try {
              save(JSON.parse(text))
            } catch {
              setError('This isn’t valid JSON')
            }
          }}
        >
          Save rules
        </Button>
      </div>
    </details>
  )
}
