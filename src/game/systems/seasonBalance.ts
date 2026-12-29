/**
 * Derives each seasonal map's recommended Squad Power from the monsters that actually spawn there.
 *
 * Model: take the baseline Hero (power 100) and scale its attack, health and defense together by a factor
 * `s`, the way levels and gear do. For a map, the recommended power is the power of the smallest `s` at
 * which the average kill costs no more health than it costs the baseline Hero in Forgotten Forest. Forest
 * is the anchor: it is the only map with real play-testing behind it, so by construction it scores
 * exactly the anchor power. Power comes from `systems/power.ts`, so it moves with the real game stats.
 */
import { POWER_CONFIG } from '../data/powerConfig'
import { getMonster } from '../data/monsters'
import type { MonsterDef, StatusId, Stats } from '../types'
import { computeStats } from './character'
import { powerOfStats } from './power'

export const BALANCE_CONFIG = {
  /** Recommended power of Forgotten Forest: the starting squad. */
  anchorPower: 100,
  /** Share of monster damage the player is assumed to dodge. */
  avoidance: 0.5,
  /** Player swings per second sustained (stamina limited). */
  swingsPerSecond: 1.8,
  /** Ranged attackers are easier to dodge and keep away from you. */
  rangedExposure: 0.75,
  /** Extra damage-equivalent weight of a status per unit of apply chance. */
  statusWeight: { poison: 0.2, burn: 0.3, slow: 0.1, chill: 0.2, freeze: 0.3, curse: 0.2, 'armor-break': 0.25 } satisfies Record<StatusId, number>,
  /** Healers make a fight last longer. */
  healerKillPenalty: 0.15,
  /** Recommended power is rounded to this step. */
  roundTo: 5,
} as const

export function baselineStats(): Stats {
  const b = POWER_CONFIG.baseline
  return computeStats({ classId: b.classId, level: b.level, xp: 0 }, b.equipment, b.rarity)
}

/** The baseline Hero with attack, health and defense scaled together by `s`. */
export function scaledStats(s: number): Stats {
  const base = baselineStats()
  return { ...base, maxHp: base.maxHp * s, attack: base.attack * s, defense: base.defense * s }
}

/** Damage a player with these stats takes while killing one of these monsters. */
export function damagePerKill(def: MonsterDef, player: Stats): number {
  const crit = 1 + player.critChance * (POWER_CONFIG.critMultiplier - 1)
  const perSwing = Math.max(1, player.attack * crit - def.defense)
  const ttk = def.maxHp / perSwing / BALANCE_CONFIG.swingsPerSecond
  const b = def.behavior
  const windup = (b?.ranged ? b.ranged.windupMs : (b?.windupMs ?? 230)) / 1000
  const rate = ((b?.doubleStrike ? 2 : 1) / (def.attackCooldownMs / 1000 + windup)) * (b?.ranged ? BALANCE_CONFIG.rangedExposure : 1)
  const hit = Math.max(1, def.attack - player.defense)
  let status = 1
  for (const st of def.onHit ?? []) status += st.chance * BALANCE_CONFIG.statusWeight[st.effect]
  const healer = b?.healAura ? 1 + BALANCE_CONFIG.healerKillPenalty : 1
  return hit * rate * ttk * healer * status * (1 - BALANCE_CONFIG.avoidance)
}

type Table = { monsterId: string; weight: number }[]

/** Average share of the player's health one kill costs, weighted by the spawn table. */
export function damageFraction(table: Table, player: Stats): number {
  const total = table.reduce((n, e) => n + e.weight, 0)
  const mean = table.reduce((n, e) => n + (damagePerKill(getMonster(e.monsterId), player) * e.weight) / total, 0)
  return mean / player.maxHp
}

export const FOREST_TABLE: Table = [
  { monsterId: 'dire-wolf', weight: 6 },
  { monsterId: 'rift-goblin', weight: 5 },
  { monsterId: 'hollow-revenant', weight: 1 },
]

/** The health budget per kill: what Forgotten Forest costs the baseline Hero. */
export function killBudget(): number {
  return damageFraction(FOREST_TABLE, scaledStats(1))
}

/** Smallest scale at which a map's average kill fits the Forest budget. */
export function requiredScale(table: Table): number {
  const budget = killBudget()
  let lo = 0.05
  let hi = 200
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (damageFraction(table, scaledStats(mid)) > budget) lo = mid
    else hi = mid
  }
  return hi
}

export function recommendedPower(table: Table): number {
  const raw = (powerOfStats(scaledStats(requiredScale(table))) * BALANCE_CONFIG.anchorPower) / POWER_CONFIG.baselinePower
  return Math.max(BALANCE_CONFIG.roundTo, Math.round(raw / BALANCE_CONFIG.roundTo) * BALANCE_CONFIG.roundTo)
}
