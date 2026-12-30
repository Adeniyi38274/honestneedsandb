'use client'

import { useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { CloudOff } from 'lucide-react'
import { toast } from 'react-toastify'
import a from '@/components/account/account.module.css'
import { TextField } from '@/components/account/Field'
import { useScrollProgress } from '@/components/landing/useScrollProgress'
import { Modal } from '@/components/Modal'
import { SignIn } from '@/components/rewards/Shell'
import StatePage, { PageLoader } from '@/components/StatePage'
import { whole } from '@/components/studio/data'
import st from '@/components/studio/studio.module.css'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { communityService, type CommunityPost } from '@/services/videoService'
import { useAuthStore } from '@/store/authStore'
import { normalizeImageUrl } from '@/utils/imageUtils'
import { person } from './people'
import Post, { FEED, patchPost, type Feed } from './Post'
import s from './community.module.css'

const MAX_POST = 5000

/** What members are saying, newest first. */
export default function Community() {
  const signedIn = useAuthStore((state) => state.isAuthenticated)
  const me = useAuthStore((state) => state.user?.id)
  const qc = useQueryClient()
  const { data, isLoading, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: FEED,
    queryFn: ({ pageParam }) => communityService.listFeed({ cursor: pageParam, limit: 20 }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.next_cursor ?? undefined,
    staleTime: 20_000,
  })
  const [text, setText] = useState('')
  const [going, setGoing] = useState<CommunityPost | null>(null)

  const post = useMutation({
    mutationFn: () => communityService.createPost(text.trim()),
    onSuccess: () => {
      setText('')
      toast.success('Your post is up')
      void qc.invalidateQueries({ queryKey: FEED })
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'Your post didn’t go up. Try again.')),
  })
  const remove = useMutation({
    mutationFn: (p: CommunityPost) => communityService.deletePost(p._id, person(p.author_id).id !== me),
    onSuccess: (_r, p) => {
      qc.setQueryData<Feed>(FEED, (f) => patchPost(f, p._id, () => null))
      setGoing(null)
      toast.success(person(p.author_id).id === me ? 'Your post was deleted' : 'The post was removed')
    },
    onError: (e) => toast.error(getApiErrorMessage(e, 'The post wasn’t deleted. Try again.')),
  })
  const send = (e: FormEvent) => {
    e.preventDefault()
    if (text.trim() && !post.isPending) post.mutate()
  }

  const posts = data?.pages.flatMap((p) => p.items) ?? []
  const left = MAX_POST - text.length
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <header className={s.lead}>
          <div>
            <h1 data-words="">What people are saying</h1>
            <p className={a.lead}>Thank someone, share news, or ask the community a question.</p>
          </div>
          <Circle posts={posts} />
        </header>
        <div className={s.board}>
          <section className={s.write} aria-labelledby="write">
            <h2 id="write">{signedIn ? 'Write a post' : 'Join in'}</h2>
            {signedIn ? (
              <form onSubmit={send} style={{ display: 'grid', gap: 14 }}>
                <TextField label="Your post" rows={5} maxLength={MAX_POST} value={text} onChange={(e) => setText(e.target.value)} />
                <div className={s.foot}>
                  <p className={a.soft} aria-live="polite">
                    {left <= 300 ? `${whole(left)} characters left` : 'Everyone can see it.'}
                  </p>
                  <Button type="submit" size="lg" disabled={!text.trim()} isLoading={post.isPending}>
                    Post
                  </Button>
                </div>
              </form>
            ) : (
              <SignIn>Log in to post, comment and like.</SignIn>
            )}
          </section>
          <section aria-label="Posts">
            {isLoading ? (
              <PageLoader label="Loading posts" />
            ) : isError && !data ? (
              <StatePage sign={<CloudOff size={64} />} title="We couldn’t load the posts" actions={<Button size="lg" onClick={() => refetch()}>Try again</Button>}>
                Check your connection, then try again.
              </StatePage>
            ) : posts.length === 0 ? (
              <p className={st.none} style={{ marginTop: 0 }}>
                Nobody has posted yet. You could be the first.
              </p>
            ) : (
              <div className={s.feed}>
                {posts.map((p) => (
                  <Post key={p._id} post={p} onDelete={setGoing} />
                ))}
                {hasNextPage && (
                  <Button variant="secondary" size="lg" isLoading={isFetchingNextPage} onClick={() => fetchNextPage()} style={{ justifySelf: 'center', marginTop: 18 }}>
                    Show more posts
                  </Button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
      <Modal
        isOpen={!!going}
        onClose={() => setGoing(null)}
        title="Delete this post?"
        footer={
          <>
            <Button variant="secondary" size="lg" onClick={() => setGoing(null)}>
              Keep it
            </Button>
            <Button variant="danger" size="lg" isLoading={remove.isPending} onClick={() => going && remove.mutate(going)}>
              Delete post
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 18 }}>The post and its comments will be gone for good.</p>
      </Modal>
    </div>
  )
}

/** The latest people to post, standing in a ring that turns with the page. */
function Circle({ posts }: { posts: CommunityPost[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useScrollProgress(ref, (p) => ref.current?.style.setProperty('--p', p.toFixed(3)), { start: (h) => h * 0.9, end: () => 0, calm: 0.3 })
  const people = [...new Map(posts.map((p) => person(p.author_id)).map((x) => [x.id ?? x.name, x])).values()].slice(0, 9)
  const seats = Math.max(7, people.length)
  return (
    <div ref={ref} className={s.scene} aria-hidden="true">
      <ul className={s.circle} style={{ '--turn': `${360 / seats}deg` } as CSSProperties}>
        {Array.from({ length: seats }, (_, i) => {
          const who = people[i]
          return (
            <li key={i} style={{ '--i': i } as CSSProperties}>
              <b>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {who?.photo ? <img src={normalizeImageUrl(who.photo) || who.photo} alt="" /> : who?.name.charAt(0).toUpperCase()}
              </b>
              <i />
            </li>
          )
        })}
      </ul>
    </div>
  )
}
