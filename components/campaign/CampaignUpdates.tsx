'use client'

import React, { useState } from 'react'
import { toast } from 'react-toastify'
import { useCampaignUpdates, useCreateCampaignUpdate, useDeleteCampaignUpdate } from '@/api/hooks/useCampaignUpdates'
import { Ask, type Question } from '@/components/ui/Ask'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import { normalizeImageUrl } from '@/utils/imageUtils'
import { timeAgo } from '@/utils/timeAgo'
import s from './detail.module.css'

const BLANK = { title: '', content: '', imageUrl: '' }

export const CampaignUpdates: React.FC<{ campaignId: string; isCreator?: boolean }> = ({ campaignId, isCreator = false }) => {
  const { data, isLoading, isError, refetch } = useCampaignUpdates(campaignId)
  const createUpdate = useCreateCampaignUpdate(campaignId)
  const deleteUpdate = useDeleteCampaignUpdate(campaignId)
  const [asking, setAsking] = useState<Question | null>(null)
  const [writing, setWriting] = useState(false)
  const [form, setForm] = useState(BLANK)
  const set = (patch: Partial<typeof BLANK>) => setForm((f) => ({ ...f, ...patch }))

  const updates = [...(data ?? [])].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  const post = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.title.trim().length < 5) return void toast.error('Give it a title of at least 5 letters')
    if (form.content.trim().length < 10) return void toast.error('Write a little more about what’s new')
    try {
      await createUpdate.mutateAsync({
        title: form.title.trim(),
        content: form.content.trim(),
        imageUrl: form.imageUrl.trim() || undefined,
      })
      setForm(BLANK)
      setWriting(false)
      toast.success('Update posted')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Your update didn’t post. Please try again.'))
    }
  }
  const remove = (id: string) => {
    setAsking({ title: 'Delete this update?', text: 'People who follow this campaign won’t see it any more.', action: 'Delete it', danger: true, run: () => deleteUpdate.mutateAsync(id) })
  }

  return (
    <div className={s.block}>
      <Ask q={asking} onClose={() => setAsking(null)} />
      {isCreator && !writing && (
        <Button variant="secondary" onClick={() => setWriting(true)}>
          Post an update
        </Button>
      )}
      {isCreator && writing && (
        <form className={s.form} onSubmit={post}>
          <label>
            Title
            <input type="text" maxLength={100} value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label>
            What’s new?
            <textarea rows={5} maxLength={2000} value={form.content} onChange={(e) => set({ content: e.target.value })} />
          </label>
          <label>
            Photo link (optional)
            <input type="url" placeholder="https://" value={form.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} />
          </label>
          <div className={s.row}>
            <Button type="submit" disabled={!form.title.trim() || !form.content.trim()} isLoading={createUpdate.isPending}>
              Post update
            </Button>
            <Button type="button" variant="ghost" onClick={() => setWriting(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className={s.waiting} aria-label="Loading updates" />
      ) : isError ? (
        <p className={s.quiet}>
          The updates didn’t load.{' '}
          <button type="button" className={s.link} onClick={() => refetch()}>
            Try again
          </button>
        </p>
      ) : updates.length > 0 ? (
        <ol className={s.updates}>
          {updates.map((u) => (
            <li key={u.id}>
              <time dateTime={u.createdAt}>{timeAgo(u.createdAt)}</time>
              <div>
                <h3>{u.title}</h3>
                <p className={s.prose}>{u.content}</p>
                {u.imageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={normalizeImageUrl(u.imageUrl) || u.imageUrl} alt="" loading="lazy" />
                )}
                {isCreator && (
                  <button type="button" className={s.link} disabled={deleteUpdate.isPending} onClick={() => remove(u.id)}>
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className={s.quiet}>
          {isCreator ? 'Post your first update so supporters can see where their help is going.' : 'No updates yet.'}
        </p>
      )}
    </div>
  )
}
