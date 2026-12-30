'use client'

import { create } from 'zustand'
import { SESSION_DAYS } from '@/lib/api'

export interface User {
  id: string
  email: string
  displayName: string
  role: 'user' | 'creator' | 'admin'
  verified?: boolean
  avatar?: string
  createdAt?: string
}

export interface AuthStore {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isLoading: boolean
  setAuth: (user: User, token: string) => void
  clearAuth: () => void
  updateUser: (updates: Partial<User>) => void
  hasRole: (role: string) => boolean
  hasPermission: (permission: string) => boolean
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: false,

  setAuth: (account: User, token: string) => {
    // The sign-in reply calls it `name`; everything else reads `displayName`.
    const user = { ...account, displayName: account.displayName || (account as { name?: string }).name || '' }
    set({ user, token, isAuthenticated: true })
    if (typeof window === 'undefined') return

    localStorage.setItem('auth_token', token)
    localStorage.setItem('user', JSON.stringify(user))

    // proxy.ts reads these on the server to guard pages.
    const until = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000).toUTCString()
    const rest = `expires=${until}; path=/; SameSite=Lax${window.location.protocol === 'https:' ? '; Secure' : ''}`
    document.cookie = `auth_token=${token}; ${rest}`
    document.cookie = `user_role=${user.role}; ${rest}`
    document.cookie = `user_id=${user.id}; ${rest}`
  },

  clearAuth: () => {
    set({ user: null, token: null, isAuthenticated: false })
    if (typeof window !== 'undefined') {
      // Clear from localStorage
      localStorage.removeItem('auth_token')
      localStorage.removeItem('refresh_token')
      localStorage.removeItem('user')
      
      // Clear cookies by setting expiration to the past
      const pastDate = new Date(0).toUTCString()
      document.cookie = `auth_token=; expires=${pastDate}; path=/; SameSite=Lax`
      document.cookie = `user_role=; expires=${pastDate}; path=/; SameSite=Lax`
      document.cookie = `user_id=; expires=${pastDate}; path=/; SameSite=Lax`
    }
  },

  updateUser: (updates: Partial<User>) => {
    const current = get().user
    if (current) {
      const updated = { ...current, ...updates }
      set({ user: updated })
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(updated))
        const token = get().token
        if (updates.role && token) get().setAuth(updated, token) // proxy.ts reads the role from a cookie
      }
    }
  },

  hasRole: (role: string) => {
    const current = get().user
    return current?.role === role
  },

  hasPermission: (permission: string) => {
    const current = get().user
    if (!current) return false

    const permissionMap: Record<string, string[]> = {
      admin: ['all'],
      creator: ['create_campaign', 'view_analytics', 'manage_campaigns'],
      supporter: ['donate', 'share'],
      guest: ['browse'],
    }

    const userPermissions = permissionMap[current.role] || []
    // Admin has all permissions
    if (userPermissions.includes('all')) return true
    // Otherwise check if permission is in list
    return userPermissions.includes(permission)
  },
}))

// ============================================================================
// SELECTOR HELPERS - Use these to prevent infinite re-renders
// ============================================================================
// SELECTOR HELPERS - Use these to prevent infinite re-renders
// ============================================================================

// Define selectors outside of hooks to ensure they're stable references
const selectUser = (state: AuthStore) => state.user
const selectUserId = (state: AuthStore) => state.user?.id
const selectIsAuthenticated = (state: AuthStore) => state.isAuthenticated
const selectToken = (state: AuthStore) => state.token

/**
 * Get current user
 * Use this instead of: useAuthStore((state) => state.user)
 */
export const useAuthUser = () => useAuthStore(selectUser)

/**
 * Get only user ID to prevent infinite loops
 * Primitive values are safe without shallow
 */
export const useAuthUserId = () => useAuthStore(selectUserId)

/**
 * Get authentication status
 * Primitive value - safe without shallow
 */
export const useIsAuthenticated = () => useAuthStore(selectIsAuthenticated)

/**
 * Get token
 * Primitive value - safe without shallow
 */
export const useAuthToken = () => useAuthStore(selectToken)
