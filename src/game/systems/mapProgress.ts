/**
 * Seasonal map progression: recommendations, unlock checks and completion records.
 * Squad Power always comes from `systems/power.ts`. Nothing here re-computes power.
 */
import { SEASON_PROGRESSION, type SeasonProgressionRule } from '../data/seasonConfig'
import { SEASON_BY_ID, SEASON_MAPS, type SeasonMapDef } from '../data/seasons'
import type { MapProgress, Profile } from '../types'
import { leadHero } from './heroes'
import { squadPower } from './power'
import { recommendedPower } from './seasonBalance'

const powerCache = new Map<string, number>()

/** Recommended Squad Power, derived from the map's monsters (see seasonBalance.ts). */
export function mapRecommendedPower(mapId: string): number {
  const cached = powerCache.get(mapId)
  if (cached !== undefined) return cached
  const def = SEASON_BY_ID.get(mapId)
  if (!def) throw new Error(`Unknown seasonal map: ${mapId}`)
  const value = recommendedPower(def.spawnTable)
  powerCache.set(mapId, value)
  return value
}

/** Squad Power needed to enter: a share of the recommended power, so a prepared squad can start. */
export function mapUnlockPower(mapId: string): number {
  return Math.floor(mapRecommendedPower(mapId) * SEASON_PROGRESSION.powerGateShare)
}

export function ruleFor(mapId: string): SeasonProgressionRule {
  const rule = SEASON_PROGRESSION.rules.find((r) => r.mapId === mapId)
  if (!rule) throw new Error(`No progression rule for ${mapId}`)
  return rule
}

export type UnlockCheckKind = 'level' | 'power' | 'completed' | 'boss'

export interface UnlockCheck {
  kind: UnlockCheckKind
  label: string
  met: boolean
  current: number
  required: number
  /** How far short, for numeric checks. */
  deficit: number
}

export interface UnlockStatus {
  mapId: string
  unlocked: boolean
  /** True when a local testing switch opened the map. The checks still show the real state. */
  openedByDevSwitch: boolean
  checks: UnlockCheck[]
  recommendedPower: number
  recommendedLevel: number
  unlockPower: number
  squadPower: number
  leadLevel: number
}

export function isMapCompleted(profile: Pick<Profile, 'mapProgress'>, mapId: string): boolean {
  return (profile.mapProgress[mapId]?.completions ?? 0) > 0
}

export function evaluateUnlock(mapId: string, profile: Profile): UnlockStatus {
  const rule = ruleFor(mapId)
  const power = squadPower(profile)
  const level = leadHero(profile).level
  const needPower = mapUnlockPower(mapId)
  const checks: UnlockCheck[] = []

  checks.push({
    kind: 'level',
    label: `Lead Hero level ${rule.minLeadLevel}`,
    met: level >= rule.minLeadLevel,
    current: level,
    required: rule.minLeadLevel,
    deficit: Math.max(0, rule.minLeadLevel - level),
  })
  checks.push({
    kind: 'power',
    label: `Squad Power ${needPower}`,
    met: power >= needPower,
    current: power,
    required: needPower,
    deficit: Math.max(0, needPower - power),
  })
  for (const prev of rule.requiresCompleted) {
    const done = isMapCompleted(profile, prev)
    checks.push({ kind: 'completed', label: `Complete ${SEASON_BY_ID.get(prev)?.name ?? prev}`, met: done, current: done ? 1 : 0, required: 1, deficit: done ? 0 : 1 })
  }
  for (const prev of rule.requiresBossDefeated) {
    const done = profile.mapProgress[prev]?.bossDefeated === true
    checks.push({ kind: 'boss', label: `Defeat the boss of ${SEASON_BY_ID.get(prev)?.name ?? prev}`, met: done, current: done ? 1 : 0, required: 1, deficit: done ? 0 : 1 })
  }

  const met = checks.every((c) => c.met)
  const dev = profile.devFlags?.unlockAllMaps === true
  return {
    mapId,
    unlocked: met || dev,
    openedByDevSwitch: dev && !met,
    checks,
    recommendedPower: mapRecommendedPower(mapId),
    recommendedLevel: rule.recommendedLevel,
    unlockPower: needPower,
    squadPower: power,
    leadLevel: level,
  }
}

/** Updates the per-map record for a finished expedition. Pure. */
export function recordMapResult(progress: Profile['mapProgress'], riftId: string, extracted: boolean, bossDefeated: boolean): Profile['mapProgress'] {
  if (!extracted && !bossDefeated) return progress
  const prev: MapProgress = progress[riftId] ?? { completions: 0, bossDefeated: false }
  return {
    ...progress,
    [riftId]: { completions: prev.completions + (extracted ? 1 : 0), bossDefeated: prev.bossDefeated || bossDefeated },
  }
}

export const SEASON_MAP_LIST: readonly SeasonMapDef[] = SEASON_MAPS
