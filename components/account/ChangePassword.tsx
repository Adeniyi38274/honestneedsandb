'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useChangePassword } from '@/api/hooks/useAuth'
import PasswordRules from '@/components/auth/PasswordRules'
import { Button } from '@/components/ui/Button'
import { PASSWORD_RULES } from '@/utils/validationSchemas'
import { PasswordField } from './Field'
import s from './account.module.css'

/** For someone who knows their password. Everyone else is pointed at the emailed link. */
export default function ChangePassword({ email, onDone }: { email?: string; onDone: () => void }) {
  const change = useChangePassword()
  const [now, setNow] = useState('')
  const [next, setNext] = useState('')
  const [tried, setTried] = useState(false)
  const strong = PASSWORD_RULES.every(([, test]) => test.test(next))
  const nextError = !strong ? 'Your password still needs the items below' : next === now ? 'Choose a password you aren’t using now' : undefined

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (now && !nextError) change.mutate({ currentPassword: now, newPassword: next }, { onSuccess: onDone })
  }

  return (
    <form method="post" className={s.form} noValidate onSubmit={submit}>
      <input type="email" name="username" autoComplete="username" value={email ?? ''} readOnly hidden />
      <PasswordField
        label="Current password"
        autoComplete="current-password"
        aside={<Link href="/forgot-password">Forgot it?</Link>}
        value={now}
        error={tried && !now ? 'Enter the password you use now' : undefined}
        onChange={(e) => setNow(e.target.value)}
      />
      <PasswordField label="New password" autoComplete="new-password" value={next} error={tried ? nextError : undefined} onChange={(e) => setNext(e.target.value)} />
      <PasswordRules password={next} />
      {change.isError && (
        <p className={s.problem} role="alert">
          {change.error.message}
        </p>
      )}
      <Button type="submit" size="xl" fullWidth isLoading={change.isPending}>
        Save password
      </Button>
      <p style={{ margin: 0, fontSize: 16, color: '#4d5a52' }}>You’ll stay logged in here. Every other device will be logged out.</p>
    </form>
  )
}
