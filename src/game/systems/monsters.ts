import type { MonsterDef } from '../types'

export type MonsterIntent = 'idle' | 'chase' | 'attack'

/** Pure AI decision so the behaviour can be tested without Phaser. */
export function decideIntent(distanceToPlayer: number, def: MonsterDef, alerted: boolean): MonsterIntent {
  const reach = def.size + 18
  if (distanceToPlayer <= reach) return 'attack'
  if (alerted || distanceToPlayer <= def.aggroRange) return 'chase'
  return 'idle'
}

/** Monsters grow tougher as the Rift destabilises (instability 0..1). */
export function scaleMonster(def: MonsterDef, instability: number): MonsterDef {
  const k = 1 + instability * 0.5
  return {
    ...def,
    maxHp: Math.round(def.maxHp * k),
    attack: Math.round(def.attack * (1 + instability * 0.35)),
    speed: Math.round(def.speed * (1 + instability * 0.12)),
  }
}
