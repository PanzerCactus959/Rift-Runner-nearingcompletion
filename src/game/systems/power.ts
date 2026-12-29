import { getItem } from '../data/items'
import { POWER_CONFIG } from '../data/powerConfig'
import { computeStats, statBreakdown, type StatBreakdown } from './character'
import { computeHeroStats, findHero, leadHero } from './heroes'
import { SQUAD_SIZE, type Equipment, type HeroInstance, type HunterClassId, type ItemSlot, type Profile, type Rarity, type Stats } from '../types'

/**
 * The one place that turns Hero stats into power. The Squad screen, the Play screen, map unlock
 * checks and the tests all call these functions; nothing else computes power. Numbers come
 * from `data/powerConfig.ts`.
 *
 *   offense = attack * (1 + crit * (critMultiplier - 1))
 *   ehp     = maxHp * refHit / max(refHit / 4, refHit - defense)
 *   power   = round( sqrt(offense * ehp) * scale )         scale: the baseline Hero scores 100
 *   Squad   = power of the lead with the Support Aura added (see expeditionStats)
 */

export const offenseOf = (s: Stats) => s.attack * (1 + s.critChance * (POWER_CONFIG.critMultiplier - 1))

export const effectiveHpOf = (s: Stats) => {
  const ref = POWER_CONFIG.refHit
  return (s.maxHp * ref) / Math.max(ref * 0.25, ref - s.defense)
}

export const rawPowerOf = (s: Stats) => Math.sqrt(offenseOf(s) * effectiveHpOf(s))

const baselineStats = (): Stats => {
  const b = POWER_CONFIG.baseline
  return computeStats({ classId: b.classId, level: b.level, xp: 0 }, b.equipment, b.rarity)
}

/** Multiplier that makes the baseline Hero worth exactly `baselinePower`. */
export const POWER_SCALE = POWER_CONFIG.baselinePower / rawPowerOf(baselineStats())

export const powerOfStats = (s: Stats): number => Math.round(rawPowerOf(s) * POWER_SCALE)

export const heroPower = (hero: HeroInstance): number => powerOfStats(computeHeroStats(hero))

export interface ItemPower {
  slot: ItemSlot
  itemId: string
  /** Power with the item minus power without it. */
  marginal: number
}

export interface HeroPowerBreakdown {
  heroId: string
  classId: HunterClassId
  rarity: Rarity
  level: number
  parts: StatBreakdown
  offense: number
  ehp: number
  raw: number
  power: number
  items: ItemPower[]
}

const withoutSlot = (equipment: Equipment, slot: ItemSlot): Equipment => {
  const next = { ...equipment }
  delete next[slot]
  return next
}

export function heroPowerBreakdown(hero: HeroInstance): HeroPowerBreakdown {
  const parts = statBreakdown(hero, hero.equipment, hero.rarity)
  const power = powerOfStats(parts.final)
  const items: ItemPower[] = (Object.entries(hero.equipment) as [ItemSlot, string][]).map(([slot, itemId]) => {
    getItem(itemId)
    const without = powerOfStats(computeStats(hero, withoutSlot(hero.equipment, slot), hero.rarity))
    return { slot, itemId, marginal: power - without }
  })
  return {
    heroId: hero.id,
    classId: hero.classId,
    rarity: hero.rarity,
    level: hero.level,
    parts,
    offense: offenseOf(parts.final),
    ehp: effectiveHpOf(parts.final),
    raw: rawPowerOf(parts.final),
    power,
    items,
  }
}

export interface SquadSlotPower {
  slot: number
  role: 'lead' | 'support'
  heroId: string | null
  /** The Hero's own power, as if it fought alone. */
  heroPower: number
  /** What a support gives the lead in a Rift (its share of attack, health and defense). Zero for the lead. */
  aura: { attack: number; maxHp: number; defense: number }
  /** Lead: its own power. Support: power the squad loses if this support leaves. */
  contribution: number
}

export interface SquadPowerBreakdown {
  slots: SquadSlotPower[]
  /** The lead's power on its own. */
  leadPower: number
  /** Power added by all supports together. */
  supportBonus: number
  /** Squad Power: the power of the lead with the whole Support Aura applied. */
  total: number
  baseline: number
  /** total / baseline */
  ratio: number
}

const auraOfHero = (hero: HeroInstance) => {
  const s = computeHeroStats(hero)
  const w = POWER_CONFIG.supportWeight
  return { attack: Math.round(s.attack * w), maxHp: Math.round(s.maxHp * w), defense: Math.round(s.defense * w) }
}

const profileWithoutSupport = (profile: Profile, slot: number): Profile => ({
  ...profile,
  squad: profile.squad.map((id, i) => (i === slot ? null : id)),
})

/**
 * Squad Power is the power of the Hero you play, with the squad's support applied: exactly the stats
 * the lead fights with in a Rift. It therefore predicts combat by construction. Only the four squad
 * slots count; Heroes left in the collection add nothing.
 */
export function squadPowerBreakdown(profile: Profile): SquadPowerBreakdown {
  const lead = leadHero(profile)
  const leadPower = heroPower(lead)
  const total = powerOfStats(expeditionStats(profile))
  const slots: SquadSlotPower[] = []
  for (let slot = 0; slot < SQUAD_SIZE; slot++) {
    const hero = slot === 0 ? lead : findHero(profile, profile.squad[slot])
    const support = slot > 0 && hero
    slots.push({
      slot,
      role: slot === 0 ? 'lead' : 'support',
      heroId: hero?.id ?? null,
      heroPower: hero ? heroPower(hero) : 0,
      aura: support ? auraOfHero(hero) : { attack: 0, maxHp: 0, defense: 0 },
      contribution: slot === 0 ? leadPower : support ? total - powerOfStats(expeditionStats(profileWithoutSupport(profile, slot))) : 0,
    })
  }
  return { slots, leadPower, supportBonus: total - leadPower, total, baseline: POWER_CONFIG.baselinePower, ratio: total / POWER_CONFIG.baselinePower }
}

/** Total Squad Power. Only Heroes in squad slots count; owning more Heroes changes nothing. */
export const squadPower = (profile: Profile): number => squadPowerBreakdown(profile).total

/** What the supports add to the lead during an expedition (the Support Aura). */
export function supportAura(profile: Profile): { attack: number; maxHp: number; defense: number } {
  let attack = 0
  let maxHp = 0
  let defense = 0
  for (let slot = 1; slot < SQUAD_SIZE; slot++) {
    const hero = findHero(profile, profile.squad[slot])
    if (!hero) continue
    const s = computeHeroStats(hero)
    attack += s.attack
    maxHp += s.maxHp
    defense += s.defense
  }
  const w = POWER_CONFIG.supportWeight
  return { attack: Math.round(attack * w), maxHp: Math.round(maxHp * w), defense: Math.round(defense * w) }
}

/** The stats the lead fights with in a Rift: its own plus the Support Aura. */
export function expeditionStats(profile: Profile): Stats {
  const stats = computeHeroStats(leadHero(profile))
  const aura = supportAura(profile)
  return { ...stats, attack: stats.attack + aura.attack, maxHp: stats.maxHp + aura.maxHp, defense: stats.defense + aura.defense }
}
