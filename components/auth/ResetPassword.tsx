'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useResetPassword } from '@/api/hooks/useAuth'
import { authService } from '@/api/services/authService'
import { PasswordField } from '@/components/account/Field'
import { Button } from '@/components/ui/Button'
import { PASSWORD_RULES, resetPasswordSchema, type ResetPasswordFormData } from '@/utils/validationSchemas'
import AuthFrame from './AuthFrame'
import PasswordRules from './PasswordRules'
import s from './auth.module.css'

/** Reached from the emailed link, as /reset-password?token=… or /reset-password/…. */
export default function ResetPassword({ token }: { token: string }) {
  const save = useResetPassword()
  const link = useQuery({
    queryKey: ['reset-link', token],
    queryFn: () => authService.verifyResetToken(token),
    enabled: !!token,
    retry: false,
    staleTime: Infinity,
  })
  const { register, handleSubmit, control, formState } = useForm<ResetPasswordFormData>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '' },
  })
  const password = useWatch({ control, name: 'password' })
  const met = PASSWORD_RULES.filter(([, test]) => test.test(password)).length
  const corner = <Link href="/login">Log in</Link>

  if (save.isSuccess)
    return (
      <AuthFrame open={1} corner={corner}>
        <h1>Your password is changed</h1>
        <p className={s.lead} role="status">
          Use the new one from now on.
        </p>
        <div className={s.stack}>
          <Button as="link" href="/login?expired=changed" size="xl" fullWidth>
            Log in
          </Button>
        </div>
      </AuthFrame>
    )

  if (token && link.isPending)
    return (
      <AuthFrame open={0.12} corner={corner}>
        <h1>Checking your link</h1>
        <p className={s.lead} role="status">
          This takes a moment.
        </p>
      </AuthFrame>
    )

  // Only a refusal means the link is spent. If the check itself failed, say so.
  if (link.data?.unreachable)
    return (
      <AuthFrame open={0.12} corner={corner}>
        <h1>We couldn’t check your link</h1>
        <p className={s.lead}>{link.data.error}</p>
        <div className={s.stack}>
          <Button size="xl" fullWidth isLoading={link.isFetching} onClick={() => link.refetch()}>
            Try again
          </Button>
        </div>
      </AuthFrame>
    )

  if (!link.data?.valid)
    return (
      <AuthFrame open={0.12} corner={corner}>
        <h1>This link has expired</h1>
        <p className={s.lead}>Links work once, and only for 24 hours. Ask for a new one and use the latest email.</p>
        <div className={s.stack}>
          <Button as="link" href="/forgot-password" size="xl" fullWidth>
            Send a new link
          </Button>
        </div>
      </AuthFrame>
    )

  return (
    <AuthFrame open={0.25 + (met / PASSWORD_RULES.length) * 0.6} corner={corner}>
      <h1>Set a new password</h1>
      {link.data.email && (
        <p className={s.lead}>
          For <strong>{link.data.email}</strong>
        </p>
      )}
      <form method="post" className={s.fields} noValidate onSubmit={handleSubmit((v) => save.mutate({ token, password: v.password }))}>
        {link.data.email && <input type="email" name="username" autoComplete="username" value={link.data.email} readOnly hidden />}
        <PasswordField label="New password" autoComplete="new-password" error={formState.errors.password?.message} {...register('password')} />
        <PasswordRules password={password} />
        {save.isError && (
          <p className={s.problem} role="alert">
            {save.error.message}
          </p>
        )}
        <Button type="submit" size="xl" fullWidth isLoading={save.isPending}>
          Save password
        </Button>
      </form>
    </AuthFrame>
  )
}
