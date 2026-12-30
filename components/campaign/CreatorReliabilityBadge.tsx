'use client'

import styled from 'styled-components'
import { tk } from '@/styles/tokens'
import { ShieldCheck, Zap, Clock, HelpCircle } from 'lucide-react'

/**
 * CreatorReliabilityBadge (Phase 5, trust-based Share-to-Earn)
 *
 * Since the platform doesn't escrow sharer rewards, sharers judge a creator by
 * how reliably they pay. This badge renders the `creator_reliability` score the
 * backend attaches to the campaign payload so sharers can gauge risk before
 * sharing. Compact variant is for share CTAs; full shows a tooltip-style detail.
 */

export interface CreatorReliability {
  rating: 'unrated' | 'building' | 'fair' | 'good' | 'excellent'
  label: string
  score: number | null
  payouts_confirmed: number
  payouts_received: number
  payouts_disputed: number
  on_time_rate: number | null
  avg_time_to_pay_hours: number | null
  total_paid_cents: number
}

const palette: Record<CreatorReliability['rating'], { bg: string; fg: string }> = {
  excellent: { bg: tk.blueLight, fg: tk.blueDark },
  good: { bg: tk.blueLight, fg: tk.blueDark },
  fair: { bg: tk.amberLight, fg: tk.amberDark },
  building: { bg: tk.amberLight, fg: tk.amberDark },
  unrated: { bg: tk.canvas, fg: tk.body },
}

const Badge = styled.span<{ $bg: string; $fg: string; $compact: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 32px;
  padding: 0 12px;
  border-radius: 8px;
  font-size: ${(p) => (p.$compact ? 15 : 16)}px;
  font-weight: 600;
  background: ${(p) => p.$bg};
  color: ${(p) => p.$fg};
`

const Detail = styled.span`
  font-weight: 500;
  opacity: 0.85;
`

function iconFor(rating: CreatorReliability['rating']) {
  if (rating === 'excellent') return <Zap size={17} />
  if (rating === 'good') return <ShieldCheck size={17} />
  if (rating === 'fair') return <Clock size={17} />
  if (rating === 'building') return <Clock size={17} />
  return <HelpCircle size={17} />
}

interface Props {
  reliability?: CreatorReliability | null
  compact?: boolean
}

export function CreatorReliabilityBadge({ reliability, compact = false }: Props) {
  if (!reliability) return null

  const c = palette[reliability.rating] || palette.unrated
  const title =
    reliability.rating === 'unrated'
      ? 'This creator hasn’t settled enough payouts to be rated yet.'
      : `${reliability.payouts_confirmed} payouts settled` +
        (reliability.on_time_rate != null
          ? ` · ${Math.round(reliability.on_time_rate * 100)}% on time`
          : '') +
        (reliability.avg_time_to_pay_hours != null
          ? ` · about ${reliability.avg_time_to_pay_hours} hours to pay`
          : '') +
        (reliability.payouts_disputed > 0 ? ` · ${reliability.payouts_disputed} disputed` : '')

  return (
    <Badge $bg={c.bg} $fg={c.fg} $compact={compact} title={title}>
      {iconFor(reliability.rating)}
      {reliability.label}
      {!compact && reliability.score != null && <Detail>{reliability.score}/100</Detail>}
    </Badge>
  )
}

export default CreatorReliabilityBadge
