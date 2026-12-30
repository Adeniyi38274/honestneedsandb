'use client'

import { useEffect, useRef, useState } from 'react'
import { ImagePlus, SendHorizontal, X } from 'lucide-react'
import { useUploadAttachment } from '@/api/hooks/useMessaging'
import { getApiErrorMessage } from '@/lib/api'
import { photoProblem } from '@/lib/images'
import type { MessageAttachment } from '@/types/messaging'
import s from './messages.module.css'

const MOST = 5

/** Where messages are written. If one doesn't send, the words come back. */
export default function Composer({ closed, editing, onSend, onCancel, onTyping }: { closed: string; editing?: string; onSend: (body: string, files: MessageAttachment[]) => Promise<void>; onCancel: () => void; onTyping: (on: boolean) => void }) {
  const [text, setText] = useState(editing ?? '')
  const [files, setFiles] = useState<MessageAttachment[]>([])
  const [problem, setProblem] = useState('')
  const upload = useUploadAttachment()
  const box = useRef<HTMLTextAreaElement>(null)
  const typing = useRef<{ on: boolean; at: number; timer?: ReturnType<typeof setTimeout> }>({ on: false, at: 0 })
  const tell = useRef(onTyping)
  useEffect(() => {
    tell.current = onTyping
  })
  const quiet = () => {
    clearTimeout(typing.current.timer)
    if (typing.current.on) tell.current(false)
    typing.current = { on: false, at: 0 }
  }
  useEffect(() => {
    const t = typing
    const say = tell
    return () => {
      clearTimeout(t.current.timer)
      if (t.current.on) say.current(false)
    }
  }, [])
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`
  }, [text])
  useEffect(() => {
    if (editing !== undefined) box.current?.focus()
  }, [editing])

  if (closed) return <p className={s.blocked}>{closed}</p>

  const ready = !!text.trim() || files.length > 0
  const send = async () => {
    if (!ready || upload.isPending) return
    const was = { text, files }
    quiet()
    setProblem('')
    if (editing === undefined) {
      setText('')
      setFiles([])
    }
    try {
      await onSend(was.text.trim(), was.files)
    } catch (e) {
      // Whatever was typed since stays, after the words that didn't go.
      setText((now) => (editing === undefined && now ? `${was.text}\n${now}` : was.text))
      setFiles(was.files)
      setProblem(getApiErrorMessage(e, 'That didn’t send. Try again.'))
    }
  }
  const add = async (list: FileList | null) => {
    const chosen = [...(list ?? [])]
    const room = MOST - files.length
    setProblem(chosen.length > room ? `You can send up to ${MOST} photos at a time` : '')
    for (const file of chosen.slice(0, room)) {
      const wrong = photoProblem(file)
      if (wrong) {
        setProblem(wrong)
        continue
      }
      try {
        const done = await upload.mutateAsync(file)
        setFiles((old) => [...old, done])
      } catch (e) {
        setProblem(getApiErrorMessage(e, `${file.name} didn’t upload. Try again.`))
      }
    }
  }
  return (
    <form
      className={s.composer}
      onSubmit={(e) => {
        e.preventDefault()
        void send()
      }}
    >
      {editing !== undefined && (
        <p>
          Editing your message{' '}
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
        </p>
      )}
      {problem && <p role="alert">{problem}</p>}
      {(files.length > 0 || upload.isPending) && (
        <ul>
          {files.map((f) => (
            <li key={f.url}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={f.url} alt={f.name || 'Photo to send'} />
              <button type="button" aria-label="Remove this photo" onClick={() => setFiles(files.filter((x) => x !== f))}>
                <X size={16} />
              </button>
            </li>
          ))}
          {upload.isPending && <li data-busy="">Adding</li>}
        </ul>
      )}
      <div>
        {editing === undefined && (
          <label className={s.round} title="Add photos">
            <ImagePlus size={24} aria-hidden />
            <span className="sr-only">Add photos</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={files.length >= MOST || upload.isPending}
              onChange={(e) => {
                void add(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
        )}
        <textarea
          ref={box}
          rows={1}
          aria-label="Message"
          placeholder="Write a message"
          maxLength={5000}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            const t = typing.current
            clearTimeout(t.timer)
            if (!e.target.value.trim()) return quiet()
            if (Date.now() - t.at > 2000) {
              t.on = true
              t.at = Date.now()
              onTyping(true)
            }
            t.timer = setTimeout(quiet, 3000)
          }}
          onBlur={quiet}
          onKeyDown={(e) => {
            // On a phone, Enter starts a new line; the button sends.
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && !window.matchMedia('(pointer: coarse)').matches) {
              e.preventDefault()
              void send()
            }
            if (e.key === 'Escape' && editing !== undefined) onCancel()
          }}
        />
        <button type="submit" className={s.round} data-send="" disabled={!ready || upload.isPending} aria-label={editing === undefined ? 'Send' : 'Save'}>
          <SendHorizontal size={24} />
        </button>
      </div>
    </form>
  )
}
