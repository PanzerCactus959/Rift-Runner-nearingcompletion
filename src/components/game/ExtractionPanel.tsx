import { DoorOpen, Link2Off } from 'lucide-react'
import { arcServices } from '@/chain'
import { getState, useGameState } from '@/game/state/store'
import { EXTRACTION_HOLD_MS, EXTRACTION_RADIUS } from '@/game/systems/extraction'
import { generateRiftMap } from '@/game/systems/map'
import { getRift } from '@/game/data/rifts'
import { useMemo } from 'react'
import { Badge, Panel } from '@/components/ui/Primitives'
import { StatBar } from '@/components/ui/StatBar'

/**
 * Extraction interface. Local extraction works in Phase 1. Onchain settlement
 * is a placeholder row that reads the (not configured) settlement service.
 */
export function ExtractionPanel() {
  const run = useGameState((s) => s.run)
  const settlement = arcServices.settlement.status()

  const portal = useMemo(() => {
    if (run.status === 'idle') return null
    return generateRiftMap(getRift(run.riftId), getState().run.seed).extraction
  }, [run.status, run.riftId])

  const distance =
    portal && run.playerPos ? Math.max(0, Math.hypot(portal.x - run.playerPos.x, portal.y - run.playerPos.y) - EXTRACTION_RADIUS) : null
  const channeling = run.extraction.phase === 'channeling'

  return (
    <Panel title="Extraction" action={<Badge tone={channeling ? 'gold' : 'muted'}>{channeling ? 'Channeling' : 'Standby'}</Badge>}>
      <div className="flex items-start gap-3">
        <DoorOpen size={20} className="mt-0.5 shrink-0 text-gold-soft" aria-hidden />
        <p className="text-xs leading-relaxed text-mist">
          Reach the glowing portal and hold <span className="text-bone">E</span> inside it for {EXTRACTION_HOLD_MS / 1000} seconds.
          Extracting moves your Field Inventory to the Secure Inventory. Dying loses it. Equipped gear is never lost.
        </p>
      </div>

      <StatBar
        className="mt-4"
        label="Channel"
        tone="instability"
        value={run.extraction.progress * 100}
        max={100}
      />
      <p className="mt-2 font-pixel text-xs tabular-nums text-mist">
        {run.status === 'active'
          ? distance === null
            ? 'Locating portal…'
            : distance <= 0
              ? 'You are inside the portal.'
              : `Portal ${Math.round(distance / 32)} tiles away`
          : 'Portal location is revealed on the map.'}
      </p>

      <div className="mt-4 flex items-start gap-2 rounded-md border border-dashed border-steel/70 p-3">
        <Link2Off size={16} className="mt-0.5 shrink-0 text-mist" aria-hidden />
        <div>
          <p className="label">Onchain settlement</p>
          <p className="mt-1 text-xs text-mist">{settlement.detail} Not connected in Phase 1.</p>
        </div>
      </div>
    </Panel>
  )
}
