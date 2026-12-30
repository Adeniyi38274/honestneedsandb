import { BOOST_TIERS } from './boostValidationSchemas'

/**
 * What a campaign can start on. Standard is the paid boost under the name people
 * see on the landing page, so its price and length come from there.
 */
export type PlanKey = 'free' | 'standard'

export const PLANS: Record<PlanKey, { name: string; price: number; days?: number; text: string; perks: string[] }> = {
  free: {
    name: 'Free',
    price: 0,
    text: 'Start in minutes, with no card required.',
    perks: ['Create and publish a campaign', 'Listing and discovery', 'Share-to-earn rewards', 'Real-time progress analytics', '100% of donations go to you'],
  },
  standard: {
    name: 'Standard',
    price: BOOST_TIERS.pro.price,
    days: BOOST_TIERS.pro.duration_days,
    text: `One payment for ${BOOST_TIERS.pro.duration_days} days of extra reach. It doesn’t renew.`,
    perks: ['Everything in Free', 'Placed above Free campaigns', 'A gold “Boosted” tag on your card', 'See the views and gifts it brings', 'Priority email support'],
  },
}
