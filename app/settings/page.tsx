'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { ArrowLeft, Check, Plus } from 'lucide-react'
import { toast } from 'react-toastify'
import {
  useAddPaymentMethod,
  useDeletePaymentMethod,
  usePaymentMethods,
  useSetPrimaryPaymentMethod,
  useUpdatePaymentMethod,
} from '@/api/hooks/usePaymentMethods'
import s from '@/components/account/account.module.css'
import PayoutForm from '@/components/account/PayoutForm'
import { Modal } from '@/components/Modal'
import Tilt from '@/components/motion/Tilt'
import { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import type { PaymentMethod } from '@/types/paymentMethod'

const KIND = { bank_transfer: 'Bank account', mobile_money: 'Mobile money', stripe: 'Card' } as const

/** What to show on a card: whose it is, and enough of the number to recognise it. */
function describe(m: PaymentMethod) {
  if (m.type === 'mobile_money') return { title: 'Mobile money', who: 'Mobile number', end: m.mobile_number?.slice(-4) }
  if (m.type === 'stripe') return { title: m.card_brand ?? 'Card', who: 'Card', end: m.card_last_four }
  return {
    title: m.bank_name || 'Bank account',
    who: [m.bank_account_holder, m.bank_account_type === 'savings' ? 'Savings' : m.bank_account_type === 'checking' ? 'Checking' : ''].filter(Boolean).join(', '),
    end: m.bank_account_last_four,
  }
}

function PayoutMethods() {
  const router = useRouter()
  const asked = useSearchParams().get('returnTo')
  // Only pages of this app: anything else could send people to another site.
  const returnTo = asked && /^\/(?![/\\])/.test(asked) ? asked : null

  const { data: methods = [], isPending, isError, refetch, isFetching } = usePaymentMethods()
  const add = useAddPaymentMethod()
  const update = useUpdatePaymentMethod()
  const remove = useDeletePaymentMethod()
  const setMain = useSetPrimaryPaymentMethod()
  const [editing, setEditing] = useState<PaymentMethod | 'new' | null>(null)
  const [removing, setRemoving] = useState<PaymentMethod | null>(null)

  const save = async (method: PaymentMethod, makePrimary: boolean) => {
    const old = editing !== 'new' ? editing : null
    let saved: PaymentMethod
    try {
      saved = old?.id ? await update.mutateAsync({ ...method, id: old.id }) : await add.mutateAsync(method)
    } catch {
      return // the app shows why; the form stays open with everything still in it
    }
    // The main account is set on its own: saving the details doesn't carry it.
    if (makePrimary && saved?.id && !saved.isPrimary) {
      try {
        await setMain.mutateAsync(saved.id)
      } catch {
        toast.warn('Your account is saved, but it isn’t your main one yet. Try “Make main” again.')
      }
    }
    setEditing(null)
    toast.success(old ? 'Your changes are saved' : 'Account added')
    if (!old && returnTo) router.push(returnTo)
  }

  const confirmRemove = async () => {
    if (!removing?.id) return
    try {
      await remove.mutateAsync(removing.id)
      toast.success('Account removed')
      setRemoving(null)
    } catch {
      /* the app shows why */
    }
  }

  return (
    <main className={s.main}>
      <section>
        {returnTo && (
          <p style={{ marginBottom: 16 }}>
            <Link className={s.link} href={returnTo}>
              <ArrowLeft size={18} style={{ verticalAlign: '-3px' }} aria-hidden /> Back to what you were doing
            </Link>
          </p>
        )}
        <h1>Payout methods</h1>
        <p className={s.lead}>Where campaign creators send the rewards you earn. They pay you directly, so Honest Need never holds your money.</p>

        {isPending ? (
          <PageLoader label="Loading your accounts" />
        ) : isError ? (
          <div className={s.stack}>
            <p className={s.problem} role="alert">
              We couldn’t load your accounts.
            </p>
            <div>
              <Button isLoading={isFetching} onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          </div>
        ) : methods.length === 0 ? (
          <div className={s.empty}>
            <div>
              <h2>Add a bank account to get paid</h2>
              <div className={s.buttons} style={{ marginTop: 24 }}>
                <Button size="lg" icon={Plus} onClick={() => setEditing('new')}>
                  Add account
                </Button>
              </div>
            </div>
            <div className={s.blank} aria-hidden="true" />
          </div>
        ) : (
          <>
            <ul className={s.banks}>
              {methods.map((m) => {
                const { title, who, end } = describe(m)
                return (
                  <li key={m.id}>
                    <div className={s.bankdeck}>
                      <Tilt max={14}>
                        <div className={s.bank} data-main={m.isPrimary || undefined}>
                          <span className={s.tag}>
                            {m.isPrimary ? (
                              <>
                                <Check size={18} strokeWidth={3} aria-hidden /> Main account
                              </>
                            ) : (
                              KIND[m.type]
                            )}
                          </span>
                          <strong>{title}</strong>
                          <p>
                            <span>{who}</span>
                            {end && (
                              <span className={s.digits}>
                                <span className="sr-only">ending </span>
                                <span aria-hidden="true">•• </span>
                                {end}
                              </span>
                            )}
                          </p>
                        </div>
                      </Tilt>
                    </div>
                    <div className={s.bankactions}>
                      {!m.isPrimary && (
                        <Button variant="ghost" size="sm" isLoading={setMain.isPending && setMain.variables === m.id} onClick={() => m.id && setMain.mutate(m.id, { onSuccess: () => toast.success(`${title} is now your main account`) })}>
                          Make main
                        </Button>
                      )}
                      {m.type !== 'stripe' && (
                        <Button variant="ghost" size="sm" aria-label={`Edit ${title}`} onClick={() => setEditing(m)}>
                          Edit
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" style={{ color: '#b3261e' }} aria-label={`Remove ${title}`} onClick={() => setRemoving(m)}>
                        Remove
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
            <div className={s.buttons} style={{ marginTop: 40 }}>
              <Button size="lg" icon={Plus} onClick={() => setEditing('new')}>
                Add another account
              </Button>
            </div>
          </>
        )}
      </section>

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add a bank account' : 'Edit account'}>
        {editing && (
          <PayoutForm
            key={editing === 'new' ? 'new' : editing.id}
            method={editing === 'new' ? undefined : editing}
            first={methods.length === 0}
            saving={add.isPending || update.isPending || setMain.isPending}
            onSave={save}
          />
        )}
      </Modal>
      <Modal
        isOpen={!!removing}
        onClose={() => setRemoving(null)}
        title="Remove this account?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              Keep it
            </Button>
            <Button variant="danger" isLoading={remove.isPending} onClick={confirmRemove}>
              Remove
            </Button>
          </>
        }
      >
        {removing && (
          <p style={{ margin: 0 }}>
            {describe(removing).title}
            {describe(removing).end && ` ending ${describe(removing).end}`} will be deleted. {removing.isPrimary && methods.length > 1 && 'It’s your main account, so choose another one afterwards. '}To use it again you’ll have to enter its details.
          </p>
        )}
      </Modal>
    </main>
  )
}

export default function PayoutMethodsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading your accounts" />}>
      <PayoutMethods />
    </Suspense>
  )
}
