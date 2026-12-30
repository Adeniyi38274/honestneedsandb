'use client'

import React from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import styled, { keyframes } from 'styled-components'
import { brand, SHADOWS } from '@/styles/tokens'

/**
 * A dialog that folds open on larger screens and slides up as a sheet on
 * phones. Radix handles focus, Escape and holding the page still.
 */
const fade = keyframes`from { opacity: 0; }`
const foldOpen = keyframes`from { opacity: 0; transform: perspective(1200px) translateY(24px) rotateX(-18deg); }`
const slideUp = keyframes`from { transform: translateY(100%); }`

const Overlay = styled(Dialog.Overlay)`
  position: fixed;
  inset: 0;
  z-index: 10010;
  display: grid;
  place-items: center;
  padding: 24px;
  overflow-y: auto;
  background: rgba(21, 32, 26, 0.6);
  animation: ${fade} 0.2s ease-out;

  @media (max-width: 640px) {
    place-items: end stretch;
    padding: 40px 0 0;
  }
`

const Content = styled(Dialog.Content)`
  position: relative;
  width: min(600px, 100%);
  max-height: 86dvh;
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  background: #fff;
  box-shadow: ${SHADOWS.XL};
  transform-origin: 50% 100%;
  animation: ${foldOpen} 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
  &:focus { outline: none; }

  @media (max-width: 640px) {
    width: 100%;
    max-height: calc(100dvh - 40px);
    border-radius: 22px 22px 0 0;
    animation-name: ${slideUp};
  }
  @media (prefers-reduced-motion: reduce) { animation: none; }
`

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 18px 16px 6px 24px;
`

const Title = styled(Dialog.Title)`
  margin: 0;
  font-size: 1.5rem;
`

const Close = styled(Dialog.Close)`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  margin-left: auto;
  border: 0;
  border-radius: 12px;
  background: ${brand.mist};
  color: ${brand.ink};
  cursor: pointer;
  &:hover { background: #d3e5d9; }
`

const Body = styled.div`
  padding: 14px 24px 24px;
  overflow-y: auto;
  overscroll-behavior: contain;
`

const Footer = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 24px calc(16px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid ${brand.line};

  @media (max-width: 640px) { > * { flex: 1; } }
`

export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
}

export const Modal = React.forwardRef<HTMLDivElement, ModalProps>(
  ({ isOpen, onClose, title, children, footer, className }, ref) => (
    <Dialog.Root open={isOpen} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Overlay>
          <Content ref={ref} className={className} aria-describedby={undefined}>
            <Header>
              {title ? <Title>{title}</Title> : <Dialog.Title className="sr-only">Dialog</Dialog.Title>}
              <Close aria-label="Close">
                <X size={22} />
              </Close>
            </Header>
            <Body>{children}</Body>
            {footer && <Footer>{footer}</Footer>}
          </Content>
        </Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  )
)

Modal.displayName = 'Modal'
