'use client'

import React, { useRef, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Heart } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import {
  useCampaignComments,
  useCreateComment,
  useDeleteComment,
  useUpdateComment,
  useToggleCommentLike,
  useReportComment,
  useCommentReplies,
} from '@/api/hooks/useCampaignComments'
import { CampaignComment, ENCOURAGEMENT_OPTIONS } from '@/api/services/campaignCommentService'
import { Ask, type Question } from '@/components/ui/Ask'
import { Button } from '@/components/ui/Button'
import { timeAgo } from '@/utils/timeAgo'
import s from './detail.module.css'

const initials = (name?: string) =>
  (name || 'A')
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

interface CommentItemProps {
  campaignId: string
  comment: CampaignComment
  userId?: string
  isCampaignCreator?: boolean
  onReply: (comment: CampaignComment) => void
}

function CommentItem({ campaignId, comment, userId, isCampaignCreator, onReply }: CommentItemProps) {
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState<Question | null>(null)
  const [draft, setDraft] = useState<string | null>(null) // text while editing
  const { data: replies = [], isLoading } = useCommentReplies(campaignId, comment._id, open)
  const like = useToggleCommentLike(campaignId)
  const report = useReportComment(campaignId)
  const remove = useDeleteComment(campaignId)
  const update = useUpdateComment(campaignId)

  const mine = !!userId && comment.user_id === userId
  const cheer = ENCOURAGEMENT_OPTIONS.find((o) => o.key === comment.encouragement_key)

  return (
    <li className={s.comment}>
      <span
        className={s.avatar}
        aria-hidden
        style={comment.author_avatar_url ? { backgroundImage: `url(${JSON.stringify(comment.author_avatar_url)})` } : undefined}
      >
        {!comment.author_avatar_url && initials(comment.author_name)}
      </span>
      <div>
        <Ask q={asking} onClose={() => setAsking(null)} />
        <p className={s.commentHead}>
          <strong>{comment.author_name || 'Someone'}</strong>
          {comment.is_creator && <b>Organizer</b>}
          <small>{timeAgo(comment.created_at)}</small>
        </p>
        {cheer && <p className={s.cheer}>{cheer.label}</p>}
        {draft === null ? (
          comment.content && <p className={s.prose}>{comment.content}</p>
        ) : (
          <form
            className={s.form}
            onSubmit={(e) => {
              e.preventDefault()
              const content = draft.trim()
              if (content) update.mutate({ commentId: comment._id, content }, { onSuccess: () => setDraft(null) })
            }}
          >
            <textarea aria-label="Edit your comment" rows={3} maxLength={2000} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <div className={s.row}>
              <Button size="sm" type="submit" disabled={!draft.trim()} isLoading={update.isPending}>
                Save
              </Button>
              <Button size="sm" type="button" variant="ghost" onClick={() => setDraft(null)}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        <div className={s.commentActions}>
          <button
            type="button"
            aria-pressed={!!comment.liked_by_me}
            aria-label={`Like, ${comment.like_count || 0} so far`}
            disabled={!userId || like.isPending}
            onClick={() => like.mutate(comment._id)}
          >
            <Heart size={17} aria-hidden fill={comment.liked_by_me ? 'currentColor' : 'none'} />
            {comment.like_count > 0 ? comment.like_count : 'Like'}
          </button>
          {userId && !comment.parent_id && (
            <button type="button" onClick={() => onReply(comment)}>
              Reply
            </button>
          )}
          {!comment.parent_id && comment.reply_count > 0 && (
            <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
              {open ? 'Hide replies' : `${comment.reply_count} ${comment.reply_count === 1 ? 'reply' : 'replies'}`}
            </button>
          )}
          {mine && comment.comment_type === 'comment' && draft === null && (
            <button type="button" onClick={() => setDraft(comment.content || '')}>
              Edit
            </button>
          )}
          {(mine || isCampaignCreator) && (
            <button type="button" onClick={() => setAsking({ title: 'Delete this comment?', action: 'Delete it', danger: true, run: async () => remove.mutate(comment._id) })}>
              Delete
            </button>
          )}
          {userId && !mine && (
            <button type="button" disabled={report.isPending} onClick={() => report.mutate(comment._id)}>
              Report
            </button>
          )}
        </div>
        {open && (
          <ul className={s.replies}>
            {isLoading && <li className={s.waiting} aria-label="Loading replies" />}
            {replies.map((r) => (
              <CommentItem key={r._id} campaignId={campaignId} comment={r} userId={userId} isCampaignCreator={isCampaignCreator} onReply={onReply} />
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

/** Public comments, with one-tap encouragement, replies, likes, editing and reporting. */
export const CampaignComments: React.FC<{ campaignId: string; isCreator?: boolean }> = ({ campaignId, isCreator = false }) => {
  const { user } = useAuthStore()
  const router = useRouter()
  const pathname = usePathname()
  const box = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [replyTo, setReplyTo] = useState<CampaignComment | null>(null)
  const { data, isLoading } = useCampaignComments(campaignId, { sort: 'newest' })
  const create = useCreateComment(campaignId)

  const comments = data?.comments || []
  const total = data?.pagination?.total ?? comments.length

  const post = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    create.mutate(
      { content: text.trim(), is_anonymous: anonymous, parent_id: replyTo?._id ?? null },
      {
        onSuccess: () => {
          setText('')
          setReplyTo(null)
        },
      }
    )
  }
  const reply = (comment: CampaignComment) => {
    setReplyTo(comment)
    box.current?.focus()
  }

  return (
    <div className={s.block}>
      <h3>
        Comments{total > 0 && <small> {total}</small>}
      </h3>
      {user ? (
        <form className={s.form} onSubmit={post}>
          <div className={s.cheers} role="group" aria-label="Send quick encouragement">
            {ENCOURAGEMENT_OPTIONS.map((o) => (
              <button
                key={o.key}
                type="button"
                disabled={create.isPending}
                onClick={() => create.mutate({ comment_type: 'encouragement', encouragement_key: o.key })}
              >
                {o.label}
              </button>
            ))}
          </div>
          <label>
            {replyTo ? `Reply to ${replyTo.author_name}` : 'Leave a comment or ask a question'}
            <textarea ref={box} rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <div className={s.row}>
            <Button type="submit" disabled={!text.trim()} isLoading={create.isPending}>
              {replyTo ? 'Reply' : 'Post comment'}
            </Button>
            {replyTo && (
              <Button type="button" variant="ghost" onClick={() => setReplyTo(null)}>
                Cancel reply
              </Button>
            )}
            <label className={s.check}>
              <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
              Post without my name
            </label>
          </div>
        </form>
      ) : (
        <p className={s.quiet}>
          <button
            type="button"
            className={s.link}
            onClick={() => {
              localStorage.setItem('redirect_after_login', pathname || `/campaigns/${campaignId}`)
              router.push('/login')
            }}
          >
            Log in
          </button>{' '}
          to leave a comment or send encouragement.
        </p>
      )}

      {isLoading ? (
        <div className={s.waiting} aria-label="Loading comments" />
      ) : comments.length > 0 ? (
        <ul className={s.comments}>
          {comments.map((c) => (
            <CommentItem key={c._id} campaignId={campaignId} comment={c} userId={user?.id} isCampaignCreator={isCreator} onReply={reply} />
          ))}
        </ul>
      ) : (
        <p className={s.quiet}>No comments yet.</p>
      )}
    </div>
  )
}

export default CampaignComments
