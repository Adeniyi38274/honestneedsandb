'use client'

import { useState } from 'react'
import styled from 'styled-components'
import { Siren } from 'lucide-react'
import { tk } from '@/styles/tokens'

const Badge = styled.span<{ $size: 'sm' | 'md' }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: ${(p) => (p.$size === 'sm' ? 30 : 36)}px;
  padding: 0 12px;
  border-radius: 8px;
  background: ${tk.red};
  color: #fff;
  font-size: ${(p) => (p.$size === 'sm' ? 14 : 16)}px;
  font-weight: 600;
`

interface Props {
  miracleMode?: { active?: boolean; reason?: string | null; expires_at?: string | null } | null
  size?: 'sm' | 'md'
}

/** Marks a campaign admins have put into urgent "Miracle Mode". Read-only. */
export function MiracleModeBadge({ miracleMode, size = 'md' }: Props) {
  const [now] = useState(() => Date.now())
  if (!miracleMode?.active) return null
  if (miracleMode.expires_at && new Date(miracleMode.expires_at).getTime() < now) return null
  return (
    <Badge $size={size} title={miracleMode.reason || 'This campaign needs help urgently'}>
      <Siren size={size === 'sm' ? 16 : 18} aria-hidden />
      Miracle Mode
    </Badge>
  )
}
