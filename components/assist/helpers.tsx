'use client'

import { useRef, useState } from 'react'
import { Plus, Send, X } from 'lucide-react'
import { useAdvise, useBuildTeam, useCoach, useDraftCampaign, useGenerateQuests, useOptimizeCampaign, useViralScore } from '@/api/hooks/useAI'
import a from '@/components/account/account.module.css'
import { Field, SelectField, TextField } from '@/components/account/Field'
import { Button } from '@/components/ui/Button'
import { getApiErrorMessage } from '@/lib/api'
import type { CoachPersona } from '@/types/ai'
import { CopyBlock, Helper } from './parts'
import s from './assist.module.css'

const submit = (run: () => void) => (e: React.FormEvent) => {
  e.preventDefault()
  run()
}

export function Writer() {
  const write = useDraftCampaign()
  const [brief, setBrief] = useState('')
  const [tone, setTone] = useState('hopeful')
  const [goal, setGoal] = useState('')
  const [short, setShort] = useState(false)
  const made = write.data
  return (
    <Helper
      title="Write my story"
      text="Say what’s going on in your own words. You’ll get a first draft to edit."
      busy={write.isPending}
      error={write.error}
      plain={made?.ai_unavailable}
      empty="Your draft will appear here."
      form={
        <form
          className={a.form}
          noValidate
          onSubmit={submit(() => {
            if (brief.trim().length < 10) return setShort(true)
            write.mutate({ brief: brief.trim(), tone, goal_amount: Number(goal.replace(/[$,\s]/g, '')) || undefined })
          })}
        >
          <TextField label="What happened, and what will the help pay for?" rows={6} maxLength={4000} value={brief} error={short ? 'Write a sentence or two first' : undefined} onChange={(e) => (setBrief(e.target.value), setShort(false))} />
          <div className={a.pair}>
            <SelectField label="How should it sound?" value={tone} onChange={setTone} options={[['hopeful', 'Hopeful'], ['urgent', 'Urgent'], ['grateful', 'Grateful'], ['heartfelt', 'Heartfelt'], ['matter-of-fact', 'Matter of fact']]} />
            <Field label="Goal (optional)" lead="$" inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value)} />
          </div>
          <Button type="submit" size="lg" isLoading={write.isPending}>
            {made ? 'Write another' : 'Write a draft'}
          </Button>
        </form>
      }
    >
      {made && (
        <>
          {made.title_options?.map((t, i) => <CopyBlock key={t} label={i ? 'Another title' : 'Title'} text={t} />)}
          <CopyBlock label="Story" text={made.description} />
          <CopyBlock label="Short version" text={made.short_summary} />
          <CopyBlock label="How to ask" text={made.suggested_ask} />
          <CopyBlock label="Your first update" text={made.first_update_template} />
        </>
      )}
    </Helper>
  )
}

export function Advice({ campaignId }: { campaignId?: string }) {
  const ask = useAdvise()
  const [q, setQ] = useState('')
  return (
    <Helper
      title="Ask for advice"
      text={campaignId ? 'Ask anything about this campaign.' : 'Ask about raising money, sharing, or keeping people up to date.'}
      busy={ask.isPending}
      error={ask.error}
      empty="The answer will appear here."
      form={
        <form className={a.form} onSubmit={submit(() => q.trim() && ask.mutate({ question: q.trim(), campaignId }))}>
          <TextField label="Your question" rows={4} maxLength={2000} value={q} placeholder="How can I get more shares in my first week?" onChange={(e) => setQ(e.target.value)} />
          <Button type="submit" size="lg" disabled={!q.trim()} isLoading={ask.isPending}>
            Ask
          </Button>
        </form>
      }
    >
      {ask.data && (
        <>
          <p className={s.text}>{ask.data.answer}</p>
          {ask.data.suggestions?.length > 0 && <List title="Things to try" items={ask.data.suggestions} />}
        </>
      )}
    </Helper>
  )
}

