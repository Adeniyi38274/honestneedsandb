'use client'

import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FaFacebookF, FaXTwitter } from 'react-icons/fa6'
import s from '@/components/account/account.module.css'
import { Modal } from '@/components/Modal'
import { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { apiClient, getApiErrorMessage } from '@/lib/api'

type Provider = 'meta' | 'x'
interface Connection {
  provider: Provider
  status: 'active' | 'needs_reauth' | 'revoked'
  provider_display_name: string | null
  meta?: { instagram_business_account_id?: string | null }
}

const PROVIDERS = [
  { id: 'meta' as Provider, name: 'Facebook and Instagram', about: 'A Facebook Page you run, and the Instagram account linked to it', icon: FaFacebookF },
  { id: 'x' as Provider, name: 'X', about: 'Your X account', icon: FaXTwitter },
]
const KEY = ['social-connections']

export default function ConnectedAccountsPage() {
  const client = useQueryClient()
  const [leaving, setLeaving] = useState<Provider | null>(null)
  const [result, setResult] = useState<{ ok: boolean; name: string } | null>(null)
  const list = useQuery({
    queryKey: KEY,
    queryFn: async () => (await apiClient.get<{ data?: Connection[] }>('/social/connections')).data.data ?? [],
  })

  // Facebook and X send people back here with the outcome in the address.
  useEffect(() => {
    const url = new URL(window.location.href)
    const status = url.searchParams.get('status')
    if (!status) return
    const name = PROVIDERS.find((p) => p.id === url.searchParams.get('provider'))?.name ?? 'That account'
    window.history.replaceState({}, '', url.pathname)
    const t = setTimeout(() => setResult({ ok: status === 'ok', name }))
    return () => clearTimeout(t)
  }, [])

  const connect = useMutation({
    mutationFn: async (id: Provider) => {
      const { data } = await apiClient.post<{ data?: { authorizeUrl?: string } }>(`/social/connect/${id}`)
      const to = data.data?.authorizeUrl
      if (!to?.startsWith('https://')) throw new Error('We couldn’t open the sign-in page. Try again.')
      window.location.assign(to)
    },
  })
  const disconnect = useMutation({
    mutationFn: (id: Provider) => apiClient.delete(`/social/connections/${id}`),
    onSuccess: () => {
      setLeaving(null)
      client.invalidateQueries({ queryKey: KEY })
    },
  })
  const leavingName = PROVIDERS.find((p) => p.id === leaving)?.name

  return (
    <main className={s.main}>
      <section>
        <h1>Connected accounts</h1>
        <p className={s.lead}>Connect an account and we can post your campaign updates and videos there for you.</p>
        <div className={s.stack}>
          {result && (
            <p className={result.ok ? s.good : s.problem} role="status">
              {result.ok ? `${result.name} connected.` : `${result.name} didn’t connect. Try again, and accept every permission it asks for.`}
            </p>
          )}
          {connect.isError && (
            <p className={s.problem} role="alert">
              {getApiErrorMessage(connect.error, 'We couldn’t open the sign-in page. Try again.')}
            </p>
          )}
        </div>
        {list.isPending ? (
          <PageLoader label="Loading your accounts" />
        ) : list.isError ? (
          <div className={s.stack}>
            <p className={s.problem} role="alert">
              We couldn’t load your connected accounts.
            </p>
            <div>
              <Button isLoading={list.isFetching} onClick={() => list.refetch()}>
                Try again
              </Button>
            </div>
          </div>
        ) : (
          <ul className={s.rows}>
            {PROVIDERS.map(({ id, name, about, icon: Icon }) => {
              const link = list.data.find((x) => x.provider === id)
              const on = link?.status === 'active'
              const stale = link?.status === 'needs_reauth'
              return (
                <li key={id} className={s.row}>
                  <Icon size={26} aria-hidden />
                  <span>
                    {name}
                    <small>
                      {on
                        ? `Connected${link.provider_display_name ? ` as ${link.provider_display_name}` : ''}`
                        : stale
                          ? 'Your sign-in has run out, so we can’t post. Connect again to fix it.'
                          : about}
                    </small>
                  </span>
                  {on ? (
                    <Button variant="ghost" onClick={() => setLeaving(id)}>
                      Disconnect
                    </Button>
                  ) : (
                    <Button variant={stale ? 'gold' : 'primary'} isLoading={connect.isPending && connect.variables === id} onClick={() => connect.mutate(id)}>
                      {stale ? 'Reconnect' : 'Connect'}
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </section>
      <Modal
        isOpen={!!leaving}
        onClose={() => setLeaving(null)}
        title={`Disconnect ${leavingName ?? ''}?`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setLeaving(null)}>
              Keep it
            </Button>
            <Button variant="danger" isLoading={disconnect.isPending} onClick={() => leaving && disconnect.mutate(leaving)}>
              Disconnect
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>We’ll stop posting there. Anything already posted stays up.</p>
      </Modal>
    </main>
  )
}
