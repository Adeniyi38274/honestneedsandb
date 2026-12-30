'use client'

import React, { useEffect } from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'
import { AuthHydrator } from './auth-hydrator'
import ChunkErrorReloader from '@/components/ChunkErrorReloader'
import { I18nProvider } from '@/lib/i18n/I18nProvider'
import type { Locale } from '@/lib/i18n/config'
import { useAuthStore } from '@/store/authStore'

export function Providers({ children, initialLocale }: { children: React.ReactNode; initialLocale?: Locale }) {
  // Loaded data belongs to whoever was signed in. Without this, the next person
  // to log in on a shared computer briefly saw the last one's profile and wallet.
  useEffect(
    () =>
      useAuthStore.subscribe((now, before) => {
        if (before.user && before.user.id !== now.user?.id) queryClient.clear()
      }),
    []
  )

  return (
    <QueryClientProvider client={queryClient}>
      <ChunkErrorReloader />
      <I18nProvider initialLocale={initialLocale}>
        <AuthHydrator>{children}</AuthHydrator>
      </I18nProvider>
    </QueryClientProvider>
  )
}
