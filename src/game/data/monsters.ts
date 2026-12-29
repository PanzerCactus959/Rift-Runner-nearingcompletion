import type { MonsterDef } from '../types'
import { ANCIENT_TREANT_CONFIG as BOSS } from './bossConfig'
import { SEASON_MONSTERS } from './seasonMonsters'

export const MONSTERS: MonsterDef[] = [
  {
    id: 'dire-wolf',
    name: 'Dire Wolf',
    description: 'Fast pack hunter. Weak alone, deadly in threes.',
    maxHp: 34,
    attack: 8,
    defense: 1,
    speed: 118,
    xp: 12,
    size: 12,
    aggroRange: 190,
    attackCooldownMs: 900,
    spriteKey: 'mob-wolf',
    loot: [
      { itemId: 'wolf-fang', chance: 0.7, min: 1, max: 2 },
      { itemId: 'healing-draught', chance: 0.08, min: 1, max: 1 },
      { itemId: 'bone-charm', chance: 0.03, min: 1, max: 1 },
    ],
  },
  {
    id: 'rift-goblin',
    name: 'Rift Goblin',
    description: 'Scavenger twisted by the Rift. Carries more than it should.',
    maxHp: 46,
    attack: 11,
    defense: 2,
    speed: 92,
    xp: 18,
    size: 12,
    aggroRange: 160,
    attackCooldownMs: 1100,
    spriteKey: 'mob-goblin',
    loot: [
      { itemId: 'goblin-scrap', chance: 0.8, min: 1, max: 3 },
      { itemId: 'rift-moss', chance: 0.25, min: 1, max: 2 },
      { itemId: 'iron-cap', chance: 0.07, min: 1, max: 1 },
      { itemId: 'padded-jerkin', chance: 0.05, min: 1, max: 1 },
      { itemId: 'worn-boots', chance: 0.05, min: 1, max: 1 },
      { itemId: 'rift-shard', chance: 0.06, min: 1, max: 1 },
    ],
  },
  {
    id: 'hollow-revenant',
    name: 'Hollow Revenant',
    description: 'A fallen knight bound to the Rift. Slow, armoured and merciless.',
    maxHp: 130,
    attack: 20,
    defense: 6,
    speed: 74,
    xp: 70,
    size: 16,
    aggroRange: 210,
    attackCooldownMs: 1400,
    spriteKey: 'mob-revenant',
    loot: [
      { itemId: 'rift-shard', chance: 0.7, min: 1, max: 2 },
      { itemId: 'hollow-sigil', chance: 0.35, min: 1, max: 1 },
      { itemId: 'greater-draught', chance: 0.3, min: 1, max: 1 },
      { itemId: 'wardens-helm', chance: 0.18, min: 1, max: 1 },
      { itemId: 'riftforged-blade', chance: 0.1, min: 1, max: 1 },
      { itemId: 'thornweave-mail', chance: 0.09, min: 1, max: 1 },
      { itemId: 'mistwalker-boots', chance: 0.12, min: 1, max: 1 },
      { itemId: 'hollow-greataxe', chance: 0.04, min: 1, max: 1 },
      { itemId: 'emberheart-ring', chance: 0.012, min: 1, max: 1 },
    ],
  },
  {
    id: BOSS.id,
    name: BOSS.name,
    description: 'The oldest tree in the Forgotten Forest, woken by the Rift. It guards the Hollow Heart.',
    maxHp: BOSS.maxHp,
    attack: BOSS.attack,
    defense: BOSS.defense,
    speed: BOSS.speed,
    xp: BOSS.xp,
    size: BOSS.size,
    aggroRange: BOSS.aggroRange,
    attackCooldownMs: BOSS.decisionGapMs[1],
    spriteKey: 'boss-treant',
    // Boss rewards come from the guaranteed boss table (systems/boss.ts), not a random loot roll.
    loot: [],
    boss: { title: BOSS.title, phase2At: BOSS.phase2Threshold },
  },
]

// Lookup covers the Forest roster and the seasonal roster. `MONSTERS` itself stays the Forest list.
const BY_ID = new Map([...MONSTERS, ...SEASON_MONSTERS].map((m) => [m.id, m]))

export function getMonster(id: string): MonsterDef {
  const found = BY_ID.get(id)
  if (!found) throw new Error(`Unknown monster: ${id}`)
  return found
}
