import { useState } from 'react'
import { Dices, Lock, Play, Skull } from 'lucide-react'
import { Link } from 'react-router-dom'
import { RIFTS } from '@/game/data/rifts'
import { SEASON_MAPS } from '@/game/data/seasons'
import { useUnlock } from '@/game/state/hooks'
import type { RiftDef } from '@/game/types'
import { gameActions, useGameState } from '@/game/state/store'
import { Badge } from '@/components/ui/Primitives'
import { ControlsStrip } from './ControlsGuide'
import { cn } from '@/lib/cn'

function RiftChoice({ rift, selected }: { rift: RiftDef; selected: boolean }) {
  const season = rift.theme !== undefined
  const unlock = useUnlock(season ? rift.id : SEASON_MAPS[0].id)
  const closed = rift.status !== 'open' || (season && !unlock.unlocked)
  const short = season ? unlock.checks.filter((c) => !c.met) : []
  return (
    <button
      type="button"
      disabled={closed}
      aria-pressed={selected}
      onClick={() => gameActions.selectRift(rift.id)}
      className={cn(
        'rounded-md border p-3 text-left transition-colors disabled:cursor-not-allowed',
        selected ? 'border-gold bg-gold/10' : 'border-steel bg-night/60 hover:border-gold/40',
        closed && 'opacity-60',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-sm font-semibold uppercase tracking-[0.08em]">{rift.name}</span>
        {closed ? (
          <Badge tone="muted">
            <Lock size={10} className="mr-1" aria-hidden />
            Locked
          </Badge>
        ) : (
          <Badge tone="good">Open</Badge>
        )}
      </div>
      <p className="mt-1 text-xs leading-relaxed text-mist">{rift.description}</p>
      {closed && short.length > 0 && (
        <p className="mt-1 text-xs text-ember">
          Needs: {short.map((c) => (c.kind === 'level' || c.kind === 'power' ? `${c.label} (${c.deficit} short)` : c.label)).join(', ')}
        </p>
      )}
    </button>
  )
}

interface Props {
  previewSeed: number
  onReroll: () => void
}

export function ExpeditionControls({ previewSeed, onReroll }: Props) {
  const status = useGameState((s) => s.run.status)
  const selected = useGameState((s) => s.selectedRiftId)
  const [confirmAbandon, setConfirmAbandon] = useState(false)

  if (status === 'active') {
    return (
      <div className="panel flex flex-wrap items-center justify-between gap-4 p-4">
        <ControlsStrip />
        <button
          type="button"
          className="btn-danger"
          onClick={() => {
            if (!confirmAbandon) {
              setConfirmAbandon(true)
              window.setTimeout(() => setConfirmAbandon(false), 3000)
              return
            }
            setConfirmAbandon(false)
            gameActions.endRun('dead')
          }}
        >
          <Skull size={16} aria-hidden />
          {confirmAbandon ? 'Confirm: lose loot' : 'Abandon Rift'}
        </button>
      </div>
    )
  }

  if (status === 'ended') {
    return (
      <div className="panel p-4 text-sm text-mist">Run complete. Return to camp from the summary to start another expedition.</div>
    )
  }

  return (
    <div className="panel p-4">
      <div className="grid gap-3 md:grid-cols-2">
        {RIFTS.map((rift) => (
          <RiftChoice key={rift.id} rift={rift} selected={selected === rift.id} />
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn-ghost" onClick={onReroll}>
          <Dices size={16} aria-hidden />
          Reroll layout
        </button>
        <Link to="/world" className="btn-ghost">
          Seasonal World
        </Link>
        <button type="button" className="btn-primary min-w-[220px]" onClick={() => gameActions.startRun(previewSeed)}>
          <Play size={16} aria-hidden />
          Start Expedition
        </button>
      </div>
    </div>
  )
}
