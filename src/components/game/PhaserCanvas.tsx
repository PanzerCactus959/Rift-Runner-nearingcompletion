import { useEffect, useRef, useState } from 'react'
import type * as Phaser from 'phaser'
import { getRift } from '@/game/data/rifts'
import type { RiftSceneData } from '@/game/phaser/RiftScene'
import { getState, selectStats } from '@/game/state/store'
import { generateRiftMap } from '@/game/systems/map'

interface WorldKey {
  riftId: string
  seed: number
}

function sceneData({ riftId, seed }: WorldKey): RiftSceneData {
  const rift = getRift(riftId)
  return { rift, map: generateRiftMap(rift, seed), stats: selectStats(getState()), seed }
}

/**
 * The live game canvas. One Phaser game lives for as long as the Play page is open.
 * The scene shows the real Forgotten Forest while scouting and switches to live
 * rules when an expedition starts. A new layout (reroll or after a run) restarts
 * the scene with the new seed. Phaser loads lazily so the website pages stay light.
 */
export function PhaserCanvas({ riftId, seed }: WorldKey) {
  const hostRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)
  const worldRef = useRef<WorldKey>({ riftId, seed })
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const abort = new AbortController()
    import('@/game/phaser/createGame')
      .then(({ createGame }) => {
        if (abort.signal.aborted || !hostRef.current) return
        gameRef.current = createGame(hostRef.current, sceneData(worldRef.current))
        setLoading(false)
      })
      .catch((e: unknown) => {
        if (!abort.signal.aborted) setError(e instanceof Error ? e.message : 'The game engine failed to load.')
      })
    return () => {
      abort.abort()
      gameRef.current?.destroy(true)
      gameRef.current = null
    }
  }, [])

  useEffect(() => {
    worldRef.current = { riftId, seed }
    const game = gameRef.current
    if (!game) return
    game.scene.stop('RiftScene')
    game.scene.start('RiftScene', sceneData({ riftId, seed }))
  }, [riftId, seed])

  return (
    <div className="absolute inset-0 bg-void">
      <div ref={hostRef} className="absolute inset-0" />
      {loading && !error && (
        <p className="absolute inset-0 grid place-items-center font-pixel text-sm text-mist">Waking the forest…</p>
      )}
      {error && (
        <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-blood">
          {error}
        </p>
      )}
    </div>
  )
}
