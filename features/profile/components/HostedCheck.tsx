'use client'

import { useMutation, useQuery } from '@tanstack/react-query'
import { Check, ExternalLink, IdCard } from 'lucide-react'
import StatePage, { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { getMyPersonaInquiry, startPersonaInquiry, type PersonaInquiryStatus } from '@/services/personaService'

const SITE = process.env.NEXT_PUBLIC_PERSONA_HOSTED_URL || 'https://withpersona.com'

const REVIEWING: PersonaInquiryStatus[] = ['completed', 'needs_review']
const REFUSED: PersonaInquiryStatus[] = ['declined', 'rejected']

/** Identity check done on Persona's own site, in a new tab. This page keeps track of how it's going. */
export default function HostedCheck() {
  const start = useMutation({ mutationFn: () => startPersonaInquiry() })
  const mine = useQuery({
    queryKey: ['verification', 'persona'],
    queryFn: getMyPersonaInquiry,
    // Once someone has gone to Persona, look for their result every few seconds.
    refetchInterval: (q) => (start.isSuccess && (!q.state.data || ['created', 'pending', 'completed'].includes(q.state.data.status)) ? 4000 : false),
    refetchOnWindowFocus: true,
  })
  const status = mine.data?.status
  const back = (
    <Button as="link" href="/profile?tab=verification" size="lg" variant="secondary">
      Back to your profile
    </Button>
  )

  if (mine.isPending) return <PageLoader label="Checking your account" />
  if (status === 'approved')
    return (
      <StatePage sign={<Check size={64} strokeWidth={3} />} title="Your identity is verified" actions={back}>
        There’s nothing more to do.
      </StatePage>
    )
  if (status && REVIEWING.includes(status))
    return (
      <StatePage sign={<IdCard size={64} />} title="Your ID is being checked" actions={back}>
        We’ll let you know when it’s done.
      </StatePage>
    )
  if (status && REFUSED.includes(status))
    return (
      <StatePage sign={<IdCard size={64} />} title="We couldn’t verify you" actions={<Button as="link" href="/contact" size="lg">Contact us</Button>}>
        If you think that’s a mistake, tell us and a person will look at it.
      </StatePage>
    )

  return (
    <StatePage
      sign={<IdCard size={64} />}
      title={start.isSuccess ? 'Ready when you are' : 'Verify your identity'}
      actions={
        <>
          {start.data ? (
            // A real link, because browsers block tabs opened after a wait.
            <Button as="link" size="lg" icon={ExternalLink} target="_blank" rel="noopener noreferrer" href={`${SITE}/verify?inquiry-id=${encodeURIComponent(start.data.inquiry_id)}`}>
              Open the ID check
            </Button>
          ) : (
            <Button size="lg" isLoading={start.isPending} onClick={() => start.mutate()}>
              {status ? 'Carry on' : 'Start'}
            </Button>
          )}
          {back}
        </>
      }
    >
      <p>
        {start.isSuccess
          ? 'It opens in a new tab. Come back here afterwards and this page will show your result.'
          : status === 'needs_more_info'
            ? 'Persona needs a little more from you. Have your ID ready.'
            : 'Persona, the company that checks IDs for us, will ask for a photo of your ID and one of your face.'}
      </p>
      {start.isError && <p role="alert">{getApiErrorMessage(start.error, 'We couldn’t start the check. Try again.')}</p>}
    </StatePage>
  )
}
