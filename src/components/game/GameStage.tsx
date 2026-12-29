import { useGameState } from '@/game/state/store'
import { BossBar } from './BossBar'
import { PhaserCanvas } from './PhaserCanvas'
import { RunSummary } from './RunSummary'
import { StatusChips } from './StatusChips'

interface Props {
  riftId: string
  seed: number
  riftName: string
  onReturnToCamp: () => void
}

/** The game viewport. Always a live Phaser world, with scouting and result overlays on top. */
export function GameStage({ riftId, seed, riftName, onReturnToCamp }: Props) {
  const status = useGameState((s) => s.run.status)
  return (
    <div className="relative h-[min(72vh,680px)] min-h-[440px] w-full overflow-hidden rounded-lg border border-gold/20 bg-void shadow-panel">
      <PhaserCanvas riftId={riftId} seed={seed} />
      <BossBar />
      <StatusChips />
      {status === 'idle' && (
        <div className="pointer-events-none absolute left-3 top-3 max-w-[320px] rounded-md border border-gold/20 bg-void/80 p-3 backdrop-blur-sm">
          <p className="label text-gold">Scouting · {riftName}</p>
          <p className="mt-1 text-xs leading-relaxed text-mist">
            Walk {riftName} with <span className="text-bone">WASD</span>. The portal is in the east. Monsters are dormant and loot is
            untouchable until you press Start Expedition.
          </p>
        </div>
      )}
      {status === 'ended' && <RunSummary onReturn={onReturnToCamp} />}
    </div>
  )
}
