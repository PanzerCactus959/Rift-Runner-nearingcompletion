import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getRift } from '@/game/data/rifts'
import { generateRiftMap } from '@/game/systems/map'
import { randomSeed } from '@/game/systems/rng'
import { gameActions, useGameState } from '@/game/state/store'
import { BackpackPanel } from '@/components/game/BackpackPanel'
import { CombatLog } from '@/components/game/CombatLog'
import { ControlsGuide } from '@/components/game/ControlsGuide'
import { NoticeBanner } from '@/components/game/NoticeBanner'
import { PendingRewards } from '@/components/game/PendingRewards'
import { EquipmentPanel } from '@/components/game/EquipmentPanel'
import { ExpeditionControls } from '@/components/game/ExpeditionControls'
import { ExtractionPanel } from '@/components/game/ExtractionPanel'
import { GameStage } from '@/components/game/GameStage'
import { HunterPanel } from '@/components/game/HunterPanel'
import { MiniMap } from '@/components/game/MiniMap'
import { RiftStatus } from '@/components/game/RiftStatus'
import { VitalsPanel } from '@/components/game/VitalsPanel'
import { Panel } from '@/components/ui/Primitives'
import { WalletNote } from '@/components/game/WalletNote'

export default function PlayPage() {
  const status = useGameState((s) => s.run.status)
  const runRiftId = useGameState((s) => s.run.riftId)
  const runSeed = useGameState((s) => s.run.seed)
  const playerPos = useGameState((s) => s.run.playerPos)
  const selectedRiftId = useGameState((s) => s.selectedRiftId)
  const [previewSeed, setPreviewSeed] = useState(randomSeed)

  const idle = status === 'idle'
  const rift = getRift(idle ? selectedRiftId : runRiftId)
  const seed = idle ? previewSeed : runSeed
  const map = useMemo(() => generateRiftMap(rift, seed), [rift, seed])

  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 py-6 md:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="label text-gold">Play</p>
          <h1 className="font-display text-3xl font-bold tracking-[-0.02em]">Rift expedition</h1>
        </div>
        <WalletNote />
      </div>

      <NoticeBanner />
      {status !== 'active' && (
        <div className="mb-4 empty:hidden">
          <PendingRewards compact />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_310px]">
        <aside className="order-2 space-y-4 lg:order-1">
          <HunterPanel />
          <VitalsPanel />
          <EquipmentPanel />
          <ControlsGuide />
          <Panel>
            <p className="text-xs leading-relaxed text-mist">
              Manage gear and the Secure Inventory in the{' '}
              <Link to="/inventory" className="text-gold-soft underline underline-offset-2">
                Inventory
              </Link>
              . Gear is locked while a Rift is active.
            </p>
          </Panel>
        </aside>

        <section className="order-1 min-w-0 space-y-4 lg:order-2">
          <GameStage
            riftId={rift.id}
            seed={seed}
            riftName={rift.name}
            onReturnToCamp={() => {
              gameActions.closeRun()
              setPreviewSeed(randomSeed())
            }}
          />
          <ExpeditionControls previewSeed={previewSeed} onReroll={() => setPreviewSeed(randomSeed())} />
        </section>

        <aside className="order-3 space-y-4 lg:col-span-2 xl:col-span-1">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            <RiftStatus />
            <Panel title="Map">
              <MiniMap
                map={map}
                playerPos={idle ? null : playerPos}
                width={320}
                className="pixelated w-full rounded-md border border-steel"
              />
              <p className="mt-2 text-xs text-mist">
                {idle ? 'Layout for the next expedition.' : 'Gold marker is you. Cyan ring is the portal.'}
              </p>
            </Panel>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            <BackpackPanel />
            <ExtractionPanel />
          </div>
          <CombatLog />
        </aside>
      </div>
    </div>
  )
}
