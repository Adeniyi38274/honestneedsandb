'use client'

import React, { useState } from 'react'
import { Flag } from 'lucide-react'
import {
  useCampaignMilestones,
  useCreateMilestone,
  useCheckMilestones,
  useDeleteMilestone,
} from '@/api/hooks/useCampaignMilestones'
import { Ask, type Question } from '@/components/ui/Ask'
import { Button } from '@/components/ui/Button'
import { timeAgo } from '@/utils/timeAgo'
import s from './detail.module.css'

const BLANK = { title: '', message: '' }

/** Goals reached so far. Creators can add their own and re-check automatic ones. */
export const CampaignMilestones: React.FC<{ campaignId: string; isCreator?: boolean }> = ({ campaignId, isCreator = false }) => {
  const { data: milestones = [] } = useCampaignMilestones(campaignId)
  const create = useCreateMilestone(campaignId)
  const check = useCheckMilestones(campaignId)
  const remove = useDeleteMilestone(campaignId)
  const [asking, setAsking] = useState<Question | null>(null)
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState(BLANK)
  if (milestones.length === 0 && !isCreator) return null

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    if (form.title.trim().length < 3) return
    create.mutate(
      { title: form.title.trim(), message: form.message.trim() || undefined },
      {
        onSuccess: () => {
          setForm(BLANK)
          setAdding(false)
        },
      }
    )
  }

  return (
    <div className={s.block}>
      <h3>Milestones</h3>
      <Ask q={asking} onClose={() => setAsking(null)} />
      {milestones.length > 0 ? (
        <ul className={s.people}>
          {milestones.map((m) => (
            <li key={m._id}>
              <span className={s.shareIcon}>
                <Flag size={20} aria-hidden />
              </span>
              <p>
                <strong>{m.title}</strong>
                {m.message && <span>{m.message}</span>}
                <small>
                  {timeAgo(m.reached_at)}
                  {isCreator && (
                    <button
                      type="button"
                      className={s.link}
                      onClick={() => setAsking({ title: 'Remove this milestone?', action: 'Remove it', danger: true, run: async () => remove.mutate(m._id) })}
                    >
                      Remove
                    </button>
                  )}
                </small>
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className={s.quiet}>No milestones reached yet.</p>
      )}

      {isCreator && !adding && (
        <div className={s.row}>
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            Add a milestone
          </Button>
          <Button size="sm" variant="ghost" isLoading={check.isPending} onClick={() => check.mutate()}>
            Check for new ones
          </Button>
        </div>
      )}
      {isCreator && adding && (
        <form className={s.form} onSubmit={add}>
          <label>
            Milestone
            <input
              type="text"
              maxLength={200}
              placeholder="First 100 supporters"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </label>
          <label>
            Message (optional)
            <input type="text" maxLength={1000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
          </label>
          <div className={s.row}>
            <Button type="submit" disabled={form.title.trim().length < 3} isLoading={create.isPending}>
              Add milestone
            </Button>
            <Button type="button" variant="ghost" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}

export default CampaignMilestones
