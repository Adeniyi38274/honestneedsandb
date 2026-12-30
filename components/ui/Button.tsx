'use client'

import React, { type ReactNode } from 'react'
import Link from 'next/link'
import styled, { css } from 'styled-components'
import { brand, fonts } from '@/styles/tokens'

/**
 * The app's one button. Green is the default action, gold is for starting,
 * giving and earning, and red is only for deleting.
 */
export type ButtonVariant = 'primary' | 'gold' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export interface ButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  fullWidth?: boolean
  /** An element, or an icon component. */
  icon?: ReactNode | React.ElementType
  as?: 'button' | 'link'
  href?: string
  target?: string
  rel?: string
  children?: ReactNode
}

type Look = { $variant: ButtonVariant; $size: ButtonSize; $loading: boolean; $full: boolean }

const variants: Record<ButtonVariant, ReturnType<typeof css>> = {
  primary: css`
    background: ${brand.green};
    color: #fff;
    &:hover { background: ${brand.greenDeep}; color: #fff; }
  `,
  gold: css`
    background: ${brand.gold};
    color: ${brand.ink};
    &:hover { background: ${brand.goldBright}; color: ${brand.ink}; }
  `,
  secondary: css`
    background: ${brand.mist};
    color: ${brand.greenDeep};
    &:hover { background: #d3e5d9; color: ${brand.greenDeep}; }
  `,
  outline: css`
    background: transparent;
    color: ${brand.ink};
    box-shadow: inset 0 0 0 2px #c6d1c9;
    &:hover { color: ${brand.ink}; box-shadow: inset 0 0 0 2px ${brand.green}; }
  `,
  ghost: css`
    background: transparent;
    color: ${brand.green};
    &:hover { background: ${brand.mist}; color: ${brand.greenDeep}; }
  `,
  danger: css`
    background: ${brand.red};
    color: #fff;
    &:hover { background: ${brand.redDeep}; color: #fff; }
  `,
}

const sizes: Record<ButtonSize, ReturnType<typeof css>> = {
  xs: css`min-height: 34px; padding: 0 12px; font-size: 0.875rem;`,
  sm: css`min-height: 42px; padding: 0 16px; font-size: 0.9375rem;`,
  md: css`min-height: 48px; padding: 0 20px; font-size: 1rem;`,
  lg: css`min-height: 52px; padding: 0 26px; font-size: 1.0625rem;`,
  xl: css`min-height: 58px; padding: 0 32px; font-size: 1.125rem;`,
}

const look = css<Look>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  ${(p) => p.$full && 'width: 100%;'}
  border: 0;
  border-radius: 10px;
  font-family: ${fonts.text};
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  transition: background-color 0.2s, box-shadow 0.2s, transform 0.15s;

  ${(p) => sizes[p.$size]}
  ${(p) => variants[p.$variant]}

  &:active:not(:disabled) { transform: scale(0.98); }
  &:focus-visible { outline: 3px solid ${brand.green}; outline-offset: 3px; }
  &:disabled { opacity: 0.55; cursor: not-allowed; }

  /* The label keeps its space while loading so the button doesn't resize. */
  > [data-label] { display: contents; ${(p) => p.$loading && 'visibility: hidden;'} }
`
const StyledButton = styled.button<Look>`${look}`
const StyledLink = styled(Link)<Look>`${look}`

const Spinner = styled.span`
  position: absolute;
  width: 20px;
  height: 20px;
  border: 2.5px solid currentColor;
  border-top-color: transparent;
  border-radius: 50%;
  animation: hn-spin 0.7s linear infinite;
  @keyframes hn-spin { to { transform: rotate(360deg); } }
`

export const Button = React.forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', isLoading = false, fullWidth = false, icon, as = 'button', href, target, rel, disabled, children, ...rest },
  ref
) {
  const styles: Look = { $variant: variant, $size: size, $loading: isLoading, $full: fullWidth }
  const drawn = !icon
    ? null
    : React.isValidElement(icon) || typeof icon === 'string'
      ? icon
      : React.createElement(icon as React.ElementType, { size: 20, 'aria-hidden': true })
  const inner = (
    <>
      {isLoading && <Spinner aria-hidden />}
      <span data-label>
        {drawn}
        {children}
      </span>
    </>
  )

  if (as === 'link' && href) {
    return (
      <StyledLink
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        target={target}
        rel={rel}
        {...styles}
        {...(rest as unknown as React.AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {inner}
      </StyledLink>
    )
  }
  return (
    <StyledButton ref={ref as React.Ref<HTMLButtonElement>} disabled={disabled || isLoading} aria-busy={isLoading || undefined} {...styles} {...rest}>
      {inner}
    </StyledButton>
  )
})

export default Button
