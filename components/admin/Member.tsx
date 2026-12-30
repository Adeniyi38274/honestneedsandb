'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-toastify'
import { useAdminDo, useAdminMe, useAdminRefresh, useAdminRoles, useAdminUserDetail } from '@/api/hooks/useAdmin'
import { adminService, type AdminUser } from '@/api/services/adminService'
import a from '@/components/account/account.module.css'
import { SelectField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import { usd, whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { dateOf, saveFile, words } from './data'
import { useMay } from './nav'
import { ReportItem, ROLE, standing } from './Members'
import { Ask, Load, None, Pairs, State, type Question } from './parts'
import s from './admin.module.css'

/** One member: who they are, what they've done, and everything staff can change. */
export default function Member({ id }: { id: string }) {
  const found = useAdminUserDetail(id)
  const { data: me } = useAdminMe()
  const refresh = useAdminRefresh()
  const run = useAdminDo()
  const may = useMay()
  const router = useRouter()
  const [q, setQ] = useState<Question | null>(null)
  const [role, setRole] = useState(false)

  const download = async (u: AdminUser) => {
    try {
      saveFile(`member-${u._id}.json`, JSON.stringify(await adminService.exportUser(u._id), null, 2), 'application/json')
    } catch (e) {
      toast.error(getApiErrorMessage(e, 'Their information didn’t download. Try again.'))
    }
  }

  return (
    <>
      <Link href="/admin/users" className={a.link} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, marginBottom: 22 }}>
        <ArrowLeft size={20} aria-hidden /> Members
      </Link>
      <Load from={found} what="this member">
        {({ user: u, activity, reports }) => {
          const [status, tone] = standing(u)
          const self = u._id === me?.id
          return (
            <div className={s.stack}>
              <section>
                <h1 style={{ overflowWrap: 'anywhere' }}>{u.display_name || u.email}</h1>
                <p style={{ margin: '18px 0 0' }}>
                  <State as={[status, tone]} />
                </p>
                <dl className={a.facts} style={{ marginTop: 34 }}>
                  <div>
                    <dt>Given</dt>
                    <dd>{usd(activity.total_donated_dollars)}</dd>
                  </div>
                  <div>
                    <dt>Donations</dt>
                    <dd>{whole(activity.donations_count)}</dd>
                  </div>
                  <div>
                    <dt>Campaigns started</dt>
                    <dd>{whole(activity.campaigns_created)}</dd>
                  </div>
                  <div>
                    <dt>Open reports</dt>
                    <dd>{whole(reports.open_against_user)}</dd>
                  </div>
                </dl>
              </section>
              <div className={s.two}>
                <section>
                  <h2>About them</h2>
                  <Pairs
                    rows={[
                      ['Email', u.email],
                      ['Role', ROLE[u.role] ?? words(u.role)],
                      ['Staff roles', u.admin_roles?.map(words).join(', ')],
                      ['ID confirmed', u.verification_status === 'verified' ? 'Yes' : 'No'],
                      ['Trust score', u.trust_score],
                      ['Joined', dateOf(u.created_at)],
                      ['Last logged in', dateOf(u.last_login)],
                    ]}
                  />
                </section>
                {(may('user:manage') || may('verification:act') || may('admin_team:manage')) && (
                <section>
                  <h2>What you can change</h2>
                  <div className={s.acts} style={{ marginTop: 24 }}>
                    {status === 'Deleted' ? (
                      may('user:manage') && <Button onClick={() => setQ({ title: 'Bring this account back?', text: 'They’ll be able to log in again. Their campaigns stay paused until they start them.', action: 'Bring it back', done: 'Account is back', run: () => adminService.restoreUser(u._id).then(refresh) })}>Bring back</Button>
                    ) : (
                      <>
                        {!self && may('admin_team:manage') && <Button onClick={() => setRole(true)}>Change role</Button>}
                        {may('verification:act') && u.verification_status !== 'verified' && (
                          <Button variant="secondary" onClick={() => setQ({ title: 'Confirm this person’s ID?', text: 'Their profile will show that we checked it. Only do this if you have.', label: 'How did you check?', least: 5, action: 'Confirm them', done: 'ID confirmed', run: (w) => adminService.verifyUser(u._id, w || undefined).then(refresh) })}>
                            Confirm their ID
                          </Button>
                        )}
                        {!may('user:manage') ? null : u.blocked ? (
                          <Button variant="secondary" onClick={() => setQ({ title: 'Unblock this member?', text: 'They’ll be able to use the site again. Their campaigns stay paused until they start them.', action: 'Unblock', done: 'Unblocked', run: () => adminService.unblockUser(u._id).then(refresh) })}>
                            Unblock
                          </Button>
                        ) : (
                          !self &&
                          u.role !== 'admin' && (
                            <Button variant="secondary" onClick={() => setQ({ title: 'Block this member?', text: 'They’ll be logged out, and their live campaigns will be paused, until you unblock them.', label: 'Why?', least: 5, action: 'Block them', danger: true, done: 'Blocked', run: (w) => adminService.blockUser(u._id, w).then(refresh) })}>
                              Block
                            </Button>
                          )
                        )}
                      </>
                    )}
                    {may('user:manage') && (
                      <Button variant="secondary" onClick={() => download(u)}>
                        Download their information
                      </Button>
                    )}
                    {may('user:delete') && status !== 'Deleted' && !self && u.role !== 'admin' && (
                      <Button
                        variant="danger"
                        onClick={() =>
                          setQ({
                            title: 'Delete this account?',
                            text: `${u.display_name || u.email} won’t be able to log in, and their live campaigns will be paused. You can find them under “Deleted” if you need to bring them back.`,
                            label: 'Why?',
                            least: 5,
                            action: 'Delete it',
                            danger: true,
                            done: 'Account deleted',
                            run: (w) => adminService.deleteUser(u._id, w).then(() => (refresh(), router.push('/admin/users'))),
                          })
                        }
                      >
                        Delete account
                      </Button>
                    )}
                  </div>
                  {self && <p style={{ marginTop: 18 }}>This is you, so another admin has to change your role.</p>}
                </section>
                )}
              </div>
              <section>
                <h2>Reports about them</h2>
                {reports.recent.length ? (
                  <ul className={s.list}>
                    {reports.recent.map((r) => (
                      <ReportItem key={r._id} r={r} ask={setQ} />
                    ))}
                  </ul>
                ) : (
                  <None>Nobody has reported them.</None>
                )}
              </section>
              {role && <ChangeRole u={u} onClose={() => setRole(false)} save={(body) => run(() => adminService.updateUserRole(u._id, body), 'Role changed')} />}
            </div>
          )
        }}
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}

function ChangeRole({ u, onClose, save }: { u: AdminUser; onClose: () => void; save: (body: { role: string; adminRoles?: string[] }) => Promise<boolean> }) {
  const [role, setRole] = useState(u.role)
  const [staff, setStaff] = useState(u.admin_roles ?? [])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const roles = useAdminRoles(role === 'admin')
  const go = async () => {
    if (role === 'admin' && !staff.length) return setError('Choose at least one thing they can do')
    setBusy(true)
    if (await save({ role, ...((role === 'admin' || u.role === 'admin') && { adminRoles: role === 'admin' ? staff : [] }) })) onClose()
    else setBusy(false)
  }
  return (
    <Modal
      isOpen
      onClose={() => !busy && onClose()}
      title={`Change ${u.display_name || u.email}’s role`}
      footer={
        <>
          <Button variant="secondary" size="lg" disabled={busy} onClick={onClose}>
            Cancel
          </Button>
          <Button size="lg" isLoading={busy} onClick={go}>
            Save
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <SelectField label="Role" value={role} onChange={(v) => (setRole(v), setError(''))} options={Object.entries(ROLE)} />
        {role === 'admin' && (
          <>
            <p className={s.note} style={{ margin: 0 }}>
              Staff can see members’ private information. Only choose people you trust.
            </p>
            <Load from={roles} what="staff roles">
              {(list) => (
                <fieldset className={s.checks}>
                  <legend>What they can do</legend>
                  {list.map((r) => (
                    <label key={r.key}>
                      <input type="checkbox" checked={staff.includes(r.key)} onChange={(e) => (setError(''), setStaff((x) => (e.target.checked ? [...x, r.key] : x.filter((k) => k !== r.key))))} />
                      <span>
                        {r.label}
                        <small>{r.description}</small>
                      </span>
                    </label>
                  ))}
                </fieldset>
              )}
            </Load>
          </>
        )}
        {error && (
          <p className={a.problem} role="alert" style={{ margin: 0 }}>
            {error}
          </p>
        )}
      </div>
    </Modal>
  )
}
