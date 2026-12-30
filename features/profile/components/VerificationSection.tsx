'use client'

import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Building2, Check, Mail, Phone, ShieldCheck, Users, type LucideIcon } from 'lucide-react'
import { toast } from 'react-toastify'
import { useSendEmailLink, useSendPhoneCode, useVerificationStatus, useVerifyPhone } from '@/api/hooks/useVerification'
import s from '@/components/account/account.module.css'
import { Field } from '@/components/account/Field'
import { Button } from '@/components/ui/Button'
import type { ProfileDashboard } from '@/types/profile'

function Line({ icon: Icon, name, note, done, action, children }: { icon: LucideIcon; name: string; note: string; done: boolean; action?: ReactNode; children?: ReactNode }) {
  return (
    <li>
      <div className={s.row}>
        <Icon size={24} aria-hidden />
        <span>
          {name}
          <small>{note}</small>
        </span>
        {done ? (
          <em style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Check size={20} strokeWidth={3} aria-hidden /> Verified
          </em>
        ) : (
          action
        )}
      </div>
      {!done && children && <div className={s.extra}>{children}</div>}
    </li>
  )
}

export default function VerificationSection({ data }: { data: ProfileDashboard }) {
  const status = useVerificationStatus()
  const badges = status.data?.badges ?? data.verification.badges
  const score = status.data?.trust_score ?? data.verification.trust_score
  const review = status.data?.latest_submission
  const waiting = review?.status === 'pending'
  const email = useSendEmailLink()
  const emailed = email.isSuccess && email.data.sent

  return (
    <section>
      <div className={s.climb}>
        <div>
          <p className={s.score}>
            <strong>{score}</strong>
            <span>
              out of 100
              <br />
              trust score
            </span>
          </p>
          <div className={s.bar} style={{ '--to': `${Math.max(0, Math.min(100, score))}%`, marginTop: 28 } as CSSProperties}>
            <i />
          </div>
        </div>
        <div>
          <h2>Show people you’re really you</h2>
          <p className={s.lead}>Each check raises your score. Your ID is never shown to other people.</p>
        </div>
      </div>

      <ul className={s.rows} style={{ marginTop: 56 }}>
        <Line
          icon={Mail}
          name="Email"
          note={badges.email_verified || !emailed ? data.identity.email : `We sent a link to ${data.identity.email}. Open it to finish, and look in your spam folder if you don’t see it.`}
          done={badges.email_verified}
          action={
            <Button variant={emailed ? 'ghost' : 'primary'} isLoading={email.isPending} onClick={() => email.mutate()}>
              {emailed ? 'Send again' : 'Verify'}
            </Button>
          }
        />
        <PhoneLine done={badges.phone_verified} saved={data.identity.phone} />
        <Line
          icon={ShieldCheck}
          name="Identity"
          done={badges.identity_verified}
          note={
            badges.identity_verified
              ? 'Your ID has been checked'
              : waiting
                ? 'We’re checking your ID and will tell you when it’s done'
                : review?.status === 'rejected' || review?.status === 'needs_more_info'
                  ? review.rejection_reason || review.review_notes || 'We couldn’t confirm your last ID. Please send it again.'
                  : 'A photo of your ID and one of your face'
          }
          action={
            waiting ? (
              <em>In review</em>
            ) : (
              <Button as="link" href="/verify/identity">
                {review ? 'Send again' : 'Start'}
              </Button>
            )
          }
        />
        <Line icon={Users} name="Community" note="Given by our team to people their community vouches for" done={badges.community_verified} />
        <Line icon={Building2} name="Nonprofit" note="Given by our team to registered nonprofits" done={badges.nonprofit_verified} />
      </ul>
    </section>
  )
}

/** Adds a number and proves it, in one place. */
function PhoneLine({ done, saved }: { done: boolean; saved: string | null }) {
  const send = useSendPhoneCode()
  const check = useVerifyPhone()
  const [open, setOpen] = useState(false)
  const [phone, setPhone] = useState(saved ?? '')
  const [sentTo, setSentTo] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [testCode, setTestCode] = useState('')

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault()
    const number = phone.trim()
    if (number.replace(/\D/g, '').length < 10) return setError('Enter your full number, with area code')
    setError('')
    try {
      const reply = await send.mutateAsync(number)
      setSentTo(number)
      setCode('')
      // Only a test server hands the code back, because it can't send texts
      setTestCode(reply.debug_code ?? '')
    } catch {
      /* the app shows why */
    }
  }

  const confirm = async (e: FormEvent) => {
    e.preventDefault()
    if (code.length < 6) return setError('Enter all 6 digits')
    setError('')
    try {
      await check.mutateAsync(code)
      toast.success('Your phone is verified')
    } catch {
      setCode('')
    }
  }

  return (
    <Line
      icon={Phone}
      name="Phone"
      note={done ? 'Your number has been confirmed' : 'We’ll text you a code'}
      done={done}
      action={
        !open && (
          <Button onClick={() => setOpen(true)} aria-expanded={false}>
            Verify
          </Button>
        )
      }
    >
      {open &&
        (sentTo ? (
          <form className={s.extra} onSubmit={confirm} noValidate>
            {testCode && (
              <p className={s.good}>
                Test mode: no text was sent. Your code is {testCode}
              </p>
            )}
            <Field
              label={`Code sent to ${sentTo}`}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={6}
              value={code}
              error={error}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            />
            <div className={s.buttons}>
              <Button type="submit" size="lg" isLoading={check.isPending}>
                Confirm
              </Button>
              <Button type="button" variant="ghost" size="lg" isLoading={send.isPending} onClick={() => sendCode()}>
                Send a new code
              </Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setSentTo('')}>
                Change number
              </Button>
            </div>
          </form>
        ) : (
          <form className={s.extra} onSubmit={sendCode} noValidate>
            <Field label="Mobile number" type="tel" autoComplete="tel" autoFocus value={phone} error={error} onChange={(e) => setPhone(e.target.value)} />
            <div className={s.buttons}>
              <Button type="submit" size="lg" isLoading={send.isPending}>
                Text me a code
              </Button>
            </div>
          </form>
        ))}
    </Line>
  )
}
