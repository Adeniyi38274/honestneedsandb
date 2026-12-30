import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query'
import { donationService, type CampaignRefundRequest, type PendingDonation } from '@/api/services/donationService'
import { apiClient } from '@/lib/api'
import { useAuthStore } from '@/store/authStore'
import { paymentLabel } from '@/utils/paymentMethods'

// The API's replies come in several shapes; they are read here and nowhere else.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = Record<string, any>

/** One of the creator's own campaigns, with money in cents. */
export interface Mine {
  id: string
  title: string
  status: string
  type: 'fundraising' | 'sharing'
  photo?: string
  goal: number
  raised: number
  donors: number
  gifts: number
  shares: number
  shareGoal: number
  ends?: string
}

const toMine = (c: Raw): Mine => ({
  id: String(c._id ?? c.id),
  title: c.title ?? 'Untitled campaign',
  status: c.status ?? 'draft',
  type: c.campaign_type === 'sharing' ? 'sharing' : 'fundraising',
  photo: c.image_url ?? c.image?.url,
  goal: c.goal_amount ?? c.goals?.find((g: Raw) => g.goal_type === 'fundraising')?.target_amount ?? 0,
  raised: c.raised_amount ?? c.total_donation_amount ?? 0,
  donors: c.supporter_count ?? c.total_donors ?? c.donation_count ?? 0,
  gifts: c.total_donations ?? c.donation_count ?? 0,
  shares: c.reach_goal?.current_shares ?? c.share_count ?? 0,
  shareGoal: c.reach_goal?.target_shares ?? 0,
  ends: c.end_date,
})

/** The creator's own campaigns, drafts and finished ones included. */
export function useMine({ status = '', search = '', page = 1, limit = 50 } = {}) {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: ['campaigns', 'list', 'mine', userId, status, search, page, limit],
    queryFn: async () => {
      const { data } = await apiClient.get('/campaigns/my-campaigns', { params: { page, limit, ...(status && { status }), ...(search && { search }) } })
      const rows: Raw[] = data.campaigns ?? data.data?.campaigns ?? (Array.isArray(data.data) ? data.data : [])
      const total = data.pagination?.total ?? data.pagination?.totalCount ?? data.total ?? rows.length
      return { campaigns: rows.map(toMine), total: Number(total), pages: Math.max(1, Math.ceil(Number(total) / limit)) }
    },
    enabled: !!userId,
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  })
}

/** Everything the reports are drawn from. Money here is in dollars. */
export interface Metrics {
  raised: number
  donations: number
  supporters: number
  average: number
  shares: number
  clicks: number
  fromShares: number
  growth: Partial<Record<'raised' | 'donations' | 'supporters' | 'shares', number>>
  days: { date: string; amount: number; donations: number; shares: number }[]
  gifts: { id: string; amount?: number; campaign?: string; campaignId?: string; at: string; title?: string }[]
  top: { id: string; title: string; raised: number; donors: number }[]
  channels: { name: string; shares: number; donations: number; raised: number }[]
  hours: { day: number; hour: number; value: number }[]
  advice: { id: string; title: string; description: string }[]
  forecast: { date: string; amount: number }[]
}

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0)

function toMetrics(d: Raw): Metrics {
  const sum = d.summary ?? {}
  const trends = d.trends ?? {}
  const list = (v: unknown): Raw[] => (Array.isArray(v) ? v : [])
  return {
    raised: num(sum.totalRaised ?? d.totalDonations),
    donations: num(sum.donationCount ?? d.donorCount),
    supporters: num(sum.uniqueSupporters),
    average: num(sum.avgDonation),
    shares: num(sum.totalShares ?? d.totalShares),
    clicks: num(sum.totalClicks),
    fromShares: num(sum.totalConversions),
    growth: { raised: trends.donationGrowth, donations: trends.donationCountGrowth, supporters: trends.supporterGrowth, shares: trends.shareGrowth },
    days: list(d.timeSeries).map((x) => ({ date: x.date, amount: num(x.donationAmount ?? x.value), donations: num(x.donations), shares: num(x.shares) })),
    gifts: list(d.recentActivity).map((x, i) => ({ id: String(x.id ?? i), amount: x.amount, campaign: x.campaignTitle, campaignId: x.campaignId, at: x.timestamp, title: x.title })),
    top: list(d.topCampaigns).map((x) => ({ id: String(x._id ?? x.id), title: x.title, raised: num(x.raised), donors: num(x.donor_count) })),
    channels: list(d.channelMetrics).map((x) => ({ name: x.channel, shares: num(x.impressions), donations: num(x.conversions), raised: num(x.revenue) })),
    hours: list(d.hourlyActivity).map((x) => ({
      day: typeof x.dayOfWeek === 'number' ? x.dayOfWeek % 7 : DAYS.indexOf(String(x.dayOfWeek).slice(0, 3).toLowerCase()),
      hour: num(x.hour),
      value: num(x.engagement),
    })),
    advice: list(d.recommendations).map((x, i) => ({ id: String(x.id ?? i), title: x.title, description: x.description })),
    forecast: list(d.forecastData)
      .filter((x) => x.forecast !== undefined && x.actual == null)
      .map((x) => ({ date: x.date, amount: num(x.forecast) })),
  }
}

