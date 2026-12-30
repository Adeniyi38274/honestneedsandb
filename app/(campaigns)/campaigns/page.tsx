'use client'

import { useCallback, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, ChevronDown, SlidersHorizontal, X } from 'lucide-react'
import { useCampaigns, useNeedTypes } from '@/api/hooks/useCampaigns'
import { useFilterStore, type CampaignFilters } from '@/store/filterStore'
import { CampaignGrid } from '@/components/campaign/CampaignGrid'
import { CampaignPhoto } from '@/components/campaign/CampaignCard'
import { SearchBar } from '@/components/campaign/SearchBar'
import { FilterPanel, NO_FILTERS, type FilterChoice } from '@/components/campaign/FilterPanel'
import { Button } from '@/components/ui/Button'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { campaignPhoto, dollars, needLabel } from '@/utils/campaignFigures'
import { useT } from '@/lib/i18n/I18nProvider'
import type { Campaign } from '@/api/services/campaignService'
import s from '@/components/campaign/browse.module.css'

const SORTS: [CampaignFilters['sortBy'], string][] = [
  ['trending', 'Trending'],
  ['newest', 'Newest'],
  ['raised', 'Most raised'],
  ['goalAsc', 'Smallest goal'],
  ['goalDesc', 'Largest goal'],
]

/** 1 … 4 5 6 … 12 */
function pageList(page: number, last: number): (number | string)[] {
  const near = [...new Set([1, page - 1, page, page + 1, last])].filter((p) => p >= 1 && p <= last)
  return near.flatMap((p, i) => (i > 0 && p - near[i - 1] > 1 ? [`gap${p}`, p] : [p]))
}

/** Current campaign photos held like a hand of cards; scrolling opens the hand. */
function Fan({ campaigns }: { campaigns: Campaign[] }) {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', p.toFixed(3)), {
    start: () => 180,
    end: () => 60,
    calm: 0.4,
  })
  const middle = (campaigns.length - 1) / 2
  return (
    <div className={s.fan} ref={box}>
      {campaigns.map((c, n) => (
        <Link
          key={c.id}
          href={`/campaigns/${c.id}`}
          aria-label={c.title}
          style={{ '--i': n - middle, '--n': n, zIndex: 10 - Math.abs(n - middle) } as CSSProperties}
        >
          <CampaignPhoto campaign={c} eager />
        </Link>
      ))}
    </div>
  )
}

