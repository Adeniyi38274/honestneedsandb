'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForgotPassword } from '@/api/hooks/useAuth'
import { Field } from '@/components/account/Field'
import AuthFrame from '@/components/auth/AuthFrame'
import s from '@/components/auth/auth.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import { forgotPasswordSchema, type ForgotPasswordFormData } from '@/utils/validationSchemas'

const PAUSE = 30

export default function ForgotPasswordPage() {
  const send = useForgotPassword()
  const mine = useAuthStore((st) => st.user?.email)
  const [sentTo, setSentTo] = useState('')
  const [wait, setWait] = useState(0)
  const { register, handleSubmit, control, formState, setValue, getValues } = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  })
  const email = useWatch({ control, name: 'email' })

  // People also come here from Settings to change a password they know.
  useEffect(() => {
    if (mine && !getValues('email')) setValue('email', mine)
  }, [mine, getValues, setValue])

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait(wait - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  const request = (to: string) =>
    send.mutate(
      { email: to },
      {
        onSuccess: () => {
          setSentTo(to)
          setWait(PAUSE)
        },
      }
    )

  const problem = send.isError && (
    <p className={s.problem} role="alert">
      {send.error.message}
    </p>
  )
  const corner = <Link href={mine ? '/settings/security' : '/login'}>{mine ? 'Back to settings' : 'Back to log in'}</Link>

  if (sentTo)
    return (
      <AuthFrame open={0.8} corner={corner}>
        <h1>Check your email</h1>
        <p className={s.lead} role="status">
          If <strong>{sentTo}</strong> has an account, a link to set a new password is on its way. It works for 24 hours. Look in your spam folder if you don’t see it.
        </p>
        <div className={s.stack}>
          {problem}
          <Button size="xl" fullWidth variant="secondary" disabled={wait > 0} isLoading={send.isPending} onClick={() => request(sentTo)}>
            {wait > 0 ? `Send it again in ${wait}s` : 'Send it again'}
          </Button>
          <Button size="xl" fullWidth variant="ghost" onClick={() => setSentTo('')}>
            Use a different email
          </Button>
        </div>
      </AuthFrame>
    )

  return (
    <AuthFrame open={/\S+@\S+\.\S+/.test(email) ? 0.5 : 0.2} corner={corner}>
      <h1>{mine ? 'Change your password' : 'Reset your password'}</h1>
      <p className={s.lead}>We’ll email you a link to set a new one.</p>
      <form method="post" className={s.fields} noValidate onSubmit={handleSubmit((v) => request(v.email))}>
        <Field label="Email" type="email" inputMode="email" autoComplete="email" error={formState.errors.email?.message} {...register('email')} />
        {problem}
        <Button type="submit" size="xl" fullWidth isLoading={send.isPending}>
          Send the link
        </Button>
      </form>
      <p className={s.after}>
        Can’t get into that inbox? <Link href="/contact">Contact us</Link>
      </p>
    </AuthFrame>
  )
}
