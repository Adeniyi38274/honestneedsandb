'use client'

/**
 * AIResponderWidget (AI-01 — AI Responder Campaign Advisor)
 *
 * The persistent AI guide. Renders a floating button in the bottom-right corner,
 * sitting next to the global background-music button, and opens a chat panel that
 * never navigates the user away from their current page.
 *
 * Responsibilities (state/data live here; AIResponderPanel is presentational):
 *  - gate to authenticated users;
 *  - manage the active session, transcript, and composer state;
 *  - pass the current page (and campaign in view) so replies are context-aware;
 *  - load the user's recent sessions (history) and re-open any of them;
 *  - request human handoff and capture a satisfaction rating.
 */

import { useCallback, useMemo, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Sparkles, X } from 'lucide-react'
import { toast } from 'react-toastify'
import { useIsAuthenticated } from '@/hooks/useAuth'
import {
  useResponderSend,
  useResponderSessions,
  useResponderHandoff,
  useResponderRate,
} from '@/api/hooks/useAI'
import { aiService } from '@/api/services/aiService'
import type { ResponderMessage } from '@/types/ai'
import AIResponderPanel from './AIResponderPanel'
import { useTucked } from '../layout/useTucked'
import s from '../layout/floating.module.css'

/** Best-effort extraction of a campaign id from the current path. */
function campaignIdFromPath(pathname: string | null): string | undefined {
  if (!pathname) return undefined
  const m = pathname.match(/\/campaigns\/([^/]+)/)
  if (!m) return undefined
  const id = m[1]
  if (['new', 'create', 'explore'].includes(id)) return undefined
  return id
}

export default function AIResponderWidget() {
  const isAuthenticated = useIsAuthenticated()
  const pathname = usePathname()
  const tucked = useTucked()

  const [open, setOpen] = useState(false)
  const [view, setView] = useState<'chat' | 'history'>('chat')
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<ResponderMessage[]>([])
  const [input, setInput] = useState('')
  const [needsHuman, setNeedsHuman] = useState(false)
  const [handoffRequested, setHandoffRequested] = useState(false)
  const [rating, setRating] = useState<number | null>(null)
  const [loadingSession, setLoadingSession] = useState(false)

  const sendMutation = useResponderSend()
  const handoffMutation = useResponderHandoff()
  const rateMutation = useResponderRate()
  const sessionsQuery = useResponderSessions(open && view === 'history')

  const campaignId = useMemo(() => campaignIdFromPath(pathname), [pathname])

  const resetToNewChat = useCallback(() => {
    setConversationId(null)
    setMessages([])
    setNeedsHuman(false)
    setHandoffRequested(false)
    setRating(null)
    setView('chat')
  }, [])

  const handleSend = useCallback(
    async (text?: string) => {
      const content = (text ?? input).trim()
      if (!content || sendMutation.isPending) return

      setInput('')
      setMessages((prev) => [
        ...prev,
        { role: 'user', content, created_at: new Date().toISOString() },
      ])

      try {
        const reply = await sendMutation.mutateAsync({
          message: content,
          conversation_id: conversationId ?? undefined,
          page: pathname ?? undefined,
          campaign_id: campaignId,
        })
        setConversationId(reply.conversation_id)
        setNeedsHuman(reply.needs_human)
        if (reply.status === 'handoff_requested') setHandoffRequested(true)
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: reply.reply,
            suggestions: reply.suggestions,
            action_links: reply.action_links,
            needs_human: reply.needs_human,
            created_at: new Date().toISOString(),
          },
        ])
      } catch (err) {
        console.error('[Assistant] send failed', err)
        // Put the question back in the box, so trying again doesn't repeat it.
        setInput(content)
        setMessages((prev) => prev.slice(0, -1))
        toast.error('That didn’t send. Try again in a moment.')
      }
    },
    [input, conversationId, pathname, campaignId, sendMutation]
  )

  const handleSelectSession = useCallback(async (id: string) => {
    setLoadingSession(true)
    setView('chat')
    try {
      const session = await aiService.responderSession(id)
      setConversationId(session.conversation_id)
      setMessages(session.messages || [])
      setHandoffRequested(Boolean(session.handoff?.requested))
      setNeedsHuman(session.status === 'handoff_requested')
      setRating(session.satisfaction?.rating ?? null)
    } catch (err) {
      console.error('[AIResponder] load session failed', err)
      toast.error('That chat didn’t open. Try again.')
      setView('history')
    } finally {
      setLoadingSession(false)
    }
  }, [])

  const handleRequestHandoff = useCallback(async () => {
    if (!conversationId) return
    try {
      await handoffMutation.mutateAsync({ conversationId })
      setHandoffRequested(true)
      toast.success('Passed to our support team')
    } catch (err) {
      console.error('[AIResponder] handoff failed', err)
      toast.error('That didn’t reach our support team. Try again.')
    }
  }, [conversationId, handoffMutation])

  const handleRate = useCallback(
    async (value: number) => {
      if (!conversationId) return
      setRating(value)
      try {
        await rateMutation.mutateAsync({ conversationId, rating: value })
        toast.success('Thanks for rating this chat')
      } catch (err) {
        console.error('[Assistant] rating failed', err)
        setRating(null)
        toast.error('Your rating wasn’t saved. Try again.')
      }
    },
    [conversationId, rateMutation]
  )

  // Only registered users get the Responder.
  if (!isAuthenticated) return null

  // The chat composer lives at the bottom of /messages; this launcher covered
  // its send button on mobile (user-reported). Hide it there.
  if (pathname?.startsWith('/messages') || pathname?.startsWith('/admin')) return null

  return (
    <>
      <button
        type="button"
        id="hn-ai-btn"
        className={`${s.round} ${s.assistant}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close the assistant' : 'Ask the assistant'}
        aria-expanded={open}
        data-tucked={tucked && !open}
        title="Ask the assistant"
      >
        {open ? <X size={22} /> : <Sparkles size={24} />}
      </button>

      {open && (
        <AIResponderPanel
          view={view}
          messages={messages}
          input={input}
          sending={sendMutation.isPending}
          needsHuman={needsHuman}
          handoffRequested={handoffRequested}
          rating={rating}
          conversationId={conversationId}
          sessions={sessionsQuery.data ?? []}
          sessionsLoading={sessionsQuery.isLoading}
          loadingSession={loadingSession}
          onInputChange={setInput}
          onSend={handleSend}
          onClose={() => setOpen(false)}
          onNewChat={resetToNewChat}
          onToggleHistory={() => setView((v) => (v === 'history' ? 'chat' : 'history'))}
          onSelectSession={handleSelectSession}
          onRequestHandoff={handleRequestHandoff}
          onRate={handleRate}
        />
      )}
    </>
  )
}
