import { getRift } from '@/game/data/rifts'
import { useGameState } from '@/game/state/store'
import { Badge, Panel, type BadgeTone } from '@/components/ui/Primitives'
import { StatBar } from '@/components/ui/StatBar'

function stateOf(status: string, instability: number): { label: string; tone: BadgeTone } {
  if (status === 'idle') return { label: 'Dormant', tone: 'muted' }
  if (status === 'ended') return { label: 'Closed', tone: 'neutral' }
  if (instability >= 1) return { label: 'Unstable', tone: 'warn' }
  if (instability >= 0.5) return { label: 'Restless', tone: 'gold' }
  return { label: 'Open', tone: 'good' }
}

export function RiftStatus() {
  const run = useGameState((s) => s.run)
  const selected = useGameState((s) => s.selectedRiftId)
  const rift = getRift(run.status === 'idle' ? selected : run.riftId)
  const state = stateOf(run.status, run.instability)

  return (
    <Panel title="Rift status" action={<Badge tone={state.tone}>{state.label}</Badge>}>
      <h3 className="font-display text-lg font-semibold text-bone">{rift.name}</h3>
      <p className="text-xs text-mist">
        {rift.biome} · Recommended level {rift.recommendedLevel}
      </p>
      <StatBar className="mt-4" label="Instability" tone="instability" value={run.instability * 100} max={100} />
      <p className="mt-2 text-xs leading-relaxed text-mist">
        {run.status === 'active'
          ? 'Instability rises with time. Monsters spawn faster and hit harder as it climbs.'
          : 'Instability starts at zero when you enter and never resets mid-run.'}
      </p>
      <div className="mt-3 flex items-center justify-between rounded-md bg-night/70 px-3 py-2">
        <span className="label">Boss</span>
        <span className="font-pixel text-xs uppercase tracking-[0.08em] text-bone">
          {run.bossDefeated ? 'Ancient Treant slain' : run.boss?.engaged ? 'Ancient Treant fighting' : run.status === 'active' ? 'Ancient Treant: unfound' : 'Ancient Treant guards the heart'}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-md bg-night/70 py-2">
          <dd className="font-pixel text-lg tabular-nums text-bone">{run.kills}</dd>
          <dt className="label text-[10px]">Kills</dt>
        </div>
        <div className="rounded-md bg-night/70 py-2">
          <dd className="font-pixel text-lg tabular-nums text-bone">{run.xpEarned}</dd>
          <dt className="label text-[10px]">XP earned</dt>
        </div>
      </dl>
    </Panel>
  )
}
