'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { communityService, type CommunityPost } from '@/services/videoService'
import s from './landing.module.css'

const author = (p: CommunityPost) =>
  typeof p.author_id === 'object' && p.author_id
    ? p.author_id.display_name || p.author_id.username || 'A neighbor'
    : 'A neighbor'

/** The three latest public posts from the community feed. */
export default function CommunityPosts() {
  const [posts, setPosts] = useState<CommunityPost[]>([])

  useEffect(() => {
    let cancelled = false
    communityService
      .listFeed({ limit: 3 })
      .then((res) => !cancelled && setPosts(res.items ?? []))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      {posts.length > 0 && (
        <ul className={s.posts}>
          {posts.map((p) => (
            <li key={p._id}>
              <p>{p.body}</p>
              <span>{author(p)}</span>
            </li>
          ))}
        </ul>
      )}
      <Link href="/community" className={`${s.btn} ${s.btnGreen}`}>
        Open the community feed
      </Link>
    </>
  )
}
