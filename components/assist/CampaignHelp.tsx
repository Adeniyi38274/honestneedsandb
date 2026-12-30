'use client'

import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useCampaign } from '@/api/hooks/useCampaigns'
import a from '@/components/account/account.module.css'
import sty from '@/components/studio/studio.module.css'
import { Advice, Reach, Review } from './helpers'

export default function CampaignHelp({ id }: { id: string }) {
  const { data } = useCampaign(id)
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <Link href={`/campaigns/${id}/analytics`} className={sty.back}>
          <ArrowLeft size={20} aria-hidden /> Campaign results
        </Link>
        <h1>{data?.title ? `Help with “${data.title}”` : 'Help with your campaign'}</h1>
        <Review campaignId={id} />
        <Reach campaignId={id} />
        <Advice campaignId={id} />
      </div>
    </div>
  )
}
