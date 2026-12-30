'use client'

import { useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'
import { profileKeys } from '@/api/hooks/useProfile'
import { PageLoader } from '@/components/StatePage'
import { Button } from '@/components/ui/Button'
import { apiClient } from '@/lib/api'
import { Field, SelectField } from './Field'
import s from './account.module.css'

type Social = { platform: string; url: string }
type Other = { label: string; url: string }
interface Links {
  social: Social[]
  other: Other[]
  main: string
}

const PLATFORMS: [id: string, label: string, example: string][] = [
  ['instagram', 'Instagram', 'instagram.com/yourname'],
  ['facebook', 'Facebook', 'facebook.com/yourpage'],
  ['tiktok', 'TikTok', 'tiktok.com/@yourname'],
  ['youtube', 'YouTube', 'youtube.com/@yourchannel'],
  ['x', 'X', 'x.com/yourname'],
  ['linkedin', 'LinkedIn', 'linkedin.com/in/yourname'],
  ['threads', 'Threads', 'threads.net/@yourname'],
  ['twitch', 'Twitch', 'twitch.tv/yourname'],
]
const nameOf = (id: string) => PLATFORMS.find(([x]) => x === id)?.[1] ?? (id === 'twitter' ? 'Twitter' : id)
const MAX = { social: 10, other: 5, url: 200 }

/** People paste addresses without https:// all the time, so add it for them. */
const tidy = (url: string) => {
  const text = url.trim().replace(/^http:\/\//i, 'https://')
  return text && !/^[a-z][a-z\d+.-]*:/i.test(text) ? `https://${text}` : text
}
const problemWith = (url: string) => {
  const full = tidy(url)
  if (!full) return 'Enter the address'
  if (full.length > MAX.url) return `Use ${MAX.url} characters or fewer`
  try {
    const { protocol, hostname } = new URL(full)
    if (protocol === 'https:' && hostname.includes('.')) return undefined
  } catch {
    /* fall through */
  }
  return 'That doesn’t look like a web address'
}

export default function SocialLinks() {
  const key = [...profileKeys.all, 'links']
  const links = useQuery({
    queryKey: key,
    queryFn: async (): Promise<Links> => {
      const { data } = await apiClient.get('/users/me/profile')
      const p = data?.data ?? data ?? {}
      const from = (name: string) => p[name] ?? p.identity?.[name]
      return { social: from('social_links') ?? [], other: from('other_links') ?? [], main: from('primary_social_platform') ?? '' }
    },
  })
  if (links.isPending) return <PageLoader label="Loading your links" />
  // Never offer an empty form after a failed load: saving it would erase what's stored.
  if (links.isError)
    return (
      <div className={s.stack}>
        <p className={s.problem} role="alert">
          We couldn’t load your links, so they can’t be changed right now.
        </p>
        <div>
          <Button isLoading={links.isFetching} onClick={() => links.refetch()}>
            Try again
          </Button>
        </div>
      </div>
    )
  return <Editor key={links.dataUpdatedAt} saved={links.data} queryKey={key} />
}

function Editor({ saved, queryKey }: { saved: Links; queryKey: string[] }) {
  const client = useQueryClient()
  const [social, setSocial] = useState(saved.social)
  const [other, setOther] = useState(saved.other)
  const [main, setMain] = useState(saved.main)
  const [checked, setChecked] = useState(false)

  const changed = {
    social: JSON.stringify(social) !== JSON.stringify(saved.social),
    other: JSON.stringify(other) !== JSON.stringify(saved.other),
    main: main !== saved.main,
  }
  const dirty = changed.social || changed.other || changed.main

  const save = useMutation({
    mutationFn: () =>
      // Only what changed, so an untouched list can't be overwritten.
      apiClient.patch('/users/me/profile', {
        ...(changed.social && { social_links: social.map((x) => ({ platform: x.platform, url: tidy(x.url) })) }),
        ...(changed.other && { other_links: other.map((x) => ({ label: x.label.trim(), url: tidy(x.url) })) }),
        ...(changed.main && { primary_social_platform: main || null }),
      }),
    onSuccess: () => {
      toast.success('Your links are saved')
      client.invalidateQueries({ queryKey })
    },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setChecked(true)
    if (social.some((x) => problemWith(x.url)) || other.some((x) => !x.label.trim() || problemWith(x.url))) return
    save.mutate()
  }

  const options: [string, string][] = PLATFORMS.map(([id, label]) => [id, label])
  const mains = [...new Set([...social.map((x) => x.platform), main].filter((x) => x && x !== 'other'))]

  return (
    <form className={s.stack} noValidate onSubmit={submit} style={{ gap: 40 }}>
      <fieldset className={s.group}>
        <legend className="sr-only">Social accounts</legend>
        {social.map((row, i) => (
          <div key={i} className={s.linkrow}>
            <SelectField
              label="Account"
              value={row.platform}
              options={options.some(([id]) => id === row.platform) ? options : [[row.platform, nameOf(row.platform)], ...options]}
              onChange={(platform) => setSocial(social.map((x, n) => (n === i ? { ...x, platform } : x)))}
            />
            <Field
              label="Address"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              placeholder={PLATFORMS.find(([id]) => id === row.platform)?.[2]}
              value={row.url}
              error={checked ? problemWith(row.url) : undefined}
              onChange={(e) => setSocial(social.map((x, n) => (n === i ? { ...x, url: e.target.value } : x)))}
            />
            <button type="button" className={s.remove} aria-label={`Remove ${nameOf(row.platform)}`} onClick={() => setSocial(social.filter((_, n) => n !== i))}>
              <Trash2 size={21} />
            </button>
          </div>
        ))}
        {social.length < MAX.social && (
          <div>
            <Button type="button" variant="secondary" icon={Plus} onClick={() => setSocial([...social, { platform: PLATFORMS.find(([id]) => !social.some((x) => x.platform === id))?.[0] ?? 'instagram', url: '' }])}>
              Add a social account
            </Button>
          </div>
        )}
      </fieldset>

      <fieldset className={s.group}>
        <legend className="sr-only">Other links</legend>
        {other.map((row, i) => (
          <div key={i} className={s.linkrow}>
            <Field
              label="Name"
              maxLength={40}
              placeholder="My website"
              value={row.label}
              error={checked && !row.label.trim() ? 'Name this link' : undefined}
              onChange={(e) => setOther(other.map((x, n) => (n === i ? { ...x, label: e.target.value } : x)))}
            />
            <Field
              label="Address"
              type="url"
              inputMode="url"
              autoCapitalize="none"
              value={row.url}
              error={checked ? problemWith(row.url) : undefined}
              onChange={(e) => setOther(other.map((x, n) => (n === i ? { ...x, url: e.target.value } : x)))}
            />
            <button type="button" className={s.remove} aria-label={`Remove ${row.label || 'this link'}`} onClick={() => setOther(other.filter((_, n) => n !== i))}>
              <Trash2 size={21} />
            </button>
          </div>
        ))}
        {other.length < MAX.other && (
          <div>
            <Button type="button" variant="secondary" icon={Plus} onClick={() => setOther([...other, { label: '', url: '' }])}>
              Add another link
            </Button>
          </div>
        )}
      </fieldset>

      {(mains.length > 0 || other.length > 0) && (
        <SelectField
          label="Main link"
          hint="Used when your campaigns are shared for rewards."
          value={main}
          onChange={setMain}
          options={[['', 'None'], ...mains.map((id): [string, string] => [id, nameOf(id)]), ['other', 'One of my other links']]}
        />
      )}
      <div>
        <Button type="submit" size="lg" isLoading={save.isPending} disabled={!dirty}>
          {dirty ? 'Save links' : 'Links saved'}
        </Button>
      </div>
    </form>
  )
}
