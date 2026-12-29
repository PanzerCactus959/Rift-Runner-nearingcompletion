import { useGameState } from '@/game/state/store'
import { useStats } from '@/game/state/hooks'
import { Panel } from '@/components/ui/Primitives'
import { StatBar } from '@/components/ui/StatBar'

/** Health and stamina. Shows live values in a run and full values at camp. */
export function VitalsPanel() {
  const run = useGameState((s) => s.run)
  const stats = useStats()
  const live = run.status !== 'idle'
  return (
    <Panel title="Vitals">
      <div className="space-y-3">
        <StatBar label="Health" tone="hp" value={live ? run.hp : stats.maxHp} max={live ? run.maxHp : stats.maxHp} />
        <StatBar
          label="Stamina"
          tone="stamina"
          value={live ? run.stamina : stats.maxStamina}
          max={live ? run.maxStamina : stats.maxStamina}
        />
      </div>
    </Panel>
  )
}
