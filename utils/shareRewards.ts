/** A campaign's sharing rewards. Every amount is in cents. */
export interface ShareConfig {
  amount_per_share?: number
  total_budget?: number
  committed_budget_remaining?: number
  committed_total?: number
  current_budget_remaining?: number
  total_rewards_paid?: number
  is_paid_sharing_active?: boolean
  creator_payout_consent_at?: string | null
}

/** What's still promised but not yet earned. Older campaigns only have the last field. */
export const budgetLeft = (c?: ShareConfig | null) =>
  Math.max(0, c?.committed_budget_remaining ?? (c?.total_budget != null ? c.total_budget - (c.committed_total ?? 0) : (c?.current_budget_remaining ?? 0)))

/** What one reward pays right now, or 0 when rewards are off, unset or used up. */
export const rewardNow = (c?: ShareConfig | null) => {
  const each = c?.amount_per_share ?? 0
  return c?.is_paid_sharing_active && each > 0 && budgetLeft(c) >= each ? each : 0
}

/**
 * A gift has to be this many times the reward before the sharer earns, so nobody
 * can profit from giving to themselves. Matches SHARE_MIN_DONATION_MULTIPLIER
 * in the backend's ShareRewardService.
 */
const GIFT_TIMES = 10
export const minGift = (reward: number) => reward * GIFT_TIMES
