'use client'

import { useState } from 'react'
import { PenLine, MessageCircleQuestion, Sprout, Target, UsersRound } from 'lucide-react'
import a from '@/components/account/account.module.css'
import { Advice, Coach, Quests, Team, Writer } from './helpers'
import s from './assist.module.css'

const TOOLS = [
  { key: 'write', name: 'Write', Icon: PenLine, Tool: Writer },
  { key: 'ask', name: 'Ask', Icon: MessageCircleQuestion, Tool: Advice },
  { key: 'coach', name: 'Talk', Icon: Sprout, Tool: Coach },
  { key: 'quests', name: 'Challenge', Icon: Target, Tool: Quests },
  { key: 'team', name: 'Team', Icon: UsersRound, Tool: Team },
]

export default function Assistant() {
  const [on, setOn] = useState('write')
  return (
    <div className={a.page} data-quiet="">
      <div className={a.wrap}>
        <h1>Assistant</h1>
        <p className={a.lead}>Help with the parts of running a campaign that are hard to start. Read everything before you use it: AI gets things wrong.</p>
        <div className={s.tools} role="group" aria-label="Choose a helper">
          {TOOLS.map(({ key, name, Icon }) => (
            <button key={key} type="button" aria-pressed={on === key} onClick={() => setOn(key)}>
              <Icon size={26} aria-hidden /> {name}
            </button>
          ))}
        </div>
        {/* Every helper stays mounted, so switching doesn't lose a draft. */}
        {TOOLS.map(({ key, Tool }) => (
          <div key={key} hidden={on !== key}>
            <Tool />
          </div>
        ))}
      </div>
    </div>
  )
}
