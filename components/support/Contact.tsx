'use client'

import { useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Copy, HeartHandshake, Mail, MessagesSquare, Phone } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'react-toastify'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { supportService, type TicketCategory } from '@/services/supportService'
import { useAuthStore } from '@/store/authStore'
import { EMAIL, PHONE, looksPrivate } from './data'
import s from './support.module.css'

const ABOUT: [value: string, category: TicketCategory][] = [
  ['General question', 'other'],
  ['Help with a campaign', 'campaign'],
  ['Sponsoring', 'other'],
  ['A refund or dispute', 'payment'],
  ['Something else', 'other'],
]

/** Members’ notes go straight to our team. Everyone else’s open in their own email app. */
export default function Contact() {
  const router = useRouter()
  const { user, isAuthenticated: signedIn } = useAuthStore()
  const card = useRef<HTMLDivElement>(null)
  useScrollProgress(card, (p) => card.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.9, end: () => 0, calm: 0.45 })
  const form = useRef<HTMLFormElement>(null)
  const [name, setName] = useState('')
  const [about, setAbout] = useState(ABOUT[0][0])
  const [words, setWords] = useState('')
  const [wrong, setWrong] = useState<Record<string, string>>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [opened, setOpened] = useState(false)

  const send = async (e: FormEvent) => {
    e.preventDefault()
    const errors: Record<string, string> = {}
    if (!signedIn && !name.trim()) errors.name = 'Enter your name'
    if (words.trim().length < 5) errors.words = 'Write your message first'
    setWrong(errors)
    setError('')
    if (Object.keys(errors).length) {
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    if (!signedIn) {
      window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(about)}&body=${encodeURIComponent(`${words.trim()}\n\n${name.trim()}`)}`
      setOpened(true)
      return
    }
    setBusy(true)
    try {
      const { ticket } = await supportService.create({ subject: about, body: words.trim(), category: ABOUT.find(([x]) => x === about)?.[1] })
      toast.success('We’ve got your message')
      router.push(`/support/${ticket._id}`)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Your message didn’t send. Try again.'))
      setBusy(false)
    }
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${words.trim()}\n\n${name.trim()}`)
      toast.success('Message copied')
    } catch {
      toast.error('That didn’t copy. Select the message and copy it yourself.')
    }
  }
  return (
    <div className={a.page} data-quiet="">
      <div className={`${a.wrap} ${s.lead}`}>
        <div>
          <h1 data-words="">Write to us</h1>
          <p className={a.lead}>A person reads every message. We usually answer within two working days.</p>
          <ul className={s.ways}>
            <li>
              <a href={`mailto:${EMAIL}`}>
                <Mail size={24} aria-hidden /> {EMAIL}
              </a>
            </li>
            <li>
              <a href={`tel:+1${PHONE.replace(/\D/g, '')}`}>
                <Phone size={24} aria-hidden /> {PHONE}
              </a>
            </li>
            {signedIn && (
              <li>
                <Link href="/support">
                  <MessagesSquare size={24} aria-hidden /> Your messages to us
                </Link>
              </li>
            )}
          </ul>
          <div ref={card} className={s.cardBox} aria-hidden="true">
            <div className={s.card}>
              <div>
                <p data-empty={!words || undefined}>{words}</p>
                <span>
                  <b>Honest Need</b>
                  <b>{about}</b>
                  <b>{`From ${(signedIn ? user?.displayName : name) || 'you'}`}</b>
                </span>
              </div>
              <span className={s.stamp}>
                <HeartHandshake />
              </span>
            </div>
          </div>
        </div>
        <form ref={form} className={s.form} noValidate onSubmit={send}>
          {!signedIn && <Field label="Your name" autoComplete="name" value={name} error={wrong.name} onChange={(e) => setName(e.target.value)} />}
          <SelectField label="What’s it about?" value={about} onChange={setAbout} options={ABOUT.map(([x]) => [x, x])} />
          <TextField label="Your message" rows={8} maxLength={signedIn ? 10_000 : 1500} value={words} error={wrong.words} onChange={(e) => setWords(e.target.value)} />
          {looksPrivate(words) && <p className={s.warn}>Please leave out card and Social Security numbers. We don’t need them to help you.</p>}
          {error && (
            <p className={a.problem} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="xl" variant="gold" isLoading={busy} style={{ justifySelf: 'start' }}>
            {signedIn ? 'Send' : 'Open in my email'}
          </Button>
          {!signedIn &&
            (opened ? (
              <div role="status" className={s.warn} style={{ display: 'grid', gap: 12 }}>
                <p>Your email app should have opened. Press send there to finish. If nothing opened, copy your message and email it to {EMAIL}.</p>
                <Button size="lg" variant="outline" icon={<Copy size={18} />} onClick={copy} style={{ justifySelf: 'start' }}>
                  Copy message
                </Button>
              </div>
            ) : (
              <p className={a.soft}>
                Have an account?{' '}
                <Link className={a.link} href="/login?redirect=%2Fcontact">
                  Log in
                </Link>{' '}
                to send it from here and keep our reply.
              </p>
            ))}
        </form>
      </div>
    </div>
  )
}
