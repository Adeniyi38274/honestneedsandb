'use client'

import React, { useEffect, useRef, useState } from 'react'
import { Mic, Pause, Play, Square, Video } from 'lucide-react'
import { toast } from 'react-toastify'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { useSubmitPrayer } from '@/api/hooks/usePrayers'
import { AudioRecorder, VideoRecorder, formatDuration } from '@/lib/mediaRecorder'
import { useAuthStore } from '@/store/authStore'
import s from './detail.module.css'

type Kind = 'tap' | 'text' | 'voice' | 'video'
/** What the organizer allows. Anything not mentioned is allowed. */
export type PrayerRules = Partial<Record<'allow_text_prayers' | 'allow_voice_prayers' | 'allow_video_prayers' | 'anonymous_prayers' | 'require_approval' | 'prayers_public', boolean>>
const LONGEST = 60
const KINDS: [Kind, string][] = [
  ['tap', 'Quiet'],
  ['text', 'Written'],
  ['voice', 'Voice'],
  ['video', 'Video'],
]

/** Records sound or video, shows it back, and always lets go of the mic and camera. */
function Recorder({ kind, onReady }: { kind: 'voice' | 'video'; onReady: (blob: Blob | null) => void }) {
  const recorder = useRef<AudioRecorder | VideoRecorder | null>(null)
  const preview = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'idle' | 'recording' | 'paused' | 'done'>('idle')
  const [seconds, setSeconds] = useState(0)
  const [url, setUrl] = useState<string | null>(null)

  const stopNow = useRef<() => void>(() => {})

  // Leaving mid-recording switches the mic and camera off.
  useEffect(() => () => recorder.current?.cancel(), [])
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url])

  const start = async () => {
    const options = {
      onProgress: (n: number) => {
        setSeconds(Math.min(n, LONGEST))
        if (n >= LONGEST) stopNow.current()
      },
    }
    try {
      if (kind === 'video') {
        const r = new VideoRecorder(options)
        recorder.current = r
        await r.start(preview.current ?? undefined)
      } else {
        const r = new AudioRecorder(options)
        recorder.current = r
        await r.start()
      }
      setState('recording')
    } catch {
      recorder.current = null
      toast.error(`We couldn’t use your ${kind === 'video' ? 'camera' : 'microphone'}. Check your browser’s permission for this site.`)
    }
  }
  const stop = async () => {
    const r = recorder.current
    if (!r) return
    recorder.current = null
    const blob = r instanceof VideoRecorder ? await r.stop(preview.current ?? undefined) : await r.stop()
    setUrl(URL.createObjectURL(blob))
    setState('done')
    onReady(blob)
  }
  useEffect(() => {
    stopNow.current = () => void stop()
  })
  const pause = () => {
    if (state === 'paused') recorder.current?.resume()
    else recorder.current?.pause()
    setState(state === 'paused' ? 'recording' : 'paused')
  }
  const again = () => {
    setUrl(null)
    setSeconds(0)
    setState('idle')
    onReady(null)
  }

  const live = state === 'recording' || state === 'paused'
  return (
    <div className={s.recorder}>
      {/* Stays in the page while idle so the camera has somewhere to show. */}
      {kind === 'video' && state !== 'done' && <video ref={preview} autoPlay muted playsInline data-live={live || undefined} />}
      {live && (
        <p aria-live="off">
          {state === 'paused' ? 'Paused at' : 'Recording'} {formatDuration(seconds)} of {formatDuration(LONGEST)}
        </p>
      )}
      {url && (kind === 'video' ? <video src={url} controls playsInline data-live /> : <audio src={url} controls />)}
      <div className={s.row}>
        {state === 'idle' && (
          <Button type="button" variant="secondary" icon={kind === 'video' ? <Video size={20} /> : <Mic size={20} />} onClick={start}>
            Start recording
          </Button>
        )}
        {live && (
          <>
            <Button type="button" variant="danger" icon={<Square size={18} />} onClick={stop}>
              Finish
            </Button>
            <Button type="button" variant="ghost" icon={state === 'paused' ? <Play size={18} /> : <Pause size={18} />} onClick={pause}>
              {state === 'paused' ? 'Resume' : 'Pause'}
            </Button>
          </>
        )}
        {state === 'done' && (
          <Button type="button" variant="ghost" onClick={again}>
            Record again
          </Button>
        )}
      </div>
    </div>
  )
}

function PrayerForm({ campaignId, rules, onDone }: { campaignId: string; rules: PrayerRules; onDone: () => void }) {
  const kinds = KINDS.filter(([k]) => k === 'tap' || rules[`allow_${k}_prayers`] !== false)
  const unnamed = rules.anonymous_prayers !== false
  const [kind, setKind] = useState<Kind>('tap')
  const [text, setText] = useState('')
  const [recording, setRecording] = useState<Blob | null>(null)
  const [anonymous, setAnonymous] = useState(unnamed)
  const account = useAuthStore((x) => x.user?.displayName)
  const [typed, setName] = useState<string | null>(null)
  const name = typed ?? account ?? ''
  const { mutate: submit, isPending } = useSubmitPrayer()

  const ready = kind === 'tap' || ((kind === 'text' ? !!text.trim() : !!recording) && (anonymous || !!name.trim()))

  const send = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ready) return
    const file = recording && new File([recording], 'prayer.webm', { type: recording.type })
    submit(
      {
        campaignId,
        data: {
          type: kind,
          text_content: kind === 'text' ? text.trim() : undefined,
          audio_file: kind === 'voice' && file ? file : undefined,
          video_file: kind === 'video' && file ? file : undefined,
          is_anonymous: kind === 'tap' || anonymous,
          supporter_name: kind !== 'tap' && !anonymous ? name.trim() || undefined : undefined,
        },
      },
      // On an error the pop-up stays open with everything still in it.
      { onSuccess: onDone }
    )
  }

  return (
    <form className={s.form} onSubmit={send}>
      <div className={s.segments} role="radiogroup" aria-label="Kind of prayer">
        {kinds.map(([value, label]) => (
          <label key={value}>
            <input
              type="radio"
              name="prayer-kind"
              checked={kind === value}
              onChange={() => {
                setKind(value)
                setRecording(null)
              }}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {kind === 'tap' && <p>Hold this person in mind for a moment, then send. Only the count is shown, never your name.</p>}
      {kind === 'text' && (
        <label>
          Your prayer
          <textarea rows={6} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
      )}
      {(kind === 'voice' || kind === 'video') && <Recorder key={kind} kind={kind} onReady={setRecording} />}

      {kind !== 'tap' && (
        <>
          {unnamed && (
            <label className={s.check}>
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
              Send without my name
            </label>
          )}
          {!anonymous && (
            <label>
              Name to show
              <input type="text" maxLength={100} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
          )}
        </>
      )}
      {kind !== 'tap' && (rules.prayers_public === false || rules.require_approval) && (
        <p>{rules.prayers_public === false ? 'Only the organizer will see it.' : 'The organizer reads each prayer before it shows on the page.'}</p>
      )}
      <Button type="submit" size="lg" fullWidth disabled={!ready} isLoading={isPending}>
        Send prayer
      </Button>
    </form>
  )
}

interface PrayerModalProps {
  campaignId: string
  campaignTitle?: string
  isOpen: boolean
  onClose: () => void
  rules?: PrayerRules
}

const PrayerModal: React.FC<PrayerModalProps> = ({ campaignId, isOpen, onClose, rules = {} }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Send a prayer">
    <PrayerForm campaignId={campaignId} rules={rules} onDone={onClose} />
  </Modal>
)

export { PrayerModal }
export default PrayerModal
