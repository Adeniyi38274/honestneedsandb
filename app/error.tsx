'use client'

import { useEffect } from 'react'
import { TriangleAlert } from 'lucide-react'
import StatePage from '@/components/StatePage'
import Button from '@/components/ui/Button'
import { isChunkLoadError, reloadOnceForChunkError } from '@/lib/chunkReload'
import s from '@/components/StatePage.module.css'

export default function ErrorPage({ error, unstable_retry }: { error: Error & { digest?: string }; unstable_retry: () => void }) {
  useEffect(() => {
    // After a redeploy an open tab can ask for files that no longer exist.
    // Reloading once fetches the new build.
    if (isChunkLoadError(error)) {
      reloadOnceForChunkError()
      return
    }
    console.error('Application error:', error)
  }, [error])

  return (
    <StatePage
      sign={<TriangleAlert />}
      title="This page didn't load"
      actions={
        <>
          <Button size="lg" onClick={() => unstable_retry()}>
            Try again
          </Button>
          <Button as="link" href="/" size="lg" variant="outline">
            Go home
          </Button>
        </>
      }
    >
      <p>Something went wrong on our side. Trying again usually works.</p>
      {process.env.NODE_ENV === 'development' && error.message && <p className={s.detail}>{error.message}</p>}
    </StatePage>
  )
}
