'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useLogin } from '@/api/hooks/useAuth'
import { Field, PasswordField } from '@/components/account/Field'
import AuthFrame from '@/components/auth/AuthFrame'
import s from '@/components/auth/auth.module.css'
import { Button } from '@/components/ui/Button'
import { clearSessionArtifacts } from '@/lib/api'
import { rememberReturn, takeReturn } from '@/lib/returnTo'
import { useAuthStore } from '@/store/authStore'
import { loginSchema, type LoginFormData } from '@/utils/validationSchemas'

const ENDED: Record<string, string> = {
  '1': 'Please log in again to carry on.',
  ended: 'You were logged out of this device. Log in to carry on.',
  suspended: 'This account has been suspended. Contact us below if you think that’s a mistake.',
  closed: 'This account is closed. Contact us below if you’d like it back.',
}

export default function LoginPage() {
  const login = useLogin()
  const [why, setWhy] = useState<string>()
  const router = useRouter()
  const { isAuthenticated, user } = useAuthStore()
  const { register, handleSubmit, control, formState } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })
  const [email, password] = useWatch({ control, name: ['email', 'password'] })

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    rememberReturn(params.get('redirect'))
    if (!params.has('expired')) return
    // The saved session was refused. Clear every trace, cookies included, so
    // proxy.ts can't bounce this person back to a page that won't load.
    clearSessionArtifacts()
    const reason = params.get('expired') ?? ''
    const t = setTimeout(() => setWhy(reason === 'changed' ? undefined : (ENDED[reason] ?? ENDED['1'])))
    return () => clearTimeout(t)
  }, [])

  // Some phones drop the cookie that guards pages after a week, though the login
  // itself is fine. It has just been restored, so carry on without asking again.
  const enter = isAuthenticated && !login.isSuccess && user ? user.role : null
  useEffect(() => {
    if (enter && !new URLSearchParams(window.location.search).has('expired')) router.replace(takeReturn(enter))
  }, [enter, router])

  const open = login.isSuccess ? 1 : 0.3 + (/\S+@\S+\.\S+/.test(email) ? 0.3 : 0) + (password ? 0.25 : 0)

  return (
    <AuthFrame
      open={open}
      corner={
        <>
          New here? <Link href="/register">Create an account</Link>
        </>
      }
    >
      <h1>Welcome back</h1>
      <form method="post" className={s.fields} noValidate onSubmit={handleSubmit(({ email = '', password = '' }) => login.mutate({ email, password }))}>
        {why && !login.isError && <p className={s.problem}>{why}</p>}
        <Field label="Email" type="email" inputMode="email" autoComplete="username" error={formState.errors.email?.message} {...register('email')} />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          aside={<Link href="/forgot-password">Forgot password?</Link>}
          error={formState.errors.password?.message}
          {...register('password')}
        />
        {login.isError && (
          <p className={s.problem} role="alert">
            {login.error.message}
          </p>
        )}
        <Button type="submit" size="xl" fullWidth isLoading={login.isPending || login.isSuccess}>
          Log in
        </Button>
      </form>
      <p className={s.after}>
        Trouble logging in? <Link href="/contact">Contact us</Link>
      </p>
    </AuthFrame>
  )
}
