'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import type { CampaignFilters } from '@/store/filterStore'
import s from './browse.module.css'

export type NeedType = { id: string; name: string; count: number }
export type FilterChoice = Pick<
  CampaignFilters,
  'needTypes' | 'location' | 'locationRadius' | 'geographicScope' | 'minGoal' | 'maxGoal' | 'status'
>

const DEFAULT_RADIUS = 25
export const NO_FILTERS: FilterChoice = {
  needTypes: [],
  location: undefined,
  locationRadius: undefined,
  geographicScope: undefined,
  minGoal: undefined,
  maxGoal: undefined,
  status: 'active',
}

// Values must match the backend's geographic_scope options.
const SCOPES = [
  ['all', 'Anywhere'],
  ['local', 'Local'],
  ['national', 'National'],
  ['global', 'Global'],
] as const
const STATUSES = [
  ['active', 'Open now'],
  ['completed', 'Completed'],
  ['all', 'Both'],
] as const

const toCents = (text: string) => {
  const n = Math.round(parseFloat(text) * 100)
  return Number.isFinite(n) && n > 0 ? n : undefined
}

function Choices<T extends string>(p: { name: string; label: string; options: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) {
  return (
    <fieldset className={s.field}>
      <legend>{p.label}</legend>
      <div className={s.choices}>
        {p.options.map(([value, label]) => (
          <label key={value}>
            <input type="radio" name={p.name} checked={p.value === value} onChange={() => p.onPick(value)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Nothing is applied until "Show campaigns", so typing here never reloads the list. */
function PanelBody({ filters, needTypes, onApply }: Omit<FilterPanelProps, 'isOpen' | 'onClose'>) {
  const [draft, setDraft] = useState<FilterChoice>(filters)
  const [min, setMin] = useState(filters.minGoal ? String(filters.minGoal / 100) : '')
  const [max, setMax] = useState(filters.maxGoal ? String(filters.maxGoal / 100) : '')
  const [allTypes, setAllTypes] = useState(false)
  const patch = (p: Partial<FilterChoice>) => setDraft((d) => ({ ...d, ...p }))

  // A to Z, with the catch-all "Other" last.
  const types = [...needTypes].sort(
    (a, b) => Number(a.id === 'other') - Number(b.id === 'other') || a.name.localeCompare(b.name)
  )
  const shown = allTypes ? types : types.filter((t, i) => i < 10 || draft.needTypes.includes(t.id))
  const low = toCents(min)
  const high = toCents(max)
  const badRange = !!low && !!high && low > high

  return (
    <form
      className={s.panel}
      onSubmit={(e) => {
        e.preventDefault()
        if (badRange) return
        const location = draft.location?.trim() || undefined
        onApply({
          ...draft,
          location,
          locationRadius: location ? draft.locationRadius || DEFAULT_RADIUS : undefined,
          geographicScope: draft.geographicScope === 'all' ? undefined : draft.geographicScope,
          minGoal: low,
          maxGoal: high,
        })
      }}
    >
      <Choices name="status" label="Show" options={STATUSES} value={draft.status === 'paused' ? 'all' : draft.status} onPick={(status) => patch({ status })} />

      {types.length > 0 && (
        <fieldset className={s.field}>
          <legend>Kind of need</legend>
          <div className={s.choices}>
            {shown.map((t) => (
              <label key={t.id}>
                <input
                  type="checkbox"
                  checked={draft.needTypes.includes(t.id)}
                  onChange={(e) =>
                    patch({ needTypes: e.target.checked ? [...draft.needTypes, t.id] : draft.needTypes.filter((x) => x !== t.id) })
                  }
                />
                <span>
                  {t.name}
                  {t.count > 0 && <small>{t.count}</small>}
                </span>
              </label>
            ))}
          </div>
          {types.length > shown.length && (
            <button type="button" className={s.more} onClick={() => setAllTypes(true)}>
              Show all {types.length} <ChevronDown size={18} aria-hidden />
            </button>
          )}
        </fieldset>
      )}

      <Choices
        name="scope"
        label="Reach"
        options={SCOPES}
        value={(draft.geographicScope as (typeof SCOPES)[number][0]) || 'all'}
        onPick={(geographicScope) => patch({ geographicScope })}
      />

      <fieldset className={s.field}>
        <legend>Near</legend>
        <input
          type="text"
          aria-label="City or region"
          placeholder="City or region"
          value={draft.location || ''}
          onChange={(e) => patch({ location: e.target.value })}
        />
        {draft.location?.trim() && (
          <label className={s.range}>
            Within {draft.locationRadius || DEFAULT_RADIUS} miles
            <input
              type="range"
              min={5}
              max={200}
              step={5}
              value={draft.locationRadius || DEFAULT_RADIUS}
              onChange={(e) => patch({ locationRadius: Number(e.target.value) })}
            />
          </label>
        )}
      </fieldset>

      <fieldset className={s.field}>
        <legend>Goal, in dollars</legend>
        <div className={s.pair}>
          <input type="number" inputMode="numeric" min={0} aria-label="Smallest goal" placeholder="From" value={min} onChange={(e) => setMin(e.target.value)} />
          <input type="number" inputMode="numeric" min={0} aria-label="Largest goal" placeholder="To" value={max} onChange={(e) => setMax(e.target.value)} />
        </div>
        {badRange && (
          <p className={s.fieldError} role="alert">
            The first amount should be the smaller one.
          </p>
        )}
      </fieldset>

      <div className={s.panelFoot}>
        <Button type="button" variant="ghost" onClick={() => { setDraft(NO_FILTERS); setMin(''); setMax('') }}>
          Clear all
        </Button>
        <Button type="submit" disabled={badRange}>
          Show campaigns
        </Button>
      </div>
    </form>
  )
}

interface FilterPanelProps {
  isOpen: boolean
  onClose: () => void
  filters: FilterChoice
  needTypes: NeedType[]
  onApply: (choice: FilterChoice) => void
}

export function FilterPanel({ isOpen, onClose, ...rest }: FilterPanelProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Filters">
      <PanelBody {...rest} />
    </Modal>
  )
}
