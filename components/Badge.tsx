'use client'

import React from 'react'
import styled from 'styled-components'
import { COLORS, TYPOGRAPHY, SPACING, BORDER_RADIUS } from '@/styles/tokens'

type BadgeVariant = 'default' | 'success' | 'error' | 'warning' | 'info'
type BadgeSize = 'sm' | 'md' | 'lg'

interface StyledBadgeProps {
  $variant?: BadgeVariant
  $size?: BadgeSize
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string }> = {
  default: {
    bg: COLORS.DISABLED,
    text: COLORS.TEXT,
  },
  success: {
    bg: COLORS.SUCCESS_BG,
    text: COLORS.SUCCESS_DARK,
  },
  error: {
    bg: COLORS.ERROR_BG,
    text: COLORS.ERROR_DARK,
  },
  warning: {
    bg: COLORS.WARNING_BG,
    text: COLORS.WARNING_DARK,
  },
  info: {
    bg: COLORS.INFO_BG,
    text: COLORS.INFO_DARK,
  },
}

const sizeStyles: Record<BadgeSize, { padding: string; fontSize: string }> = {
  sm: {
    padding: `${SPACING[1]} ${SPACING[2]}`,
    fontSize: TYPOGRAPHY.SIZE_XS,
  },
  md: {
    padding: `${SPACING[1]} ${SPACING[3]}`,
    fontSize: TYPOGRAPHY.SIZE_SM,
  },
  lg: {
    padding: `${SPACING[2]} ${SPACING[4]}`,
    fontSize: TYPOGRAPHY.SIZE_BASE,
  },
}

const StyledBadge = styled.span<StyledBadgeProps>`
  display: inline-flex;
  align-items: center;
  gap: ${SPACING[1]};
  ${props => {
    const variant = (props.$variant as BadgeVariant) || 'default'
    const style = variantStyles[variant] || variantStyles.default
    return `
      background-color: ${style?.bg || COLORS.DISABLED};
      color: ${style?.text || COLORS.TEXT};
    `
  }}
  ${props => {
    const size = (props.$size as BadgeSize) || 'md'
    const style = sizeStyles[size] || sizeStyles.md
    return `
      padding: ${style?.padding || `${SPACING[1]} ${SPACING[3]}`};
      font-size: ${style?.fontSize || TYPOGRAPHY.SIZE_SM};
    `
  }}
  border-radius: ${BORDER_RADIUS.MD};
  font-weight: ${TYPOGRAPHY.WEIGHT_SEMIBOLD};
  width: fit-content;
`

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  size?: BadgeSize
  children: React.ReactNode
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ variant = 'default', size = 'md', children, className, ...props }, ref) => (
    <StyledBadge
      ref={ref}
      $variant={variant}
      $size={size}
      className={className}
      {...props}
    >
      {children}
    </StyledBadge>
  )
)

Badge.displayName = 'Badge'
