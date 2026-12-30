'use client'

import a from '@/components/account/account.module.css'
import { Failed } from '@/components/rewards/Shell'
import { PageLoader } from '@/components/StatePage'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { useSponsors } from './data'
import { SponsorList, Wall } from './Plaque'
import s from './sponsor.module.css'

export default function SponsorWall() {
  const { data, isLoading, isError, refetch } = useSponsors()
  if (isLoading) return <PageLoader label="Finding our sponsors" />
  if (isError && !data) return <Failed what="our sponsors" retry={refetch} />
  const sponsors = data ?? []
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            <h1 data-words="">The people behind the help</h1>
            <p className={a.lead}>Everyone who sponsors Honest Need, from neighbors to national partners.</p>
            <div className={a.buttons} style={{ marginTop: 28 }}>
              <Button as="link" href="/sponsorships" size="xl" variant="gold">
                Add your name
              </Button>
            </div>
          </div>
          <Wall sponsors={sponsors} />
        </header>
        <div className={s.sections}>{sponsors.length ? <SponsorList sponsors={sponsors} /> : <p className={st.none}>The wall is still empty. The first plaque could be yours.</p>}</div>
      </div>
    </div>
  )
}
