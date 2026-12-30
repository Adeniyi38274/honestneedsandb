'use client'

import { useRef, type CSSProperties } from 'react'
import { Ticket } from 'lucide-react'
import { useCheckWinner, useCurrentSweepstakes } from '@/api/hooks/useSimpleSweepstakes'
import type { WinnerCheckResult } from '@/api/services/simpleSweepstakesService'
import a from '@/components/account/account.module.css'
import g from '@/components/give/give.module.css'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Failed } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { day, usd } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useAuthStore } from '@/store/authStore'
import s from './win.module.css'

const ahead = (at: string) => new Date(at).getTime() > Date.now()
const full = (at: string) => new Date(at).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })

function Drum() {
  const box = useRef<HTMLDivElement>(null)
  useScrollProgress(box, (p) => box.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.8, end: () => 0, calm: 0.5 })
  return (
    <div ref={box} className={s.drumScene} aria-hidden="true">
      <div className={s.drum}>
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    </div>
  )
}

/** Where a winner's prize has got to, in a sentence. */
function standing(r: WinnerCheckResult | undefined, by: string) {
  if (r?.claimStatus === 'claimed') return 'You won, and your prize has been paid.'
  if (r?.claimStatus === 'approved') return 'You won, and we’re sending the money to your bank.'
  if (r?.claimStatus === 'pending') return 'You won, and we’re checking your claim.'
  if (r?.claimStatus === 'rejected') return r.canClaim ? `You won, but your claim needs fixing by ${full(r.claimDeadline ?? by)}.` : 'You were drawn, but we can’t pay you this prize.'
  return r?.canClaim === false ? 'You won, but the time to claim it has passed.' : `You won. Claim it by ${full(r?.claimDeadline ?? by)}.`
}

/** The monthly cash draw. Members are entered without doing anything. */
export default function Sweepstakes() {
  const { isAuthenticated: signedIn } = useAuthStore()
  const { data, isLoading, isError, error, refetch } = useCurrentSweepstakes()
  const draw = data?.data
  const drawn = !!draw && !draw.isDrawingOpen && (draw.status === 'completed' || draw.status === 'claimed')
  const result = useCheckWinner(signedIn && drawn ? draw.id : null)
  // Once a new month opens, last month's winner still needs a way to their prize.
  const last = draw?.previous?.status === 'completed' || draw?.previous?.status === 'claimed' ? draw.previous : null
  const before = useCheckWinner(signedIn && last ? last.id : null)
  const owed = last && before.data?.data?.winner && before.data.data.claimStatus !== 'claimed' ? before.data.data : null
  if (isLoading) return <PageLoader label="Finding this month’s draw" />
  if (isError && (error as { response?: { status?: number } }).response?.status !== 404) return <Failed what="this month’s draw" retry={refetch} />
  if (!draw || draw.status === 'cancelled')
    return (
      <StatePage sign={<Ticket size={64} />} title="No draw is open right now" actions={<Button as="link" href="/giveaways" size="lg">See business giveaways</Button>}>
        When the next one opens, members are entered automatically.
      </StatePage>
    )
  const won = result.data?.data?.winner === true
  const mine = result.data?.data
  const prize = usd(draw.prizeAmount / 100)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={g.lead}>
          <div>
            <p className={a.soft}>{draw.title || 'This month’s draw'}</p>
            <h1>{prize}</h1>
            {won ? (
              <>
                <p className={a.lead}>
                  {standing(mine, draw.claimDeadline)}
                </p>
                {mine?.canClaim !== false && (
                  <div className={a.buttons} style={{ marginTop: 28 }}>
                    <Button as="link" href={`/sweepstakes/${draw.id}/claim`} size="xl" variant="gold">
                      {mine?.claimStatus === 'rejected' ? 'Fix your claim' : `Claim ${prize}`}
                    </Button>
                  </div>
                )}
              </>
            ) : drawn ? (
              <>
                <p className={a.lead}>
                  {!signedIn ? 'The winner has been drawn. Log in to see if it’s you.' : result.isLoading ? 'Checking if it was you.' : result.isError ? 'The winner has been drawn, but we couldn’t check if it was you.' : 'The winner has been drawn, and it wasn’t you this time.'}
                </p>
                {(!signedIn || result.isError) && (
                  <div className={a.buttons} style={{ marginTop: 28 }}>
                    {signedIn ? (
                      <Button size="xl" onClick={() => result.refetch()}>
                        Check again
                      </Button>
                    ) : (
                      <Button as="link" href="/login?redirect=/sweepstakes" size="xl">
                        Log in
                      </Button>
                    )}
                  </div>
                )}
              </>
            ) : draw.isDrawingOpen ? (
              <>
                <p className={a.lead}>
                  {signedIn ? `If you’re eligible, you’re already entered. One winner is drawn on ${full(draw.drawingDate)}.` : `One member wins it on ${full(draw.drawingDate)}. Joining is free, and eligible members are entered automatically.`}
                </p>
                {!signedIn && (
                  <div className={a.buttons} style={{ marginTop: 28 }}>
                    <Button as="link" href="/register?redirect=/sweepstakes" size="xl" variant="gold">
                      Create an account
                    </Button>
                    <Button as="link" href="/login?redirect=/sweepstakes" size="xl" variant="secondary">
                      Log in
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <p className={a.lead}>{ahead(draw.entryStartDate) ? `This draw opens on ${full(draw.entryStartDate)}.` : 'Entries have closed. The winner is being drawn.'}</p>
            )}
          </div>
          <Drum />
        </header>
        <div className={st.stack}>
          {last && owed && (
            <section>
              <h2>{last.title}</h2>
              <p className={a.lead}>{standing(owed, last.claimDeadline)}</p>
              {owed.canClaim && (
                <div className={a.buttons} style={{ marginTop: 20 }}>
                  <Button as="link" href={`/sweepstakes/${last.id}/claim`} size="lg" variant="gold">
                    {owed.claimStatus === 'rejected' ? 'Fix your claim' : `Claim ${usd(last.prizeAmount / 100)}`}
                  </Button>
                </div>
              )}
            </section>
          )}
          <section>
            <h2>Dates to know</h2>
            <dl className={a.facts}>
              <div>
                <dt>Entries close</dt>
                <dd>{day(draw.entryEndDate)}</dd>
              </div>
              <div>
                <dt>Winner drawn</dt>
                <dd>{day(draw.drawingDate)}</dd>
              </div>
              <div>
                <dt>Prize claimed by</dt>
                <dd>{day(draw.claimDeadline)}</dd>
              </div>
            </dl>
            {draw.description && <p className={a.lead}>{draw.description}</p>}
          </section>
          <section>
            <h2>Who can win</h2>
            <ul className={a.rows}>
              <li className={a.row}>
                <span>
                  People who are 18 or older
                  <small>Join before entries close, and keep your account open until the draw.</small>
                </span>
              </li>
              <li className={a.row}>
                <span>
                  People outside Florida, New York and Illinois
                  <small>We can’t offer the draw to people in those states. The winner confirms where they live.</small>
                </span>
              </li>
              <li className={a.row}>
                <span>
                  Everyone has the same chance
                  <small>The winner is picked at random. Giving, sharing or paying doesn’t improve your odds.</small>
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  )
}
