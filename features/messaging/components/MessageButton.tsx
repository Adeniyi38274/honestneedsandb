'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { MessageSquare } from 'lucide-react'
import { toast } from 'react-toastify'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { useAuthUserId, useIsAuthenticated } from '@/store/authStore'
import { useStartConversation } from '@/api/hooks/useMessaging'
import type { ConversationContext } from '@/types/messaging'

/**
 * MessageButton — reusable "start a conversation" CTA.
 *
 * Powers all messaging entry points by switching `contextType`:
 *   - MS-01 supporter → creator     (contextType="campaign", campaignId)
 *   - MS-07 creator ↔ volunteer     (contextType="volunteer", campaignId)
 *   - MS-08 sponsor ↔ campaign owner (contextType="sponsor", campaignId)
 *
 * Creates (or reuses) the conversation, then routes to the Messaging Center
 * focused on that thread. Hidden when the recipient is the current user.
 */

type Variant = 'primary' | 'outline' | 'subtle'
type Size = 'sm' | 'md'

const LOOK = { primary: 'primary', outline: 'outline', subtle: 'secondary' } as const

interface MessageButtonProps {
  recipientId: string
  recipientName?: string
  contextType?: ConversationContext
  campaignId?: string | null
  subject?: string | null
  label?: string
  variant?: Variant
  size?: Size
  fullWidth?: boolean
  /** Hide entirely (instead of disabling) when messaging yourself. Default true. */
  hideForSelf?: boolean
  className?: string
}

export function MessageButton({
  recipientId,
  recipientName,
  contextType = 'direct',
  campaignId = null,
  subject = null,
  label = 'Message',
  variant = 'outline',
  size = 'sm',
  fullWidth = false,
  hideForSelf = true,
  className,
}: MessageButtonProps) {
  const router = useRouter()
  const currentUserId = useAuthUserId()
  const isAuthenticated = useIsAuthenticated()
  const startConversation = useStartConversation()

  const isSelf = !!currentUserId && currentUserId === recipientId
  if (isSelf && hideForSelf) return null

  const handleClick = () => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`)
      return
    }
    if (isSelf) {
      toast.info('You can’t message yourself')
      return
    }

    startConversation.mutate(
      {
        recipient_id: recipientId,
        context_type: contextType,
        campaign_id: campaignId,
        subject: subject ?? undefined,
      },
      {
        onSuccess: ({ conversation }) => {
          router.push(`/messages?c=${encodeURIComponent(conversation.conversation_id)}`)
        },
        onError: (e) => {
          toast.error(getApiErrorMessage(e, 'We couldn’t start that conversation. Try again.'))
        },
      }
    )
  }

  return (
    <Button
      className={className}
      variant={LOOK[variant]}
      size={size === 'sm' ? 'md' : 'lg'}
      fullWidth={fullWidth}
      icon={MessageSquare}
      isLoading={startConversation.isPending}
      onClick={handleClick}
      aria-label={recipientName ? `Message ${recipientName}` : undefined}
    >
      {label}
    </Button>
  )
}
