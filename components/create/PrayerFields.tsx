'use client'

import a from '@/components/account/account.module.css'
import { Field, Switch, TextField } from '@/components/account/Field'
import type { CampaignPrayerConfig } from '@/utils/prayerValidationSchemas'

type Setting = keyof CampaignPrayerConfig['settings']
const KINDS: [Setting, string][] = [
  ['allow_text_prayers', 'Written prayers'],
  ['allow_voice_prayers', 'Voice prayers'],
  ['allow_video_prayers', 'Video prayers'],
]
const RULES: [Setting, string, string][] = [
  ['prayers_public', 'Show prayers on the page', 'Turn this off to keep them between you and the person praying'],
  ['show_prayer_count', 'Show how many people prayed', 'A running total on your campaign'],
  ['anonymous_prayers', 'Allow prayers without a name', 'Some people would rather stay private'],
  ['require_approval', 'Check prayers before they show', 'You approve each one first'],
]

/** Used when a campaign is set up, and again when it's edited. */
export default function PrayerFields({ value, onChange, disabled }: { value: CampaignPrayerConfig; onChange: (v: CampaignPrayerConfig) => void; disabled?: boolean }) {
  const set = (patch: Partial<CampaignPrayerConfig>) => onChange({ ...value, ...patch })
  const flip = (key: Setting) => (on: boolean) => set({ settings: { ...value.settings, [key]: on } })
  return (
    <>
      <div>
        <Switch label="Let people pray for this campaign" checked={value.enabled} disabled={disabled} onChange={(enabled) => set({ enabled })} />
      </div>
      {value.enabled && (
        <>
          <Field label="Heading" maxLength={100} value={value.title ?? ''} disabled={disabled} onChange={(e) => set({ title: e.target.value })} />
          <TextField label="What should people pray for?" rows={3} maxLength={500} value={value.description ?? ''} disabled={disabled} hint={`${(value.description ?? '').length} of 500 characters`} onChange={(e) => set({ description: e.target.value })} />
          <Field
            label="How many prayers would you like?"
            inputMode="numeric"
            value={value.prayer_goal || ''}
            disabled={disabled}
            hint="From 1 to 10,000"
            onChange={(e) => set({ prayer_goal: Math.min(10000, Number(e.target.value.replace(/\D/g, ''))) || undefined })}
          />
          <div>
            <h2 className={a.minor}>Kinds of prayer</h2>
            {KINDS.map(([key, label]) => (
              <Switch key={key} label={label} checked={value.settings[key]} disabled={disabled} onChange={flip(key)} />
            ))}
          </div>
          <div>
            <h2 className={a.minor}>Privacy</h2>
            {RULES.map(([key, label, hint]) => (
              <Switch key={key} label={label} hint={hint} checked={value.settings[key]} disabled={disabled} onChange={flip(key)} />
            ))}
          </div>
        </>
      )}
    </>
  )
}
