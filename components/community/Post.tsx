'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useInfiniteQuery, useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { BadgeCheck, Flag, Heart, MessageCircle, Play, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import a from '@/components/account/account.module.css'
import { TextField } from '@/components/account/Field'
import { Report } from '@/components/campaign/ReportCampaign'
import { Modal } from '@/components/Modal'
import { when, whole } from '@/components/studio/data'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { communityService, type CommunityComment, type CommunityPost } from '@/services/videoService'
import { useAuthStore } from '@/store/authStore'
import { normalizeImageUrl } from '@/utils/imageUtils'
import { Face, person } from './people'
import s from './community.module.css'

export type Feed = InfiniteData<{ items: CommunityPost[]; next_cursor: string | null }>
export const FEED = ['community', 'feed'] as const
const LONG = 700
const MAX_REPLY = 1000

/** Changes one post wherever it sits in the loaded pages. */
export const patchPost = (feed: Feed | undefined, id: string, change: (p: CommunityPost) => CommunityPost | null): Feed | undefined =>
  feed && { ...feed, pages: feed.pages.map((page) => ({ ...page, items: page.items.flatMap((p) => (p._id === id ? (change(p) ?? []) : p)) })) }

/** Sends signed-out people to log in, and brings them back here. */
export function useMember() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const router = useRouter()
  const here = usePathname()
  return (then: () => void) => (signedIn ? then() : router.push(`/login?redirect=${encodeURIComponent(here)}`))
}

export default function Post({ post, onDelete }: { post: CommunityPost; onDelete: (post: CommunityPost) => void }) {
  const user = useAuthStore((state) => state.user)
  const me = user?.id
  const [reporting, setReporting] = useState(false)
  const qc = useQueryClient()
  const asMember = useMember()
  const [open, setOpen] = useState(false)
  const [full, setFull] = useState(post.body.length <= LONG)
  const by = person(post.author_id)

  const like = useMutation({
    mutationFn: () => communityService.toggleLike(post._id),
    onMutate: () => {
      const before = { liked_by_viewer: post.liked_by_viewer, like_count: post.like_count }
      qc.setQueryData<Feed>(FEED, (f) => patchPost(f, post._id, (p) => ({ ...p, liked_by_viewer: !p.liked_by_viewer, like_count: Math.max(0, p.like_count + (p.liked_by_viewer ? -1 : 1)) })))
      return before
    },
    onSuccess: (r) => qc.setQueryData<Feed>(FEED, (f) => patchPost(f, post._id, (p) => ({ ...p, liked_by_viewer: r.liked, like_count: r.like_count }))),
    onError: (e, _v, before) => {
      if (before) qc.setQueryData<Feed>(FEED, (f) => patchPost(f, post._id, (p) => ({ ...p, ...before })))
      toast.error(getApiErrorMessage(e, 'Your like didn’t save. Try again.'))
    },
  })

  const media = (post.media ?? []).filter((m) => m.image_url || m.video_id)
  return (
    <article id={post._id} className={s.sheet} aria-label={`Post by ${by.name}`}>
      <div className={s.by}>
        <Face {...by} />
        <div>
          <strong>
            {by.name}
            {by.verified && <BadgeCheck size={19} aria-label="Verified" />}
          </strong>
          <small>
            <time dateTime={post.created_at}>{when(post.created_at)}</time>
          </small>
        </div>
        {!(me && by.id === me) && (
          <button type="button" className={s.trash} aria-label="Report this post" onClick={() => asMember(() => setReporting(true))}>
            <Flag size={19} />
          </button>
        )}
        {!!me && (by.id === me || user?.role === 'admin') && (
          <button type="button" className={s.trash} aria-label={by.id === me ? 'Delete this post' : 'Remove this post'} onClick={() => onDelete(post)}>
            <Trash2 size={20} />
          </button>
        )}
      </div>
      <Report isOpen={reporting} onClose={() => setReporting(false)} what="post" id={post._id} />
      {post.body && (
        <div className={s.body}>
          {full ? post.body : `${post.body.slice(0, LONG).trimEnd()}… `}
          {!full && (
            <button type="button" onClick={() => setFull(true)}>
              Read more
            </button>
          )}
        </div>
      )}
      {media.length > 0 && (
        <div className={s.media}>
          {media.map((m, i) => {
            const video = m.video_id && typeof m.video_id === 'object' ? m.video_id : null
            const id = video?._id ?? (typeof m.video_id === 'string' ? m.video_id : null)
            const picture = m.image_url || video?.thumbnail_url
            // eslint-disable-next-line @next/next/no-img-element
            const img = picture && <img src={normalizeImageUrl(picture) || picture} alt="" loading="lazy" />
            return id ? (
              <Link key={i} href={`/videos/${id}`}>
                {img}
                <span>
                  <Play size={18} fill="currentColor" aria-hidden /> {video?.title || 'Watch the video'}
                </span>
              </Link>
            ) : (
              <div key={i}>{img}</div>
            )
          })}
        </div>
      )}
      <div className={s.bar}>
        <button type="button" aria-pressed={!!post.liked_by_viewer} aria-label={`Like, ${whole(post.like_count)}`} disabled={like.isPending} onClick={() => asMember(() => like.mutate())}>
          <Heart size={21} aria-hidden /> {whole(post.like_count)}
        </button>
        <button type="button" aria-expanded={open} aria-label={`Comments, ${whole(post.comment_count)}`} onClick={() => setOpen(!open)}>
          <MessageCircle size={21} aria-hidden /> {whole(post.comment_count)}
        </button>
      </div>
      {open && <Replies post={post} />}
    </article>
  )
}

