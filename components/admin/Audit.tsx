'use client'

import { useState, type FormEvent } from 'react'
import { useAuditLog } from '@/api/hooks/useAdmin'
import { Field, SelectField } from '@/components/account/Field'
import { Button } from '@/components/ui/Button'
import { timeOf, words } from './data'
import { Load, None, Pager, State, Table, Top } from './parts'
import s from './admin.module.css'

// The names the server files things under.
const THINGS: [string, string][] = [['', 'Anything'], ['User', 'Members'], ['Campaign', 'Campaigns'], ['Transaction', 'Payments'], ['Comment', 'Comments'], ['UserReport', 'Reports'], ['IdentityVerification', 'ID checks'], ['Settings', 'Settings'], ['Content', 'Messages to everyone']]

export default function Audit() {
  const [typed, setTyped] = useState('')
  const [action, setAction] = useState('')
  const [entityType, setThing] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const found = useAuditLog({ action, entityType, status, page, limit: 50 })
  const look = (e: FormEvent) => {
    e.preventDefault()
    setAction(typed.trim())
    setPage(1)
  }
  return (
    <>
      <Top title="Audit log">Everything staff have done. Nobody can change this list.</Top>
      <form className={s.filters} onSubmit={look}>
        <Field label="Find an action" type="search" placeholder="blocked, refund, role" autoCapitalize="none" value={typed} onChange={(e) => (setTyped(e.target.value), e.target.value || (setAction(''), setPage(1)))} />
        <SelectField label="About" value={entityType} onChange={(v) => (setThing(v), setPage(1))} options={THINGS} />
        <SelectField label="Result" value={status} onChange={(v) => (setStatus(v), setPage(1))} options={[['', 'Any'], ['success', 'Done'], ['failed', 'Failed'], ['rolled_back', 'Undone']]} />
        <Button type="submit" size="lg">
          Find
        </Button>
      </form>
      <Load from={found} what="the audit log">
        {({ logs, pagination }) =>
          logs.length ? (
            <>
              <Table
                label="Audit log"
                rows={logs}
                id={(x) => x._id}
                cols={[
                  {
                    head: 'What',
                    cell: (x) => (
                      <>
                        {x.description || words(x.action_type)}
                        <span style={{ display: 'block', fontSize: 16, fontWeight: 400, color: 'var(--soft)' }}>{x.action_type}</span>
                      </>
                    ),
                  },
                  { head: 'Who', cell: (x) => x.admin_id?.display_name ?? 'Automatic' },
                  { head: 'When', cell: (x) => timeOf(x.created_at) },
                  { head: 'From', cell: (x) => x.ip_address || 'Unknown' },
                  { head: 'Result', cell: (x) => <State of={x.status} /> },
                ]}
              />
              <Pager of={pagination} onPage={setPage} />
            </>
          ) : (
            <None>Nothing matches.</None>
          )
        }
      </Load>
    </>
  )
}
