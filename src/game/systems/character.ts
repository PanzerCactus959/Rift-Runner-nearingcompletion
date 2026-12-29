import { getHunterClass } from '../data/hunters'
import { getItem } from '../data/items'
import { POWER_CONFIG } from '../data/powerConfig'
import type { Equipment, Hunter, HunterClassId, Rarity, Stats } from '../types'

export function createHunter(classId: HunterClassId): Hunter {
  return { classId, level: 1, xp: 0 }
}

const SCALED: (keyof Stats)[] = ['maxHp', 'maxStamina', 'attack', 'defense']

/** Class base stats plus level growth, then the Hero's rarity multiplier, before equipment. */
export function baseStatsFor(hunter: Hunter, rarity: Rarity = 'common'): Stats {
  const cls = getHunterClass(hunter.classId)
  const lv = hunter.level - 1
  const m = POWER_CONFIG.rarityMultiplier[rarity]
  const grown: Stats = {
    ...cls.baseStats,
    maxHp: cls.baseStats.maxHp + cls.growth.maxHp * lv,
    maxStamina: cls.baseStats.maxStamina + cls.growth.maxStamina * lv,
    attack: cls.baseStats.attack + cls.growth.attack * lv,
    defense: cls.baseStats.defense + cls.growth.defense * lv,
  }
  if (m === 1) return grown
  for (const k of SCALED) grown[k] = Math.round(grown[k] * m)
  return grown
}

/** Final stats: base + level growth + rarity + every equipped item. */
export function computeStats(hunter: Hunter, equipment: Equipment, rarity: Rarity = 'common'): Stats {
  const total = baseStatsFor(hunter, rarity)
  for (const itemId of Object.values(equipment)) {
    if (!itemId) continue
    const bonus = getItem(itemId).stats
    if (!bonus) continue
    total.maxHp += bonus.maxHp ?? 0
    total.maxStamina += bonus.maxStamina ?? 0
    total.attack += bonus.attack ?? 0
    total.defense += bonus.defense ?? 0
    total.speed += bonus.speed ?? 0
    total.critChance += bonus.critChance ?? 0
  }
  total.critChance = Math.min(0.75, Math.max(0, total.critChance))
  return total
}

export interface StatBreakdown {
  /** Class base stats at level 1. */
  base: Stats
  /** Added by levels. */
  growth: Stats
  /** Added by the rarity multiplier. */
  rarity: Stats
  /** Added by equipment. */
  equipment: Stats
  final: Stats
}

const ZERO: Stats = { maxHp: 0, maxStamina: 0, attack: 0, defense: 0, speed: 0, critChance: 0 }

/** Where each stat comes from, for the power breakdown screen. The parts always add up to `final`. */
export function statBreakdown(hunter: Hunter, equipment: Equipment, rarity: Rarity): StatBreakdown {
  const cls = getHunterClass(hunter.classId)
  const lv = hunter.level - 1
  const base = { ...cls.baseStats }
  const growth: Stats = {
    ...ZERO,
    maxHp: cls.growth.maxHp * lv,
    maxStamina: cls.growth.maxStamina * lv,
    attack: cls.growth.attack * lv,
    defense: cls.growth.defense * lv,
  }
  const withRarity = baseStatsFor(hunter, rarity)
  const rarityDelta: Stats = { ...ZERO }
  for (const k of SCALED) rarityDelta[k] = withRarity[k] - (base[k] + growth[k])
  const final = computeStats(hunter, equipment, rarity)
  const equipmentDelta: Stats = { ...ZERO }
  for (const k of Object.keys(ZERO) as (keyof Stats)[]) equipmentDelta[k] = Math.round((final[k] - withRarity[k]) * 1000) / 1000
  return { base, growth, rarity: rarityDelta, equipment: equipmentDelta, final }
}
