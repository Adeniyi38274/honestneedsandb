'use client'

import { useState, type FormEvent } from 'react'
import { useCloseAccount } from '@/api/hooks/useAuth'
import { Button } from '@/components/ui/Button'
import { PasswordField } from './Field'
import s from './account.module.css'

export default function CloseAccount({ email, onKeep }: { email?: string; onKeep: () => void }) {
  const close = useCloseAccount()
  const [password, setPassword] = useState('')
  const [tried, setTried] = useState(false)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (password) close.mutate(password)
  }
  return (
    <form method="post" className={s.form} noValidate onSubmit={submit}>
      <ul style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 8 }}>
        <li>You’ll be logged out everywhere and your profile will be hidden.</li>
        <li>Any live campaigns will be paused, so nobody can give to them.</li>
        <li>Your donation records stay, because the people you gave to need them.</li>
        <li>You can’t sign up again with this email. Contact us if you’d like the account back.</li>
      </ul>
      <input type="email" name="username" autoComplete="username" value={email ?? ''} readOnly hidden />
      <PasswordField label="Your password" autoComplete="current-password" value={password} error={tried && !password ? 'Enter your password to close your account' : undefined} onChange={(e) => setPassword(e.target.value)} />
      {close.isError && (
        <p className={s.problem} role="alert">
          {close.error.message}
        </p>
      )}
      <div className={s.buttons}>
        <Button type="button" size="lg" onClick={onKeep}>
          Keep my account
        </Button>
        <Button type="submit" variant="danger" size="lg" isLoading={close.isPending || close.isSuccess}>
          Close account
        </Button>
      </div>
    </form>
  )
}
