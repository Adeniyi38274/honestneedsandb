'use client'

import { useState } from 'react'
import { useLogout } from '@/api/hooks/useAuth'
import s from '@/components/account/account.module.css'
import ChangePassword from '@/components/account/ChangePassword'
import CloseAccount from '@/components/account/CloseAccount'
import { Modal } from '@/components/Modal'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'

export default function SecurityPage() {
  const email = useAuthStore((st) => st.user?.email)
  const logout = useLogout()
  const [open, setOpen] = useState<'password' | 'close' | null>(null)
  return (
    <main className={s.main}>
      <section>
        <h1>Password and security</h1>
        <ul className={s.rows}>
          <li className={s.row}>
            <span>
              Password
              <small>Changing it logs out every other device</small>
            </span>
            <Button onClick={() => setOpen('password')}>Change</Button>
          </li>
          <li className={s.row}>
            <span>
              Identity check
              <small>Prove who you are with a photo of your ID</small>
            </span>
            <Button as="link" href="/profile?tab=verification" variant="secondary">
              See status
            </Button>
          </li>
          <li className={s.row}>
            <span>
              This device
              <small>Log out if other people use it</small>
            </span>
            <Button variant="secondary" isLoading={logout.isPending} onClick={() => logout.mutate()}>
              Log out
            </Button>
          </li>
        </ul>
      </section>
      <section>
        <h2>Think someone else got in?</h2>
        <p className={s.lead}>Change your password first, then tell us what you noticed.</p>
        <div className={s.buttons} style={{ marginTop: 22 }}>
          <Button as="link" href="/contact" variant="secondary" size="lg">
            Contact us
          </Button>
        </div>
      </section>
      <section>
        <h2>Close your account</h2>
        <p className={s.lead}>Hides your profile and pauses any live campaigns.</p>
        <div className={s.buttons} style={{ marginTop: 22 }}>
          <Button variant="ghost" size="lg" style={{ color: '#b3261e' }} onClick={() => setOpen('close')}>
            Close my account
          </Button>
        </div>
      </section>
      <Modal isOpen={open === 'password'} onClose={() => setOpen(null)} title="Change your password">
        <ChangePassword email={email} onDone={() => setOpen(null)} />
      </Modal>
      <Modal isOpen={open === 'close'} onClose={() => setOpen(null)} title="Close your account?">
        <CloseAccount email={email} onKeep={() => setOpen(null)} />
      </Modal>
    </main>
  )
}
