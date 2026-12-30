'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAdminDo, useAdminRefresh, useFlaggedComments } from '@/api/hooks/useAdmin'
import { adminService } from '@/api/services/adminService'
import { SelectField } from '@/components/account/Field'
import { plural, when } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { useMay } from './nav'
import { Ask, Load, None, Pager, State, Top, type Question } from './parts'
import s from './admin.module.css'

export default function Comments() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [q, setQ] = useState<Question | null>(null)
  const found = useFlaggedComments({ status, page, limit: 20 })
  const refresh = useAdminRefresh()
  const run = useAdminDo()
  const act = useMay()('content_moderation:act')
  return (
    <>
      <Top title="Comments">Comments people reported, or that our checks flagged.</Top>
      <div className={s.filters} data-few="">
        <SelectField label="Show" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={[['', 'Needs a look'], ['flagged', 'Flagged'], ['hidden', 'Hidden'], ['visible', 'Showing']]} />
      </div>
      <Load from={found} what="comments">
        {({ comments, pagination }) =>
          comments.length ? (
            <>
              <ul className={s.list} data-stale={found.isPlaceholderData || undefined}>
                {comments.map((c) => (
                  <li key={c._id} className={s.item}>
                    <div>
                      <p className={s.words} style={{ margin: 0 }}>
                        “{c.content}”
                      </p>
                      <p className={s.meta}>
                        {c.user_id ? <Link href={`/admin/users/${c.user_id._id}`}>{c.user_id.display_name}</Link> : <span>Someone who has left</span>}
                        {c.campaign_id && (
                          <Link href={`/campaigns/${c.campaign_id._id}`} target="_blank">
                            {c.campaign_id.title}
                          </Link>
                        )}
                        <span>{when(c.created_at)}</span>
                        {c.report_count > 0 && <span>{plural(c.report_count, 'report')}</span>}
                      </p>
                    </div>
                    <State of={c.is_deleted ? 'removed' : c.status} />
                    {act && !c.is_deleted && (
                      <div className={s.acts}>
                        {(c.status !== 'visible' || c.report_count > 0) && (
                          <Button size="sm" onClick={() => run(() => adminService.moderateComment(c._id, { action: 'unhide' }), c.status === 'hidden' ? 'Comment is showing' : 'Marked as fine')}>
                            {c.status === 'hidden' ? 'Show it again' : 'It’s fine'}
                          </Button>
                        )}
                        {c.status !== 'hidden' && (
                          <Button size="sm" variant="secondary" onClick={() => run(() => adminService.moderateComment(c._id, { action: 'hide' }), 'Comment hidden')}>
                            Hide
                          </Button>
                        )}
                        <Button size="sm" variant="danger" onClick={() => setQ({ title: 'Remove this comment?', text: 'You can’t bring it back. Hide it instead if you’re not sure.', label: 'Why?', least: 5, action: 'Remove it', danger: true, done: 'Comment removed', run: (w) => adminService.moderateComment(c._id, { action: 'remove', reason: w }).then(refresh) })}>
                          Remove
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>{status ? 'No comments here.' : 'No comments need a look.'}</None>
          )
        }
      </Load>
      <Ask q={q} onClose={() => setQ(null)} />
    </>
  )
}
