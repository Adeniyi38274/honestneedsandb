'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useCheckEmailExists, useRegister } from '@/api/hooks/useAuth'
import { Field, PasswordField } from '@/components/account/Field'
import AuthFrame from '@/components/auth/AuthFrame'
import PasswordRules from '@/components/auth/PasswordRules'
import s from '@/components/auth/auth.module.css'
import { Button } from '@/components/ui/Button'
import { rememberReturn } from '@/lib/returnTo'
import { PASSWORD_RULES, registerSchema, type RegisterFormData } from '@/utils/validationSchemas'

export default function RegisterPage() {
  const signUp = useRegister()
  const checkEmail = useCheckEmailExists()
  const [step, setStep] = useState(0)
  const [taken, setTaken] = useState('')
  const title = useRef<HTMLHeadingElement>(null)
  const { register, handleSubmit, trigger, control, getValues, clearErrors, formState } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '', acceptTerms: false },
  })
  const { errors } = formState
  const [name, email, password, agreed] = useWatch({ control, name: ['displayName', 'email', 'password', 'acceptTerms'] })

  useEffect(() => rememberReturn(new URLSearchParams(window.location.search).get('redirect')), [])

  const go = (to: number) => {
    setStep(to)
    requestAnimationFrame(() => title.current?.focus())
  }

  const next = async () => {
    if (!(await trigger(['displayName', 'email'], { shouldFocus: true }))) return
    const wanted = getValues('email')
    // Better to say so now than after someone has invented a password.
    if (await checkEmail.mutateAsync({ email: wanted })) setTaken(wanted)
    else go(1)
  }

  const met = PASSWORD_RULES.filter(([, test]) => test.test(password)).length
  const open = signUp.isSuccess
    ? 1
    : step === 0
      ? 0.12 + (name.trim().length > 1 ? 0.18 : 0) + (/\S+@\S+\.\S+/.test(email) ? 0.18 : 0)
      : 0.48 + (met / PASSWORD_RULES.length) * 0.34 + (agreed ? 0.18 : 0)

  return (
    <AuthFrame
      open={open}
      corner={
        <>
          Have an account? <Link href="/login">Log in</Link>
        </>
      }
    >
      <p className={s.count} style={{ '--done': `${(step + 1) * 50}%` } as CSSProperties}>
        <i aria-hidden /> Step {step + 1} of 2
      </p>
      <h1 ref={title} tabIndex={-1}>
        {step === 0 ? 'Create your account' : 'Choose a password'}
      </h1>
      <p className={s.lead}>
        {step === 0 ? 'It’s free. Ask for help, give it, or both.' : (
          <>
            You’ll log in with <strong>{email}</strong>
          </>
        )}
      </p>

      <form
        method="post"
        noValidate
        key={step}
        data-turn=""
        className={s.fields}
        onSubmit={
          step === 0
            ? (e) => {
                e.preventDefault()
                void next()
              }
            : handleSubmit((v) => signUp.mutate({ email: v.email, displayName: v.displayName, password: v.password }))
        }
      >
        {step === 0 ? (
          <>
            <Field label="Your name" autoComplete="name" hint="Shown when you post, comment or give." error={errors.displayName?.message} {...register('displayName', { onChange: () => clearErrors('displayName') })} />
            <Field label="Email" type="email" inputMode="email" autoComplete="email" error={errors.email?.message} {...register('email', { onChange: () => clearErrors('email') })} />
            {taken && taken === email && (
              <p className={s.problem} role="alert">
                There’s already an account with this email. <Link href="/login">Log in</Link> or <Link href="/forgot-password">reset your password</Link>.
              </p>
            )}
            <Button type="submit" size="xl" fullWidth isLoading={checkEmail.isPending}>
              Continue
            </Button>
          </>
        ) : (
          <>
            {/* Lets password managers save the login against the right email */}
            <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
            <PasswordField label="Password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
            <PasswordRules password={password} />
            <label className={s.terms}>
              <input type="checkbox" aria-invalid={errors.acceptTerms ? true : undefined} {...register('acceptTerms')} />
              <span>
                I agree to the{' '}
                <Link href="/terms" target="_blank">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link href="/privacy-policy" target="_blank">
                  Privacy Policy
                </Link>
              </span>
              {errors.acceptTerms && <small role="alert">{errors.acceptTerms.message}</small>}
            </label>
            {signUp.isError && (
              <p className={s.problem} role="alert">
                {signUp.error.message}
              </p>
            )}
            <div className={s.row}>
              <Button variant="secondary" size="xl" onClick={() => go(0)} type="button">
                Back
              </Button>
              <Button type="submit" variant="gold" size="xl" isLoading={signUp.isPending || signUp.isSuccess}>
                Create account
              </Button>
            </div>
          </>
        )}
      </form>
    </AuthFrame>
  )
}
