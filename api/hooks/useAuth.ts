'use client'

import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import { authService, type AuthResponse } from '@/api/services/authService'
import { takeReturn } from '@/lib/returnTo'
import { useAuthStore } from '@/store/authStore'

/**
 * Signing in, signing up and passwords. The screens show errors beside the
 * form, so these hooks don't raise pop-ups for them.
 */

const signedIn = (result: AuthResponse) => {
  if (!result.success || !result.data) throw new Error(result.error)
  return result.data
}

function useEnter() {
  const router = useRouter()
  const setAuth = useAuthStore((st) => st.setAuth)
  return ({ user, token }: NonNullable<AuthResponse['data']>) => {
    setAuth(user, token)
    router.push(takeReturn(user.role))
  }
}

export function useLogin() {
  return useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => signedIn(await authService.login(email, password)),
    onSuccess: useEnter(),
  })
}

export function useRegister() {
  return useMutation({
    mutationFn: async (v: { email: string; displayName: string; password: string }) =>
      signedIn(await authService.register(v.email, v.displayName, v.password)),
    onSuccess: useEnter(),
  })
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async ({ email }: { email: string }) => {
      const result = await authService.requestPasswordReset(email)
      if (!result.success) throw new Error(result.error)
    },
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async ({ token, password }: { token: string; password: string }) => {
      const result = await authService.resetPassword(token, password)
      if (!result.success) throw new Error(result.error)
    },
  })
}

/** True when an account already uses this email. A failed check counts as "no". */
export function useCheckEmailExists() {
  return useMutation({
    mutationFn: ({ email }: { email: string }) => authService.checkEmailExists(email),
  })
}

export function useLogout() {
  const router = useRouter()
  const clearAuth = useAuthStore((st) => st.clearAuth)
  return useMutation({
    mutationFn: () => authService.logout(),
    // Signed out here whether or not the server answered.
    onSettled: () => {
      clearAuth()
      toast.success('You’re logged out')
      router.push('/')
    },
  })
}

export function useChangePassword() {
  const { user, setAuth } = useAuthStore()
  return useMutation({
    mutationFn: async (v: { currentPassword: string; newPassword: string }) => {
      const result = await authService.changePassword(v.currentPassword, v.newPassword)
      if (!result.success) throw new Error(result.error)
      return result
    },
    // The old login ended with the old password, so carry on with the new one.
    onSuccess: ({ token }) => {
      if (user && token) setAuth(user, token)
      toast.success('Your password is changed')
    },
  })
}

export function useCloseAccount() {
  const router = useRouter()
  const clearAuth = useAuthStore((st) => st.clearAuth)
  return useMutation({
    mutationFn: async (password: string) => {
      const result = await authService.closeAccount(password)
      if (!result.success) throw new Error(result.error)
    },
    onSuccess: () => {
      clearAuth()
      toast.success('Your account is closed')
      router.push('/')
    },
  })
}
