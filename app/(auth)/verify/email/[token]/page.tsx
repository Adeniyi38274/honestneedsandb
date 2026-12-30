'use client'

import { use } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { profileKeys } from '@/api/hooks/useProfile'
import { verificationKeys } from '@/api/hooks/useVerification'
import { verificationService } from '@/api/services/verificationService'
import AuthFrame from '@/components/auth/AuthFrame'
import s from '@/components/auth/auth.module.css'
import { Button } from '@/components/ui/Button'
import { useIsAuthenticated } from '@/store/authStore'

/** Reached from the "Confirm your email" link, on any device, logged in or not. */
export default function ConfirmEmailPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const client = useQueryClient()
  const here = useIsAuthenticated()
  const check = useQuery({
    queryKey: ['email-link', token],
    queryFn: async () => {
      const result = await verificationService.confirmEmailLink(token)
      if (result.ok) {
        client.invalidateQueries({ queryKey: verificationKeys.all })
        client.invalidateQueries({ queryKey: profileKeys.all })
      }
      return result
    },
    retry: false,
    staleTime: Infinity,
  })
  const next = here ? { href: '/profile?tab=verification', label: 'See your profile' } : { href: '/login', label: 'Log in' }
  const corner = <Link href={next.href}>{next.label}</Link>

  if (check.isPending)
    return (
      <AuthFrame open={0.3} corner={corner}>
        <h1>Confirming your email</h1>
        <p className={s.lead} role="status">
          This takes a moment.
        </p>
      </AuthFrame>
    )

  if (check.data?.ok)
    return (
      <AuthFrame open={1} corner={corner}>
        <h1>Your email is confirmed</h1>
        <p className={s.lead} role="status">
          People can now see that you’re reachable at the address you gave.
        </p>
        <div className={s.stack}>
          <Button as="link" href={next.href} size="xl" fullWidth>
            {next.label}
          </Button>
        </div>
      </AuthFrame>
    )

  const spent = check.data?.spent
  return (
    <AuthFrame open={0.12} corner={corner}>
      <h1>{spent ? 'This link has run out' : 'We couldn’t check your link'}</h1>
      <p className={s.lead}>{spent ? 'Links work for 24 hours, and only the newest one counts. Ask for another from your profile.' : 'Check your connection and try again.'}</p>
      <div className={s.stack}>
        {spent ? (
          <Button as="link" href="/profile?tab=verification" size="xl" fullWidth>
            Go to your profile
          </Button>
        ) : (
          <Button size="xl" fullWidth isLoading={check.isFetching} onClick={() => check.refetch()}>
            Try again
          </Button>
        )}
      </div>
    </AuthFrame>
  )
}
