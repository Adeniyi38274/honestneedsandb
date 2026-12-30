'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Users } from 'lucide-react'
import { useCreateTeam, useJoinTeam, useLeaveTeam, useTeam, useTeams } from '@/api/hooks/useRewards'
import a from '@/components/account/account.module.css'
import { Field, TextField } from '@/components/account/Field'
import { Modal } from '@/components/Modal'
import StatePage, { PageLoader } from '@/components/StatePage'
import { plural, whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import s from './rewards.module.css'
import Shell, { Failed, SignIn } from './Shell'

function NewTeam({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const create = useCreateTeam()
  const [v, setV] = useState({ name: '', description: '', city: '' })
  const [tried, setTried] = useState(false)
  const short = v.name.trim().length < 2
  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Start a team"
      footer={
        <Button type="submit" form="new-team" size="lg" isLoading={create.isPending}>
          Start the team
        </Button>
      }
    >
      <form
        id="new-team"
        noValidate
        style={{ display: 'grid', gap: 20 }}
        onSubmit={(e) => {
          e.preventDefault()
          setTried(true)
          if (short) return
          create.mutate(
            { name: v.name.trim(), description: v.description.trim() || undefined, city: v.city.trim() || undefined },
            { onSuccess: (team) => (team?.slug ? router.push(`/rewards/teams/${team.slug}`) : onClose()) }
          )
        }}
      >
        <Field label="Team name" value={v.name} maxLength={100} autoFocus error={tried && short ? 'Give your team a name.' : undefined} onChange={(e) => setV({ ...v, name: e.target.value })} />
        <TextField label="What brings you together? (optional)" value={v.description} maxLength={1000} rows={3} onChange={(e) => setV({ ...v, description: e.target.value })} />
        <Field label="City (optional)" value={v.city} maxLength={80} autoComplete="address-level2" onChange={(e) => setV({ ...v, city: e.target.value })} />
      </form>
    </Modal>
  )
}

export function Teams() {
  const router = useRouter()
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const { data, isLoading, isError, refetch } = useTeams({ limit: 50 })
  const [starting, setStarting] = useState(false)
  if (isError && !data) return <Failed what="the teams" retry={refetch} />
  return (
    <Shell title="Teams" lead="What everyone on a team gives, shares and prays is added together.">
      <Button size="lg" variant="gold" onClick={() => (signedIn ? setStarting(true) : router.push('/login?redirect=/rewards/teams'))}>
        Start a team
      </Button>
      {isLoading ? (
        <PageLoader label="Finding teams" />
      ) : !data?.length ? (
        <p className={st.none}>There are no teams yet. Yours could be the first.</p>
      ) : (
        <ul className={s.teams}>
          {data.map((t) => (
            <li key={t._id} data-rise="">
              <Link href={`/rewards/teams/${t.slug}`}>
                <div>
                  <h2>{t.name}</h2>
                  <p>{[t.city, t.is_open === false && 'Closed to new people'].filter(Boolean).join('. ')}</p>
                </div>
                <dl>
                  <div>
                    <dt>{t.member_count === 1 ? 'Person' : 'People'}</dt>
                    <dd>{whole(t.member_count)}</dd>
                  </div>
                  <div>
                    <dt>Points</dt>
                    <dd>{whole(t.score)}</dd>
                  </div>
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {starting && <NewTeam onClose={() => setStarting(false)} />}
    </Shell>
  )
}

export function Team({ slug }: { slug: string }) {
  const { user, isAuthenticated: signedIn } = useAuthStore()
  const { data: t, isLoading, isError, error, refetch } = useTeam(slug)
  const join = useJoinTeam()
  const leave = useLeaveTeam()
  const [leaving, setLeaving] = useState(false)
  if (isLoading) return <PageLoader label="Loading the team" />
  if (isError && (error as { response?: { status?: number } }).response?.status !== 404) return <Failed what="this team" retry={refetch} />
  if (!t)
    return (
      <StatePage sign={<Users size={64} />} title="This team isn’t here" actions={<Button as="link" href="/rewards/teams" size="lg">See all teams</Button>}>
        It may have been closed, or the link may be wrong.
      </StatePage>
    )
  const people = t.members ?? []
  const me = people.find((m) => m.user_id === user?.id)
  const others = people.filter((m) => m !== me)
  const captain = me?.role === 'captain'
  return (
    <Shell title={t.name} lead={t.description || (t.city ? `A team from ${t.city}.` : undefined)} back={['/rewards/teams', 'Teams']}>
      <dl className={a.facts} style={{ marginTop: 0 }}>
        <div>
          <dt>Points together</dt>
          <dd>{whole(t.score)}</dd>
        </div>
        <div>
          <dt>{t.member_count === 1 ? 'Person' : 'People'}</dt>
          <dd>{whole(t.member_count)}</dd>
        </div>
        {t.city && (
          <div>
            <dt>From</dt>
            <dd>{t.city}</dd>
          </div>
        )}
      </dl>
      <div style={{ margin: '40px 0 64px' }}>
        {!signedIn ? (
          <SignIn>Log in to join this team.</SignIn>
        ) : me ? (
          <div className={a.buttons}>
            <Button as="link" href="/campaigns" size="xl" variant="gold">
              Help someone for the team
            </Button>
            <Button size="xl" variant="secondary" onClick={() => setLeaving(true)}>
              Leave the team
            </Button>
          </div>
        ) : t.is_open === false ? (
          <p className={a.lead}>This team isn’t taking new people.</p>
        ) : (
          <Button size="xl" variant="gold" isLoading={join.isPending} onClick={() => join.mutate(t._id)}>
            Join this team
          </Button>
        )}
      </div>
      {people.length > 0 && (
        <section>
          <h2>Who did what</h2>
          <ul className={a.rows}>
            {me && (
              <li className={a.row}>
                <span>
                  You
                  {captain && <small>Team captain</small>}
                </span>
                <em>{plural(me.contribution, 'point')}</em>
              </li>
            )}
            {others.some((m) => m.role === 'captain') && (
              <li className={a.row}>
                <span>The captain</span>
                <em>{plural(others.filter((m) => m.role === 'captain').reduce((n, m) => n + m.contribution, 0), 'point')}</em>
              </li>
            )}
            {others.some((m) => m.role !== 'captain') && (
              <li className={a.row}>
                <span>{plural(others.filter((m) => m.role !== 'captain').length, me ? 'other person' : 'person', me ? 'other people' : 'people')}</span>
                <em>{plural(others.filter((m) => m.role !== 'captain').reduce((n, m) => n + m.contribution, 0), 'point')}</em>
              </li>
            )}
          </ul>
        </section>
      )}
      <Modal
        isOpen={leaving}
        onClose={() => setLeaving(false)}
        title={`Leave ${t.name}?`}
        footer={
          <>
            <Button size="lg" variant="secondary" onClick={() => setLeaving(false)}>
              Stay
            </Button>
            <Button size="lg" variant="danger" isLoading={leave.isPending} onClick={() => leave.mutate(t._id, { onSuccess: () => setLeaving(false) })}>
              Leave the team
            </Button>
          </>
        }
      >
        <p style={{ margin: 0 }}>{captain ? 'You’re the captain. ' : ''}What you do from now on won’t count toward this team.</p>
      </Modal>
    </Shell>
  )
}