/** Reports for the last so-many days. */
export function useMetrics(days: number) {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: ['creator-metrics', userId, days],
    queryFn: async () => {
      const end = new Date()
      const start = new Date(end.getTime() - days * 864e5)
      const { data } = await apiClient.get('/metrics/creator/dashboard', { params: { startDate: start.toISOString(), endDate: end.toISOString() } })
      return toMetrics(data.data ?? {})
    },
    enabled: !!userId,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  })
}

export type ToConfirmRow = PendingDonation & { campaignId: string; campaign: string }
export type RefundRow = CampaignRefundRequest & { campaignId: string; campaign: string }
type Ref = Pick<Mine, 'id' | 'title'>

/** Payments people say they sent, waiting for the creator to say they arrived. */
export function usePending(campaigns: Ref[]) {
  return useQueries({
    queries: campaigns.map((c) => ({
      queryKey: ['donations', 'pending', c.id, 'studio'],
      queryFn: () => donationService.getCampaignPendingDonations(c.id, 1, 50),
      staleTime: 30_000,
      refetchInterval: 60_000,
    })),
    combine: (all) => ({
      rows: all
        .flatMap((r, i): ToConfirmRow[] => (r.data?.donations ?? []).map((d) => ({ ...d, campaignId: campaigns[i].id, campaign: campaigns[i].title })))
        .sort((a, b) => (b.payment_sent_at || b.created_at).localeCompare(a.payment_sent_at || a.created_at)),
      loading: all.some((r) => r.isLoading),
      failed: all.some((r) => r.isError),
    }),
  })
}

export function useRefunds(campaigns: Ref[]) {
  return useQueries({
    queries: campaigns.map((c) => ({
      queryKey: ['donations', 'refund-requests', c.id, 'studio'],
      queryFn: () => donationService.getCampaignRefundRequests(c.id, 'requested', 1, 50),
      staleTime: 30_000,
    })),
    combine: (all) => ({
      rows: all.flatMap((r, i): RefundRow[] => (r.data?.requests ?? []).map((d) => ({ ...d, campaignId: campaigns[i].id, campaign: campaigns[i].title }))),
      loading: all.some((r) => r.isLoading),
      failed: all.some((r) => r.isError),
    }),
  })
}

// ── Wording ──
export const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: Math.abs(n % 1) > 0.004 ? 2 : 0 })
export const cents = (n: number) => usd(n / 100)
export const whole = (n: number) => n.toLocaleString('en-US')
/** How a payment is sent, for use inside a sentence: “by Venmo”, “by bank transfer”. */
export const byWay = (type?: string | null) => {
  if (!type || type === 'other') return ''
  const name = paymentLabel(type)
  return ` by ${/^(Bank|Mobile|Crypto|Card|Check|Cash$)/.test(name) ? name.toLowerCase() : name}`
}
export const plural = (n: number, one: string, many = `${one}s`) => `${whole(n)} ${n === 1 ? one : many}`
export const day = (at: string) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const when = (at?: string | null) => {
  if (!at) return ''
  const mins = Math.round((Date.now() - new Date(at).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return plural(mins, 'minute') + ' ago'
  if (mins < 1440) return plural(Math.round(mins / 60), 'hour') + ' ago'
  if (mins < 10080) return plural(Math.round(mins / 1440), 'day') + ' ago'
  return day(at)
}
export const STATUS: Record<string, string> = { active: 'Live', draft: 'Draft', paused: 'Paused', completed: 'Finished', rejected: 'Not approved', cancelled: 'Cancelled', pending: 'Being checked' }
