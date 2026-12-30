'use client'

/**
 * Shown when paid sharing needs a payout account first, or while that account
 * is still being checked. The link carries `returnTo`, so people come back to
 * where they were.
 */

import Link from 'next/link'
import { Clock, TriangleAlert } from 'lucide-react'
import type { PayoutReadinessLevel, PayoutMethodSummary } from '@/services/campaignUpgradeService'
import s from './upgrade.module.css'

/** `/settings` is the payout accounts page itself. */
export const PAYOUT_METHOD_SETTINGS_PATH = '/settings'

export interface PayoutMethodGateProps {
  level: PayoutReadinessLevel
  method?: PayoutMethodSummary | null
  /** Where to send the user back to once they've saved a method. */
  returnTo: string
  /** Shown instead of the default copy when the server supplied a reason. */
  message?: string | null
  /** The blocker is the campaign owner's method, not the viewer's. */
  isOwnerBlocked?: boolean
}

export function PayoutMethodGate({ level, method, returnTo, message, isOwnerBlocked }: PayoutMethodGateProps) {
  // Still being checked is only a heads-up: payouts already accept the account.
  if (level === 'provisional') {
    return (
      <div className={s.notice} role="status">
        <Clock size={24} aria-hidden />
        <p>
          <strong>We’re still checking your payout account</strong>
          You can carry on{method?.last_four ? ` with the account ending ${method.last_four}` : ''}. We’ll tell you if we need anything.
        </p>
      </div>
    )
  }
  return (
    <div className={s.notice} data-stop="" role="alert">
      <TriangleAlert size={24} aria-hidden />
      <div>
        <p>
          <strong>{isOwnerBlocked ? 'This campaign can’t pay sharers yet' : 'Add a payout account first'}</strong>
          {message || (isOwnerBlocked ? 'Its owner needs to add a payout account before anyone can earn by sharing.' : 'You’ll pay sharers yourself, so we need to know how you send money before you promise a reward.')}
        </p>
        {!isOwnerBlocked && <Link href={`${PAYOUT_METHOD_SETTINGS_PATH}?returnTo=${encodeURIComponent(returnTo)}`}>Add a payout account</Link>}
      </div>
    </div>
  )
}

export default PayoutMethodGate