const List = ({ title, items }: { title: string; items: string[] }) => (
  <div className={s.list}>
    <h3>{title}</h3>
    <ul>
      {items.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  </div>
)

type Turn = { mine: boolean; text: string; steps?: string[] }
const VOICES: [CoachPersona, string][] = [
  ['mentor', 'Steady'],
  ['encourager', 'Encouraging'],
  ['strategist', 'Practical'],
]
export function Coach() {
  const coach = useCoach()
  const [persona, setPersona] = useState<CoachPersona>('mentor')
  const [text, setText] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const end = useRef<HTMLDivElement>(null)
  const down = () => requestAnimationFrame(() => end.current?.parentElement?.scrollTo({ top: 1e6, behavior: 'smooth' }))
  const send = () => {
    const message = text.trim()
    if (!message || coach.isPending) return
    setTurns((t) => [...t, { mine: true, text: message }])
    setText('')
    down()
    coach.mutate(
      { message, persona },
      {
        onSuccess: (r) => {
          setTurns((t) => [...t, { mine: false, text: r.reply, steps: r.next_steps }])
          down()
        },
        // The words go back in the box, so nothing has to be typed again.
        onError: () => {
          setTurns((t) => t.slice(0, -1))
          setText(message)
        },
      }
    )
  }
  return (
    <section className={s.helper}>
      <div>
        <h2>Talk it through</h2>
        <p className={a.lead}>A coach for the days when you’re not sure what to do next.</p>
        <div className={a.chips} role="group" aria-label="How should the coach sound?" style={{ marginTop: 28 }}>
          {VOICES.map(([key, name]) => (
            <button key={key} type="button" aria-pressed={persona === key} onClick={() => setPersona(key)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className={s.chat}>
        <div role="log">
          {turns.length === 0 && <p className={a.soft}>Say what’s on your mind to begin.</p>}
          {turns.map((t, i) => (
            <div key={i} data-mine={t.mine || undefined}>
              <p>{t.text}</p>
              {!!t.steps?.length && (
                <ul>
                  {t.steps.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {coach.isPending && <p className={a.soft}>Thinking</p>}
          <div ref={end} />
        </div>
        {coach.isError && (
          <p className={a.problem} role="alert">
            {getApiErrorMessage(coach.error, 'That didn’t send. Try again.')}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send()
          }}
        >
          <Field label="Message" value={text} maxLength={4000} autoComplete="off" onChange={(e) => setText(e.target.value)} />
          <Button type="submit" size="lg" icon={Send} disabled={!text.trim()} isLoading={coach.isPending}>
            Send
          </Button>
        </form>
      </div>
    </section>
  )
}

export function Quests() {
  const make = useGenerateQuests()
  const [cadence, setCadence] = useState<'daily' | 'weekly'>('weekly')
  const made = make.data
  return (
    <Helper
      title="Set me a challenge"
      text="Three small things to do, each worth points toward your next level."
      busy={make.isPending}
      error={make.error}
      plain={made?.ai_unavailable}
      empty="Your challenges will appear here."
      form={
        <div className={a.form}>
          <div className={a.chips} role="group" aria-label="How long?">
            {(['daily', 'weekly'] as const).map((c) => (
              <button key={c} type="button" aria-pressed={cadence === c} onClick={() => setCadence(c)}>
                {c === 'daily' ? 'For today' : 'For this week'}
              </button>
            ))}
          </div>
          <Button size="lg" isLoading={make.isPending} onClick={() => make.mutate({ count: 3, cadence })}>
            {made ? 'Give me new ones' : 'Give me three'}
          </Button>
        </div>
      }
    >
      {made && (
        <ul className={a.rows} style={{ marginTop: 0 }}>
          {made.quests.map((q) => (
            <li key={q.title} className={a.row}>
              <span>
                {q.title}
                <small>{q.description}</small>
              </span>
              <em>{q.xp_reward} points</em>
            </li>
          ))}
        </ul>
      )}
    </Helper>
  )
}

export function Team() {
  const build = useBuildTeam()
  const next = useRef(2)
  const [objective, setObjective] = useState('')
  const [size, setSize] = useState('4')
  // Skills stay as typed until the form is sent, so commas and spaces can be typed.
  const [people, setPeople] = useState([{ id: 'p1', name: '', skills: '' }])
  const [error, setError] = useState('')
  const set = (id: string, patch: Partial<(typeof people)[number]>) => setPeople(people.map((p) => (p.id === id ? { ...p, ...patch } : p)))
  const made = build.data
  return (
    <Helper
      title="Build a team"
      text="List who’s offering to help and what they’re good at. You’ll get a suggestion for who does what."
      busy={build.isPending}
      error={build.error}
      plain={made?.ai_unavailable}
      empty="The suggested team will appear here."
      form={
        <form
          className={a.form}
          noValidate
          onSubmit={submit(() => {
            const named = people.filter((p) => p.name.trim())
            if (!objective.trim()) return setError('Say what the team needs to do')
            if (!named.length) return setError('Add at least one person’s name')
            setError('')
            build.mutate({
              objective: objective.trim(),
              teamSize: Math.min(20, Math.max(1, Number(size) || 1)),
              candidates: named.map((p) => ({ id: p.id, name: p.name.trim(), skills: p.skills.split(',').map((x) => x.trim()).filter(Boolean) })),
            })
          })}
        >
          <TextField label="What does the team need to do?" rows={3} value={objective} onChange={(e) => setObjective(e.target.value)} />
          {people.map((p, i) => (
            <div key={p.id} className={s.person}>
              <Field label={`Person ${i + 1}`} value={p.name} autoComplete="off" onChange={(e) => set(p.id, { name: e.target.value })} />
              <Field label="Good at" value={p.skills} placeholder="driving, cooking" autoComplete="off" onChange={(e) => set(p.id, { skills: e.target.value })} />
              {people.length > 1 && (
                <button type="button" aria-label={`Remove ${p.name || `person ${i + 1}`}`} onClick={() => setPeople(people.filter((x) => x.id !== p.id))}>
                  <X size={22} />
                </button>
              )}
            </div>
          ))}
          <Button variant="secondary" icon={Plus} disabled={people.length >= 30} onClick={() => setPeople([...people, { id: `p${next.current++}`, name: '', skills: '' }])}>
            Add a person
          </Button>
          <Field label="How many do you need?" type="number" min={1} max={20} value={size} onChange={(e) => setSize(e.target.value)} />
          {error && (
            <p className={a.problem} role="alert">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" isLoading={build.isPending}>
            Suggest a team
          </Button>
        </form>
      }
    >
      {made && (
        <>
          <ul className={a.rows} style={{ marginTop: 0 }}>
            {made.team.map((m) => (
              <li key={m.id} className={a.row}>
                <span>
                  {people.find((p) => p.id === m.id)?.name || 'Someone'}: {m.suggested_role}
                  <small>{m.reason}</small>
                </span>
              </li>
            ))}
          </ul>
          {made.rationale && <p className={s.text}>{made.rationale}</p>}
        </>
      )}
    </Helper>
  )
}

const FIRST: Record<string, string> = { high: 'Do this first', medium: 'Worth doing', low: 'When you have time' }
export function Review({ campaignId }: { campaignId: string }) {
  const check = useOptimizeCampaign()
  const r = check.data
  return (
    <Helper
      title="Review my campaign"
      text="A second pair of eyes on your title, story, photo and goal."
      busy={check.isPending}
      error={check.error}
      plain={r?.ai_unavailable}
      empty="The review will appear here."
      form={
        <div className={a.form}>
          <Button size="lg" isLoading={check.isPending} onClick={() => check.mutate(campaignId)}>
            {r ? 'Review it again' : 'Review it'}
          </Button>
          {r && (
            <div className={a.score}>
              <strong>{Math.round(r.overall_score)}</strong>
              <span>out of 100</span>
            </div>
          )}
        </div>
      }
    >
      {r && (
        <>
          {r.improvements?.map((x) => (
            <div key={x.recommendation} className={s.fix}>
              <small>{FIRST[x.priority] ?? 'Worth doing'}</small>
              <h3>{x.area}</h3>
              <p>{x.recommendation}</p>
            </div>
          ))}
          {r.strengths?.length > 0 && <List title="Already working" items={r.strengths} />}
          <CopyBlock label="Another way to tell it" text={r.suggested_description} />
        </>
      )}
    </Helper>
  )
}

export function Reach({ campaignId }: { campaignId: string }) {
  const { data, isLoading, error } = useViralScore(campaignId)
  return (
    <Helper
      title="Will people share it?"
      text="An estimate of how easily this campaign spreads, and what’s helping or holding it back."
      busy={isLoading}
      error={error}
      plain={data?.ai_unavailable}
      empty="There isn’t enough to go on yet."
      form={
        data && (
          <div className={a.score} style={{ marginTop: 30 }}>
            <strong>{Math.round(data.viral_score)}</strong>
            <span>out of 100</span>
          </div>
        )
      }
    >
      {data && (
        <>
          {data.drivers?.map((d) => (
            <div key={d.factor} className={s.fix}>
              <small>{d.impact === 'positive' ? 'Helping' : d.impact === 'negative' ? 'Holding it back' : 'Neither way'}</small>
              <h3>{d.factor}</h3>
              <p>{d.note}</p>
            </div>
          ))}
          {data.tips?.length > 0 && <List title="To reach more people" items={data.tips} />}
        </>
      )}
    </Helper>
  )
}
