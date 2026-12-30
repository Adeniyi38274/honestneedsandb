import { useQuery } from '@tanstack/react-query'
import { apiClient } from '@/lib/api'
import { SPONSORSHIP_TIERS } from '@/lib/sponsorshipTiers'

export interface Tier {
  id: string
  name: string
  price: number
  popular?: boolean
  benefits: string[]
  repayment?: number
  partnershipYears?: number
}
export const TIERS = SPONSORSHIP_TIERS as Tier[]
export const dollars = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`

export type Metal = 'paper' | 'bronze' | 'silver' | 'gold' | 'green'
const METAL: Record<string, Metal> = { bronze: 'bronze', silver: 'silver', gold: 'gold', silver_sponsor_org: 'silver', gold_sponsor_org: 'gold', platinum: 'green', champion: 'green', growth_partner: 'green', platinum_national: 'green' }
export const metalOf = (tierId?: string): Metal => METAL[tierId ?? ''] ?? 'paper'

export interface Sponsor {
  _id: string
  tierId: string
  tierName?: string
  businessName?: string
  logoUrl?: string
  websiteUrl?: string
  tagline?: string
}
export const nameOf = (x: Sponsor) => x.businessName || 'A kind sponsor'
export const useSponsors = () =>
  useQuery({
    queryKey: ['sponsors', 'public'],
    queryFn: async () => ((await apiClient.get<{ data?: Sponsor[] }>('/sponsorships/public')).data.data ?? []) as Sponsor[],
    staleTime: 60_000,
  })

export interface Sponsorship {
  status: string
  tierId?: string
  tierName?: string
  grossAmount?: number
  businessName?: string
  sponsorName?: string
}
/** `access` is the private key in the sponsor's own link. Members can open theirs without it. */
export const useSponsorship = (id: string, wait: boolean, access?: string) =>
  useQuery({
    queryKey: ['sponsors', 'one', id, access ?? ''],
    queryFn: async () => (await apiClient.get<{ data: Sponsorship }>(`/sponsorships/${encodeURIComponent(id)}`, { params: { key: access } })).data.data,
    // Stripe can take a few seconds to tell us. Ask for about a minute, then let the person decide.
    refetchInterval: (q) => (wait && q.state.data?.status === 'pending_payment' && q.state.dataUpdateCount < 20 ? 3000 : false),
  })
export const withKey = (path: string, access?: string) => (access ? `${path}?key=${encodeURIComponent(access)}` : path)
/** Some answers only carry the level's name. */
export const tierOf = (x: Sponsorship) => TIERS.find((t) => t.id === x.tierId || t.name === x.tierName)