export default function CampaignsPage() {
  const { t } = useT()
  const [panelOpen, setPanelOpen] = useState(false)
  const results = useRef<HTMLDivElement>(null)
  const { filters, setSearchQuery, setSortBy, setPage, applyFilters, resetFilters } = useFilterStore()

  const { data, isLoading, isError, isPlaceholderData, refetch, isFetching } = useCampaigns(filters.page, filters.limit, filters)
  const { data: needTypes = [] } = useNeedTypes()

  const campaigns = data?.campaigns ?? []
  const total = data?.total ?? 0
  const pages = data?.totalPages ?? 1

  // Keep the first set of photos in the header while people search and filter.
  const [fan, setFan] = useState<Campaign[]>([])
  if (fan.length === 0 && campaigns.length > 0) {
    const pictured = campaigns.filter(campaignPhoto).slice(0, 5)
    if (pictured.length >= 3) setFan(pictured)
  }

  const nameOf = (id: string) => needTypes.find((n) => n.id === id)?.name || needLabel(id)
  const popular = [...needTypes].filter((n) => n.count > 0).sort((a, b) => b.count - a.count).slice(0, 5)

  const goTo = useCallback(
    (page: number) => {
      setPage(page)
      results.current?.scrollIntoView({ block: 'start' })
    },
    [setPage]
  )
  const apply = (choice: FilterChoice) => {
    applyFilters(choice)
    setPanelOpen(false)
  }

  // Everything narrowing the list, each with a way to undo it.
  const active: { key: string; label: string; undo: () => void }[] = []
  if (filters.searchQuery) active.push({ key: 'q', label: `“${filters.searchQuery}”`, undo: () => setSearchQuery('') })
  filters.needTypes.forEach((id) =>
    active.push({ key: id, label: nameOf(id), undo: () => applyFilters({ needTypes: filters.needTypes.filter((x) => x !== id) }) })
  )
  if (filters.location)
    active.push({
      key: 'near',
      label: `Within ${filters.locationRadius || 25} miles of ${filters.location}`,
      undo: () => applyFilters({ location: undefined, locationRadius: undefined }),
    })
  if (filters.geographicScope && filters.geographicScope !== 'all')
    active.push({ key: 'scope', label: needLabel(filters.geographicScope), undo: () => applyFilters({ geographicScope: undefined }) })
  if (filters.minGoal || filters.maxGoal)
    active.push({
      key: 'goal',
      label: [filters.minGoal && `from ${dollars(filters.minGoal)}`, filters.maxGoal && `up to ${dollars(filters.maxGoal)}`]
        .filter(Boolean)
        .join(' ')
        .replace(/^./, (c) => c.toUpperCase()),
      undo: () => applyFilters({ minGoal: undefined, maxGoal: undefined }),
    })
  if (filters.status !== 'active')
    active.push({
      key: 'status',
      label: filters.status === 'completed' ? 'Completed' : 'Open and completed',
      undo: () => applyFilters({ status: 'active' }),
    })
  const inPanel = active.filter((a) => a.key !== 'q').length

  const first = (filters.page - 1) * filters.limit + 1
  const lastShown = first + campaigns.length - 1

  return (
    <div className={s.page}>
      <header className={`${s.wrap} ${s.head} ${fan.length || isLoading ? '' : s.headPlain}`}>
        <div>
          <h1>{t('campaigns.explore_title')}</h1>
          <p>{t('campaigns.explore_subtitle')}</p>
        </div>
        {fan.length > 0 ? <Fan campaigns={fan} /> : isLoading && <div className={s.fan} />}
      </header>

      <div className={s.bar}>
        <div className={`${s.wrap} ${s.barRow}`}>
          <SearchBar value={filters.searchQuery} onSearch={setSearchQuery} placeholder={t('campaigns.search')} />
          <div className={s.sort}>
            <select
              aria-label={t('campaigns.sort')}
              value={filters.sortBy}
              onChange={(e) => setSortBy(e.target.value as CampaignFilters['sortBy'])}
            >
              {SORTS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={20} aria-hidden />
          </div>
          <button type="button" className={s.filterBtn} onClick={() => setPanelOpen(true)}>
            <SlidersHorizontal size={18} aria-hidden />
            {t('campaigns.filters')}
            {inPanel > 0 && <b aria-label={`${inPanel} in use`}>{inPanel}</b>}
          </button>
        </div>
      </div>

      <div className={s.wrap} ref={results} style={{ scrollMarginTop: 200 }}>
        {popular.length > 0 && (
          <div className={s.quick} role="group" aria-label="Popular needs">
            {popular.map((n) => {
              const on = filters.needTypes.length === 1 && filters.needTypes[0] === n.id
              return (
                <button key={n.id} type="button" aria-pressed={on} onClick={() => applyFilters({ needTypes: on ? [] : [n.id] })}>
                  {n.name}
                </button>
              )
            })}
          </div>
        )}
        {active.length > 0 && (
          <div className={s.active} role="group" aria-label="Filters in use">
            {active.map((a) => (
              <button key={a.key} type="button" onClick={a.undo} aria-label={`Remove ${a.label}`}>
                {a.label}
                <X size={16} aria-hidden />
              </button>
            ))}
            <button type="button" className={s.clear} onClick={resetFilters}>
              {t('campaigns.clear')}
            </button>
          </div>
        )}

        <p className={s.count} aria-live="polite">
          {isLoading ? (
            t('campaigns.loading')
          ) : campaigns.length > 0 ? (
            <>
              <strong>
                {first} to {lastShown}
              </strong>{' '}
              of {Math.max(total, lastShown).toLocaleString()}
            </>
          ) : null}
        </p>

        {isError ? (
          <div className={s.notice}>
            <h2>The campaigns didn’t load</h2>
            <p>We couldn’t reach the list just now. Your search and filters are still here.</p>
            <div>
              <Button onClick={() => refetch()} isLoading={isFetching}>
                Try again
              </Button>
            </div>
          </div>
        ) : !isLoading && campaigns.length === 0 ? (
          <div className={s.notice}>
            <h2>{active.length ? t('campaigns.no_results') : t('campaigns.empty')}</h2>
            <p>
              {active.length
                ? 'Try fewer filters or a wider area.'
                : 'Be the first to post a need and rally your community.'}
            </p>
            <div>
              {active.length > 0 && <Button onClick={resetFilters}>Show all campaigns</Button>}
              <Button as="link" href="/campaigns/new" variant={active.length ? 'outline' : 'gold'}>
                Start a campaign
              </Button>
            </div>
          </div>
        ) : (
          <CampaignGrid campaigns={campaigns} isLoading={isLoading} isUpdating={isPlaceholderData} />
        )}

        {pages > 1 && !isLoading && !isError && (
          <nav className={s.pages} aria-label="Campaign pages">
            <button type="button" aria-label="Previous page" disabled={filters.page <= 1} onClick={() => goTo(filters.page - 1)}>
              <ArrowLeft size={20} />
            </button>
            {pageList(filters.page, pages).map((p) =>
              typeof p === 'string' ? (
                <span key={p}>…</span>
              ) : (
                <button key={p} type="button" aria-label={`Page ${p}`} aria-current={p === filters.page ? 'page' : undefined} onClick={() => goTo(p)}>
                  {p}
                </button>
              )
            )}
            <button type="button" aria-label="Next page" disabled={filters.page >= pages} onClick={() => goTo(filters.page + 1)}>
              <ArrowRight size={20} />
            </button>
          </nav>
        )}
      </div>

      <FilterPanel
        isOpen={panelOpen}
        onClose={() => setPanelOpen(false)}
        filters={{ ...NO_FILTERS, ...filters }}
        needTypes={needTypes}
        onApply={apply}
      />
    </div>
  )
}
