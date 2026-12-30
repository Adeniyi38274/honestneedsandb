'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Film, Upload } from 'lucide-react'
import { toast } from 'react-toastify'
import a from '@/components/account/account.module.css'
import { Field, SelectField, Switch, TextField } from '@/components/account/Field'
import StatePage from '@/components/StatePage'
import { useMine, whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { uploadFileToCloudinary, videoService, type Video } from '@/services/videoService'
import s from './video.module.css'

const TYPES = ['video/mp4', 'video/quicktime', 'video/webm']
/** The file host's limit for one video. */
const MAX_MB = 100
const MAX_WORDS = 10_000
const MAX_SECONDS = 600
/** How long a file plays for, or 0 when this browser can't tell. */
const lengthOf = (file: File) =>
  new Promise<number>((done) => {
    const v = document.createElement('video')
    const url = URL.createObjectURL(file)
    const end = (n: number) => {
      URL.revokeObjectURL(url)
      done(Number.isFinite(n) ? n : 0)
    }
    const timer = setTimeout(() => end(0), 4000)
    v.preload = 'metadata'
    v.onloadedmetadata = () => (clearTimeout(timer), end(v.duration))
    v.onerror = () => (clearTimeout(timer), end(0))
    v.src = url
  })
const size = (bytes: number) => (bytes < 1e6 ? `${Math.max(1, Math.round(bytes / 1e3))} KB` : `${(bytes / 1048576).toFixed(1)} MB`)

/** Choose a file, watch it on the screen, say what it is, send it. */
export default function UploadVideo() {
  const qc = useQueryClient()
  const mine = useMine()
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [words, setWords] = useState('')
  const [campaign, setCampaign] = useState('')
  const [vets, setVets] = useState(false)
  const [sent, setSent] = useState<number | null>(null)
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState<Video | null>(null)
  const stop = useRef<AbortController | null>(null)
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview])
  useEffect(() => () => stop.current?.abort(), [])

  const busy = sent !== null
  // Closing the tab halfway would lose the upload.
  useEffect(() => {
    if (!busy) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [busy])

  const take = async (f?: File | null) => {
    if (!f || busy) return
    if (!TYPES.includes(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) return setError('That isn’t a video we can use. Choose an MP4, MOV or WebM file.')
    if (f.size > MAX_MB * 1048576) return setError(`That video is ${size(f.size)}. The most we can take is ${MAX_MB} MB.`)
    const seconds = await lengthOf(f)
    if (seconds > MAX_SECONDS + 1) return setError(`That video is ${Math.ceil(seconds / 60)} minutes long. Choose one under ${MAX_SECONDS / 60} minutes.`)
    setError('')
    setFile(f)
    if (!title) setTitle(f.name.replace(/\.[^/.]+$/, '').slice(0, 200))
  }

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (!file) return setError('Choose a video first')
    if (!title.trim()) return setError('Give your video a title')
    setError('')
    setSent(0)
    const control = new AbortController()
    stop.current = control
    try {
      const sign = await videoService.signUpload()
      if (control.signal.aborted) return
      await uploadFileToCloudinary(file, sign, { signal: control.signal, onProgress: setSent })
      if (control.signal.aborted) return
      const video = await videoService.create({ public_id: sign.stored_public_id || sign.public_id, title: title.trim(), description: words.trim(), is_veteran: vets, ...(campaign && { campaign_id: campaign }) })
      void qc.invalidateQueries({ queryKey: ['videos'] })
      setDone(video)
    } catch (err) {
      // Our own request failing has a useful message; the file host's doesn't.
      if (!control.signal.aborted) setError((err as { isAxiosError?: boolean })?.isAxiosError ? getApiErrorMessage(err, 'Your video didn’t upload. Try again.') : 'Your video didn’t upload. Check your connection, then try again.')
    } finally {
      stop.current = null
      setSent(null)
    }
  }
  const cancel = () => {
    stop.current?.abort()
    setSent(null)
    toast.info('Upload stopped. Your video and details are still here.')
  }

  if (done) {
    const live = done.status === 'published'
    return (
      <StatePage
        sign={<Film size={64} />}
        title={live ? 'Your video is up' : 'We have your video'}
        actions={
          <>
            <Button as="link" href={`/videos/${done._id}`} size="xl" variant="gold">
              Open your video
            </Button>
            <Button as="link" href="/videos" size="xl" variant="secondary">
              All videos
            </Button>
          </>
        }
      >
        {live ? 'Anyone can watch it now.' : 'It’s being prepared and checked. Other people will see it once it’s approved.'}
      </StatePage>
    )
  }

  const campaigns = mine.data?.campaigns.filter((c) => c.status !== 'rejected') ?? []
  return (
    <div className={a.page} data-quiet="">
      <div className={`${a.wrap} ${s.upload}`}>
        <div>
          <h1>Upload a video</h1>
          <p className={a.lead}>Show people a need, a thank-you, or help on its way.</p>
          <form noValidate onSubmit={send}>
            <Field label="Title" maxLength={200} value={title} disabled={busy} onChange={(e) => setTitle(e.target.value)} />
            <TextField label="What’s it about? (optional)" rows={5} maxLength={MAX_WORDS} value={words} disabled={busy} hint={words.length > MAX_WORDS - 1000 ? `${whole(MAX_WORDS - words.length)} characters left` : undefined} onChange={(e) => setWords(e.target.value)} />
            {campaigns.length > 0 && <SelectField label="Is it about one of your campaigns?" value={campaign} onChange={setCampaign} disabled={busy} options={[['', 'No'], ...campaigns.map((c): [string, string] => [c.id, c.title])]} />}
            <Switch label="It’s for veterans" hint="It’s also shown under Veterans." checked={vets} onChange={setVets} disabled={busy} />
            {error && (
              <p className={a.problem} role="alert">
                {error}
              </p>
            )}
            {busy ? (
              <div className={s.sending}>
                <p>
                  <span>{sent < 100 ? 'Uploading. Keep this page open.' : 'Almost there…'}</span>
                  <span>{sent}%</span>
                </p>
                <div className={a.bar} role="progressbar" aria-label="Upload" aria-valuenow={sent} aria-valuemin={0} aria-valuemax={100}>
                  <i style={{ width: `${sent}%`, transition: 'width 0.3s', animation: 'none' }} />
                </div>
                <Button type="button" variant="secondary" size="lg" onClick={cancel} style={{ justifySelf: 'start' }}>
                  Stop
                </Button>
              </div>
            ) : (
              <Button type="submit" size="xl" variant="gold" icon={Upload} style={{ justifySelf: 'start' }}>
                Upload video
              </Button>
            )}
          </form>
        </div>
        <div className={s.preview}>
          <div className={s.screen} data-ready={!!file || undefined} data-sending={busy || undefined}>
            <div
              className={s.glass}
              data-over={over || undefined}
              onDragOver={(e) => {
                e.preventDefault()
                setOver(true)
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setOver(false)
                take(e.dataTransfer.files[0])
              }}
            >
              {preview ? (
                <video src={preview} controls playsInline preload="metadata" aria-label="Your video" />
              ) : (
                <label className={s.pick}>
                  <Film size={48} aria-hidden />
                  Choose a video
                  <small>MP4, MOV or WebM, up to {MAX_MB} MB and 10 minutes</small>
                  <input type="file" accept={TYPES.join(',')} onChange={(e) => take(e.target.files?.[0])} />
                </label>
              )}
            </div>
          </div>
          {file && (
            <div className={s.file}>
              <span>
                {file.name}
                <small>{size(file.size)}</small>
              </span>
              {!busy && (
                <Button variant="secondary" onClick={() => setFile(null)}>
                  Change
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
