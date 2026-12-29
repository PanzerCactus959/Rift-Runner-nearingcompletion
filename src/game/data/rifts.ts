import type { RiftDef } from '../types'
import { SEASON_PROGRESSION } from './seasonConfig'
import { SEASON_MAPS } from './seasons'

const levelFor = (id: string) => SEASON_PROGRESSION.rules.find((r) => r.mapId === id)?.recommendedLevel ?? 1

/** Seasonal farming maps. They share the Rift machinery but have their own terrain, art and monsters. */
const SEASON_RIFTS: RiftDef[] = SEASON_MAPS.map((m) => ({
  id: m.id,
  name: m.name,
  biome: `${m.season} farming map`,
  description: m.description,
  recommendedLevel: levelFor(m.id),
  width: m.width,
  height: m.height,
  monsterCount: m.monsterCount,
  spawnTable: m.spawnTable,
  instabilitySeconds: m.instabilitySeconds,
  status: 'open' as const,
  theme: m.theme,
}))

export const RIFTS: RiftDef[] = [
  {
    id: 'forgotten-forest',
    name: 'Forgotten Forest',
    biome: 'Moonlit ruined forest',
    description: 'An overgrown forest of old ruins around the Hollow Heart. Wolves, goblins and revenants roam it, and the Ancient Treant guards its centre.',
    recommendedLevel: 1,
    width: 72,
    height: 52,
    monsterCount: 28,
    bossId: 'ancient-treant',
    spawnTable: [
      { monsterId: 'dire-wolf', weight: 6 },
      { monsterId: 'rift-goblin', weight: 5 },
      { monsterId: 'hollow-revenant', weight: 1 },
    ],
    instabilitySeconds: 600,
    status: 'open',
  },
  {
    id: 'gloamwood-depths',
    name: 'Gloamwood Depths',
    biome: 'Blighted old growth',
    description: 'Deeper, denser, hungrier. Revenant patrols guard the richest loot.',
    recommendedLevel: 5,
    width: 64,
    height: 48,
    monsterCount: 30,
    spawnTable: [
      { monsterId: 'dire-wolf', weight: 4 },
      { monsterId: 'rift-goblin', weight: 4 },
      { monsterId: 'hollow-revenant', weight: 3 },
    ],
    instabilitySeconds: 420,
    status: 'locked',
  },
  ...SEASON_RIFTS,
]

export const DEFAULT_RIFT_ID = RIFTS[0].id

export function getRift(id: string): RiftDef {
  const found = RIFTS.find((r) => r.id === id)
  if (!found) throw new Error(`Unknown rift: ${id}`)
  return found
}
