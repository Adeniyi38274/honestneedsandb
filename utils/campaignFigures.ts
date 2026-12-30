import type { Campaign, CampaignDetail } from '@/api/services/campaignService'
import { normalizeImageUrl } from '@/utils/imageUtils'

/**
 * One place to work out what a campaign has raised, its other goals, its photo
 * and its location. The API has used several field names for each of these.
 */
type AnyCampaign = Partial<Campaign & CampaignDetail> & {
  reach_goal?: { target_shares?: number; current_shares?: number } | null
  geographicScope?: string
}

export type Meter = { key: 'money' | 'shares' | 'help'; label: string; now: string; goal: string; percent: number }

export const dollars = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: cents % 100 ? 2 : 0 })
export const count = (n?: number) => (n ?? 0).toLocaleString('en-US')

const percent = (now: number, goal: number) => (goal > 0 ? Math.min(100, (now / goal) * 100) : 0)

export function campaignMoney(c: AnyCampaign) {
  // Only the fundraising goal is in dollars; other goals count shares or helpers.
  const fund = c.goals?.find((g) => g.goal_type === 'fundraising')
  const goal = c.goal_amount || fund?.target_amount || 0
  const raised = fund?.current_amount || c.raised_amount || c.total_donation_amount || 0
  return { goal, raised, percent: percent(raised, goal) }
}

export function campaignShares(c: AnyCampaign) {
  const entry = c.goals?.find((g) => g.goal_type === 'sharing_reach')
  const goal = entry?.target_amount || c.reach_goal?.target_shares || 0
  const now = entry?.current_amount ?? c.reach_goal?.current_shares ?? c.share_count ?? 0
  return { goal, now, percent: percent(now, goal) }
}

/** Every goal the campaign is tracking. Empty when it has none. */
export function campaignMeters(c: AnyCampaign): Meter[] {
  const meters: Meter[] = []
  const money = campaignMoney(c)
  if (money.goal > 0)
    meters.push({ key: 'money', label: 'raised', now: dollars(money.raised), goal: dollars(money.goal), percent: money.percent })
  const shares = campaignShares(c)
  if (shares.goal > 0)
    meters.push({ key: 'shares', label: 'shares', now: count(shares.now), goal: count(shares.goal), percent: shares.percent })
  const help = c.goals?.find((g) => g.goal_type === 'resource_collection')
  if (help && help.target_amount > 0)
    meters.push({
      key: 'help',
      label: help.goal_name || 'helping hands',
      now: count(help.current_amount),
      goal: count(help.target_amount),
      percent: percent(help.current_amount, help.target_amount),
    })
  return meters
}

export function campaignPlace(c: AnyCampaign): string {
  const at = c.location
  if (!at) return ''
  if (typeof at === 'string') return at
  return [at.city, at.state].filter(Boolean).join(', ') || at.address || ''
}

export const campaignPhoto = (c: AnyCampaign): string => normalizeImageUrl(c.image_url || c.image?.url) || ''

/** "family_moving_assistance" → "Family moving assistance" */
export function needLabel(type?: string): string {
  if (!type) return ''
  const words = type.replace(/[_-]+/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const CHANNEL_NAMES: Record<string, string> = {
  twitter: 'X',
  whatsapp: 'WhatsApp',
  tiktok: 'TikTok',
  linkedin: 'LinkedIn',
  native: 'another app',
  copy: 'a copied link',
  link: 'a link',
}
/** A share channel as people write it. */
export const channelName = (channel: string) => CHANNEL_NAMES[channel] || needLabel(channel)
