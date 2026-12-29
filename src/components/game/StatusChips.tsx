import { STATUS_DEFS } from '@/game/systems/status'
import { useGameState } from '@/game/state/store'

/** Active status effects on the hunter during a Rift. */
export function StatusChips() {
  const statuses = useGameState((s) => s.run.statuses)
  const status = useGameState((s) => s.run.status)
  if (status !== 'active' || statuses.length === 0) return null
  return (
    <ul className="pointer-events-none absolute bottom-3 left-3 flex max-w-[60%] flex-wrap gap-1.5" aria-label="Active status effects">
      {statuses.map((s) => (
        <li
          key={s.id}
          title={STATUS_DEFS[s.id].description}
          className="flex items-center gap-1.5 rounded-md border bg-void/85 px-2 py-1 font-pixel text-xs backdrop-blur-sm"
          style={{ borderColor: `${s.color}88`, color: s.color }}
        >
          <span className="h-2 w-2 rounded-sm" style={{ background: s.color }} aria-hidden />
          {s.label}
          {s.stacks > 1 && <span className="tabular-nums">x{s.stacks}</span>}
        </li>
      ))}
    </ul>
  )
}
