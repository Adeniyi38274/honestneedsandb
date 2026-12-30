'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import s from '@/components/account/account.module.css'
import { Field, Switch } from '@/components/account/Field'
import { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { apiClient } from '@/lib/api'

type Toggle = { enabled?: boolean }
interface Prefs {
  notifications_enabled?: boolean
  channels?: { email?: Toggle; in_app?: Toggle; push?: Toggle }
  prayer_notifications?: Record<string, Toggle>
  do_not_disturb?: Toggle & { start_time?: string; end_time?: string; timezone?: string }
  frequency_limits?: { max_daily_emails?: number; batching_window_minutes?: number }
}

const KEY = ['prayer', 'notifications', 'preferences']
const EVENTS: [string, string][] = [
  ['someone_prayed', 'Someone prays for you'],
  ['new_text_prayer', 'A written prayer'],
  ['new_voice_prayer', 'A voice prayer'],
  ['new_video_prayer', 'A video prayer'],
  ['prayer_milestone', 'You reach 100, 500 or 1,000 prayers'],
]

export default function NotificationsPage() {
  const prefs = useQuery({
    queryKey: KEY,
    queryFn: async () => (await apiClient.get<{ data?: Prefs }>('/prayers/notifications/preferences')).data.data ?? {},
  })
  return (
    <main className={s.main}>
      <div>
        <h1>Notifications</h1>
        <p className={s.lead}>Choose how you hear about prayers on your campaigns. Changes save as you make them.</p>
        {prefs.isPending && <PageLoader label="Loading your notifications" />}
        {prefs.isError && (
          <div className={s.stack}>
            <p className={s.problem} role="alert">
              We couldn’t load your notification settings.
            </p>
            <div>
              <Button isLoading={prefs.isFetching} onClick={() => prefs.refetch()}>
                Try again
              </Button>
            </div>
          </div>
        )}
      </div>
      {prefs.data && <Preferences saved={prefs.data} />}
    </main>
  )
}

function Preferences({ saved }: { saved: Prefs }) {
  const client = useQueryClient()
  const [prefs, setPrefs] = useState(saved)
  const save = useMutation({
    // One at a time, in order: each save sends everything, so the last must land last.
    scope: { id: 'notification-preferences' },
    mutationFn: (next: Prefs) => apiClient.put('/prayers/notifications/preferences', next),
    onSuccess: (_, next) => client.setQueryData(KEY, next),
    onError: () => setPrefs(client.getQueryData<Prefs>(KEY) ?? saved),
  })
  const change = (part: Partial<Prefs>) => {
    const next = { ...prefs, ...part }
    setPrefs(next)
    save.mutate(next)
  }

  const on = prefs.notifications_enabled ?? true
  const { channels = {}, prayer_notifications: events = {}, do_not_disturb: quiet = {}, frequency_limits: limits = {} } = prefs
  const channel = (name: 'email' | 'in_app' | 'push', enabled: boolean) => change({ channels: { ...channels, [name]: { ...channels[name], enabled } } })

  const setPush = async (enabled: boolean) => {
    // The browser has to agree first, or the switch would promise something that can't happen.
    if (enabled && (!('Notification' in window) || (await Notification.requestPermission()) !== 'granted')) {
      toast.info('Your browser is blocking notifications. Allow them for this site, then try again.')
      return
    }
    channel('push', enabled)
  }

  return (
    <>
      <section>
        <Switch label="Notifications" hint={on ? undefined : 'You won’t hear about prayers at all'} checked={on} onChange={(v) => change({ notifications_enabled: v })} />
      </section>
      {on && (
        <>
          <section>
            <h2>How to reach you</h2>
            <div style={{ marginTop: 14 }}>
              <Switch label="Email" checked={channels.email?.enabled ?? true} onChange={(v) => channel('email', v)} />
              <Switch label="In the app" checked={channels.in_app?.enabled ?? true} onChange={(v) => channel('in_app', v)} />
              <Switch label="On this device" hint="Your browser will ask you to allow it" checked={channels.push?.enabled ?? false} onChange={setPush} />
            </div>
          </section>
          <section>
            <h2>Tell me about</h2>
            <div style={{ marginTop: 14 }}>
              {EVENTS.map(([key, label]) => (
                <Switch key={key} label={label} checked={events[key]?.enabled ?? true} onChange={(enabled) => change({ prayer_notifications: { ...events, [key]: { ...events[key], enabled } } })} />
              ))}
            </div>
          </section>
          <section>
            <h2>Quiet hours</h2>
            <div style={{ marginTop: 14 }}>
              <Switch
                label="Pause at set hours"
                checked={quiet.enabled ?? false}
                onChange={(enabled) => change({ do_not_disturb: { ...quiet, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, enabled, start_time: quiet.start_time ?? '22:00', end_time: quiet.end_time ?? '08:00' } })}
              />
              {quiet.enabled && (
                <div className={s.pair} style={{ marginTop: 22 }}>
                  <Field label="From" type="time" defaultValue={quiet.start_time ?? '22:00'} onBlur={(e) => e.target.value && e.target.value !== quiet.start_time && change({ do_not_disturb: { ...quiet, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, start_time: e.target.value } })} />
                  <Field label="Until" type="time" defaultValue={quiet.end_time ?? '08:00'} onBlur={(e) => e.target.value && e.target.value !== quiet.end_time && change({ do_not_disturb: { ...quiet, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone, end_time: e.target.value } })} />
                </div>
              )}
              <div className={s.pair} style={{ marginTop: 32 }}>
                <Limit label="Most emails in a day" max={100} value={limits.max_daily_emails ?? 10} onSave={(n) => change({ frequency_limits: { ...limits, max_daily_emails: n } })} />
                <Limit label="Minutes to group them over" max={60} value={limits.batching_window_minutes ?? 5} onSave={(n) => change({ frequency_limits: { ...limits, batching_window_minutes: n } })} />
              </div>
            </div>
          </section>
        </>
      )}
    </>
  )
}

function Limit({ label, max, value, onSave }: { label: string; max: number; value: number; onSave: (n: number) => void }) {
  const [text, setText] = useState(String(value))
  const n = Number(text)
  const ok = Number.isInteger(n) && n >= 1 && n <= max
  return <Field label={label} inputMode="numeric" value={text} error={ok ? undefined : `Choose from 1 to ${max}`} onChange={(e) => setText(e.target.value.replace(/\D/g, ''))} onBlur={() => ok && n !== value && onSave(n)} />
}
