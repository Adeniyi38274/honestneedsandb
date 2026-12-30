'use client'

/**
 * The assistant's chat panel: what's been said, suggested questions, links into
 * the app, and passing the chat to a person. All state lives in the widget.
 */

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, History, Send, SquarePen, Star, X } from 'lucide-react'
import type { ResponderMessage, ResponderSessionSummary } from '@/types/ai'
import s from './assistant.module.css'

const STARTERS = [
  'What should I do next?',
  'How can I improve my campaign?',
  'How do I get more donations?',
  'How do share rewards work?',
]

export interface AIResponderPanelProps {
  view: 'chat' | 'history'
  messages: ResponderMessage[]
  input: string
  sending: boolean
  needsHuman: boolean
  handoffRequested: boolean
  rating: number | null
  conversationId: string | null
  sessions: ResponderSessionSummary[]
  sessionsLoading: boolean
  loadingSession: boolean
  onInputChange: (value: string) => void
  onSend: (text?: string) => void
  onClose: () => void
  onNewChat: () => void
  onToggleHistory: () => void
  onSelectSession: (conversationId: string) => void
  onRequestHandoff: () => void
  onRate: (rating: number) => void
}

function when(iso: string | null): string {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''
}

const Asks = ({ list, onPick, busy }: { list: string[]; onPick: (q: string) => void; busy: boolean }) => (
  <ul className={s.asks}>
    {list.map((q) => (
      <li key={q}>
        <button type="button" disabled={busy} onClick={() => onPick(q)}>
          {q} <ArrowRight size={20} aria-hidden />
        </button>
      </li>
    ))}
  </ul>
)

export default function AIResponderPanel(props: AIResponderPanelProps) {
  const { view, messages, input, sending, needsHuman, handoffRequested, rating, conversationId, sessions, sessionsLoading, loadingSession, onInputChange, onSend, onClose, onNewChat, onToggleHistory, onSelectSession, onRequestHandoff, onRate } = props
  const past = view === 'history'
  const body = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const last = [...messages].reverse().find((m) => m.role === 'assistant')

  // Keep the newest message in view.
  useEffect(() => {
    if (body.current) body.current.scrollTop = past ? 0 : body.current.scrollHeight
  }, [messages, sending, past])

  // Ready to type on a computer. On phones the keyboard would cover the panel.
  useEffect(() => {
    if (window.matchMedia('(min-width: 641px)').matches) box.current?.focus()
  }, [])

  return (
    <section
      className={s.panel}
      role="dialog"
      aria-label="Assistant"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose()
      }}
    >
      <header className={s.head}>
        {past && (
          <button type="button" onClick={onToggleHistory} aria-label="Back to the chat">
            <ArrowLeft size={22} aria-hidden />
          </button>
        )}
        <h2>{past ? 'Earlier chats' : 'Assistant'}</h2>
        {!past && (
          <>
            {messages.length > 0 && (
              <button type="button" disabled={sending} onClick={onNewChat} aria-label="Start a new chat" title="Start a new chat">
                <SquarePen size={21} aria-hidden />
              </button>
            )}
            <button type="button" disabled={sending} onClick={onToggleHistory} aria-label="Earlier chats" title="Earlier chats">
              <History size={22} aria-hidden />
            </button>
          </>
        )}
        <button type="button" onClick={onClose} aria-label="Close">
          <X size={22} aria-hidden />
        </button>
      </header>

      <div ref={body} className={s.body}>
        {past ? (
          sessionsLoading ? (
            <div className={s.wait} role="status" aria-label="Loading your chats" />
          ) : sessions.length === 0 ? (
            <p>You haven’t chatted with the assistant yet.</p>
          ) : (
            <ul className={s.asks}>
              {sessions.map((x) => (
                <li key={x.conversation_id}>
                  <button type="button" onClick={() => onSelectSession(x.conversation_id)}>
                    <span>
                      {x.title || 'Chat'}
                      <small>
                        {when(x.last_message_at)}
                        {x.last_message_at ? ', ' : ''}
                        {x.message_count} {x.message_count === 1 ? 'message' : 'messages'}
                      </small>
                    </span>
                    <ArrowRight size={20} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )
        ) : loadingSession ? (
          <div className={s.wait} role="status" aria-label="Opening that chat" />
        ) : messages.length === 0 ? (
          <div className={s.hello}>
            <div className={s.stack} aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <h3>What can I help you with?</h3>
            <p>Ask about campaigns, donations, sharing or getting verified. This is an AI, so it can make mistakes.</p>
            <Asks list={STARTERS} busy={sending} onPick={onSend} />
          </div>
        ) : (
          <>
            {messages.map((m, i) => (
              <p key={i} className={s.said} data-mine={m.role === 'user' || undefined}>
                {m.content}
              </p>
            ))}
            {!sending && !!last?.action_links?.length && (
              <nav className={s.links} aria-label="Pages that can help">
                {last.action_links.map((l) => (
                  <Link key={l.href} href={l.href} onClick={onClose}>
                    <span>
                      {l.label}
                      {l.description && <small>{l.description}</small>}
                    </span>
                    <ArrowRight size={20} aria-hidden />
                  </Link>
                ))}
              </nav>
            )}
            {!sending && !!last?.suggestions?.length && <Asks list={last.suggestions} busy={sending} onPick={onSend} />}
            {(needsHuman || handoffRequested) && (
              <p className={s.note} role="status">
                {handoffRequested ? 'We’ve passed this to our support team. They’ll get back to you.' : 'Our support team may be able to help more. Choose “Talk to a person” below.'}
              </p>
            )}
            {sending && (
              <div className={s.thinking} role="status" aria-label="Writing a reply">
                <i />
                <i />
                <i />
              </div>
            )}
          </>
        )}
      </div>

      {!past && (
        <footer className={s.foot}>
          <form
            className={s.write}
            onSubmit={(e) => {
              e.preventDefault()
              onSend()
            }}
          >
            <textarea
              ref={box}
              rows={1}
              maxLength={4000}
              aria-label="Your question"
              placeholder="Ask a question"
              value={input}
              onChange={(e) => onInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  onSend()
                }
              }}
            />
            <button type="submit" disabled={sending || !input.trim()} aria-label="Send">
              <Send size={22} aria-hidden />
            </button>
          </form>
          {conversationId && (
            <div className={s.after}>
              {handoffRequested ? (
                <span />
              ) : (
                <button type="button" onClick={onRequestHandoff}>
                  Talk to a person
                </button>
              )}
              <div role="group" aria-label="Rate this chat">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => onRate(n)} aria-label={`${n} out of 5`} aria-pressed={rating === n}>
                    <Star size={20} aria-hidden fill={rating && n <= rating ? '#ffc233' : 'none'} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </footer>
      )}
    </section>
  )
}
