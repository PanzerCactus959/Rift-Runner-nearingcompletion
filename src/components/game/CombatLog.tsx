import { useEffect, useRef } from 'react'
import { useGameState, type LogTone } from '@/game/state/store'
import { Panel } from '@/components/ui/Primitives'
import { cn } from '@/lib/cn'

const TONE: Record<LogTone, string> = {
  info: 'text-mist',
  loot: 'text-gold-soft',
  combat: 'text-bone',
  warn: 'text-blood',
  good: 'text-moss',
}

export function CombatLog() {
  const log = useGameState((s) => s.run.log)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [log])

  return (
    <Panel title="Field log">
      <ul ref={listRef} className="h-36 space-y-1 overflow-y-auto pr-1 text-xs leading-relaxed" aria-live="polite">
        {log.length === 0 && <li className="text-mist/70">Nothing to report. Enter a Rift to begin.</li>}
        {log.map((entry) => (
          <li key={entry.id} className={cn(TONE[entry.tone])}>
            {entry.text}
          </li>
        ))}
      </ul>
    </Panel>
  )
}