function Replies({ post }: { post: CommunityPost }) {
  const { user, isAuthenticated: signedIn } = useAuthStore()
  const here = usePathname()
  const qc = useQueryClient()
  const key = ['community', 'comments', post._id]
  const { data, isLoading, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: key,
    queryFn: ({ pageParam }) => communityService.listComments(post._id, { cursor: pageParam, limit: 20 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    staleTime: 20_000,
  })
  const [text, setText] = useState('')
  const count = (by: number) => qc.setQueryData<Feed>(FEED, (f) => patchPost(f, post._id, (p) => ({ ...p, comment_count: Math.max(0, p.comment_count + by) })))
  const add = useMutation({
    mutationFn: () => communityService.createComment(post._id, text.trim()),
    onSuccess: () => {
      setText('')
      count(1)
      void qc.invalidateQueries({ queryKey: key })
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'Your comment didn’t post. Try again.')),
  })
  const [reporting, setReporting] = useState<CommunityComment | null>(null)
  const [going, setGoing] = useState<CommunityComment | null>(null)
  const asMember = useMember()
  const remove = useMutation({
    mutationFn: (c: CommunityComment) => communityService.deleteComment(c._id, person(c.author_id).id !== user?.id),
    onSuccess: () => {
      setGoing(null)
      count(-1)
      void qc.invalidateQueries({ queryKey: key })
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'That comment wasn’t deleted. Try again.')),
  })
  const send = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim() && !add.isPending) add.mutate()
  }
  const items = data?.pages.flatMap((p) => p.items) ?? []

  return (
    <div className={s.replies}>
      {isLoading ? (
        <p className={a.soft}>Loading comments…</p>
      ) : isError && !data ? (
        <p>
          We couldn’t load the comments.{' '}
          <button type="button" className={s.more} onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : (
        items.length > 0 && (
          <ul>
            {items.map((c) => {
              const by = person(c.author_id)
              return (
                <li key={c._id}>
                  <Face {...by} small />
                  <div>
                    <strong>{by.name}</strong>
                    <small>{when(c.created_at)}</small>
                    <p>{c.body}</p>
                  </div>
                  <div style={{ display: 'flex' }}>
                    {by.id !== user?.id && (
                      <button type="button" className={s.trash} aria-label={`Report ${by.name}’s comment`} onClick={() => asMember(() => setReporting(c))}>
                        <Flag size={17} />
                      </button>
                    )}
                    {!!user && (by.id === user.id || user.role === 'admin') && (
                      <button type="button" className={s.trash} aria-label={by.id === user.id ? 'Delete your comment' : `Remove ${by.name}’s comment`} onClick={() => setGoing(c)}>
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        )
      )}
      {reporting && <Report isOpen onClose={() => setReporting(null)} what="comment" id={reporting._id} />}
      <Modal
        isOpen={!!going}
        onClose={() => setGoing(null)}
        title="Delete this comment?"
        footer={
          <>
            <Button variant="secondary" size="lg" onClick={() => setGoing(null)}>
              Keep it
            </Button>
            <Button variant="danger" size="lg" isLoading={remove.isPending} onClick={() => going && remove.mutate(going)}>
              Delete comment
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>“{going?.body.slice(0, 200)}”</p>
      </Modal>
      {hasNextPage && (
        <button type="button" className={s.more} disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
          {isFetchingNextPage ? 'Loading…' : 'Show more comments'}
        </button>
      )}
      {signedIn ? (
        <form onSubmit={send}>
          <TextField label="Add a comment" rows={1} style={{ minHeight: 56 }} maxLength={MAX_REPLY} value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" size="lg" disabled={!text.trim()} isLoading={add.isPending}>
            Comment
          </Button>
        </form>
      ) : (
        <p>
          <Link className={a.link} href={`/login?redirect=${encodeURIComponent(here)}`}>
            Log in
          </Link>{' '}
          to add a comment.
        </p>
      )}
    </div>
  )
}
