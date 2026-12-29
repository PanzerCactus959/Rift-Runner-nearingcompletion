import { HUNTER_CLASSES } from '../data/hunters'
import { STARTER_HERO_ID } from '../data/heroDefaults'
import { STARTER_STASH, getItem } from '../data/items'
import type { ExpeditionRecord } from './expedition'
import { createHero, isPlayableClass, newHeroRoster, nextHeroId, starterHero, validateProfile } from './heroes'
import { MAX_LEVEL } from './progression'
import {
  SQUAD_SIZE,
  type Equipment,
  type ExpeditionResult,
  type HeroInstance,
  type HunterClassId,
  type ItemSlot,
  type ItemStack,
  type PendingItem,
  type Profile,
  type Rarity,
} from '../types'

/**
 * Save format handling. Pure functions so every rule is testable.
 *
 *  - v1 (Phases 1 to 4): one `hunter` and one `equipment` on the profile.
 *  - v2 (Stage 3): a Hero Collection (`heroes`), a four-slot `squad`, per-Hero equipment.
 *
 * The v1 text in storage is never modified. Migration reads it and produces a v2 profile.
 */
export const SAVE_KEY_V1 = 'rift-runners:profile:v1'
export const SAVE_KEY_V2 = 'rift-runners:profile:v2'

const SLOTS: ItemSlot[] = ['weapon', 'offhand', 'helm', 'armor', 'boots', 'trinket']
const RARITY_IDS: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary']
const CLASS_IDS = HUNTER_CLASSES.map((c) => c.id)

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)

function itemExists(id: unknown): id is string {
  if (typeof id !== 'string') return false
  try {
    getItem(id)
    return true
  } catch {
    return false
  }
}

const validStack = (s: unknown): s is ItemStack =>
  isObj(s) && itemExists(s.itemId) && Number.isInteger(s.qty) && (s.qty as number) > 0

export const defaultStats = () => ({ runs: 0, extractions: 0, deaths: 0, kills: 0, bossKills: 0 })

export function defaultProfile(): Profile {
  return {
    version: 2,
    ...newHeroRoster(),
    stash: STARTER_STASH.map((s) => ({ ...s })),
    stats: defaultStats(),
    pending: [],
    processedExpeditions: [],
    rewardClaims: [],
    mapProgress: {},
  }
}

const clampInt = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.floor(v))) : fallback

/** Keeps only valid items that sit in the right slot. Anything else is reported so it can go back to the stash. */
function sanitizeEquipment(raw: unknown): { equipment: Equipment; rejected: string[] } {
  const equipment: Equipment = {}
  const rejected: string[] = []
  if (!isObj(raw)) return { equipment, rejected }
  for (const [slot, id] of Object.entries(raw)) {
    if (!itemExists(id)) continue
    const def = getItem(id)
    if (SLOTS.includes(slot as ItemSlot) && def.slot === slot && !equipment[slot]) equipment[slot] = id
    else rejected.push(id)
  }
  return { equipment, rejected }
}

function sanitizeHero(raw: unknown, fallbackId: string): { hero: HeroInstance; rejected: string[] } | null {
  if (!isObj(raw) || !CLASS_IDS.includes(raw.classId as HunterClassId)) return null
  const level = clampInt(raw.level, 1, MAX_LEVEL, 1)
  const { equipment, rejected } = sanitizeEquipment(raw.equipment)
  const hero = createHero(typeof raw.id === 'string' && raw.id ? raw.id : fallbackId, raw.classId as HunterClassId, {
    rarity: RARITY_IDS.includes(raw.rarity as Rarity) ? (raw.rarity as Rarity) : 'common',
    level,
    xp: level >= MAX_LEVEL ? 0 : clampInt(raw.xp, 0, 1e9, 0),
    equipment,
    acquiredAt: clampInt(raw.acquiredAt, 0, Number.MAX_SAFE_INTEGER, 0),
    source: raw.source === 'dev-grant' ? 'dev-grant' : 'starter',
  })
  return { hero, rejected }
}

interface Shared {
  stash: ItemStack[]
  stats: Profile['stats']
  lastExpedition?: ExpeditionResult
  pending: PendingItem[]
  processedExpeditions: string[]
  rewardClaims: string[]
  mapProgress: Profile['mapProgress']
  devFlags?: Profile['devFlags']
}

/** Fields that are the same in v1 and v2. */
function sanitizeShared(raw: Obj): Shared {
  const stats = isObj(raw.stats) ? raw.stats : {}
  const base = defaultStats()
  return {
    stash: Array.isArray(raw.stash) ? raw.stash.filter(validStack).map((s) => ({ itemId: s.itemId, qty: s.qty })) : STARTER_STASH.map((s) => ({ ...s })),
    stats: {
      runs: clampInt(stats.runs, 0, 1e9, base.runs),
      extractions: clampInt(stats.extractions, 0, 1e9, base.extractions),
      deaths: clampInt(stats.deaths, 0, 1e9, base.deaths),
      kills: clampInt(stats.kills, 0, 1e9, base.kills),
      bossKills: clampInt(stats.bossKills, 0, 1e9, base.bossKills),
    },
    lastExpedition: isObj(raw.lastExpedition) && typeof raw.lastExpedition.id === 'string' ? (raw.lastExpedition as unknown as ExpeditionResult) : undefined,
    pending: Array.isArray(raw.pending) ? raw.pending.filter((p): p is PendingItem => validStack(p) && typeof (p as PendingItem).id === 'string') : [],
    processedExpeditions: Array.isArray(raw.processedExpeditions) ? raw.processedExpeditions.filter((id): id is string => typeof id === 'string') : [],
    rewardClaims: Array.isArray(raw.rewardClaims) ? raw.rewardClaims.filter((id): id is string => typeof id === 'string') : [],
    mapProgress: sanitizeMapProgress(raw.mapProgress),
    ...(isObj(raw.devFlags) && raw.devFlags.unlockAllMaps === true ? { devFlags: { unlockAllMaps: true } } : {}),
  }
}

function sanitizeMapProgress(raw: unknown): Profile['mapProgress'] {
  const out: Profile['mapProgress'] = {}
  if (!isObj(raw)) return out
  for (const [id, v] of Object.entries(raw)) {
    if (!isObj(v)) continue
    out[id] = { completions: clampInt(v.completions, 0, 1e9, 0), bossDefeated: v.bossDefeated === true }
  }
  return out
}

function returnToStash(stash: ItemStack[], itemIds: string[]): ItemStack[] {
  const next = stash.map((s) => ({ ...s }))
  for (const id of itemIds) {
    const hit = next.find((s) => s.itemId === id)
    if (hit && getItem(id).stackable) hit.qty += 1
    else next.push({ itemId: id, qty: 1 })
  }
  return next
}

/**
 * v1 -> v2. The old single Hunter becomes the starter Warrior in squad slot 0, with the same level,
 * XP and equipment. Everything else is carried over unchanged. Deterministic, so running it twice
 * gives the same result.
 */
export function migrateV1ToV2(raw: unknown): Profile {
  const v1: Obj = isObj(raw) ? raw : {}
  const shared = sanitizeShared(v1)
  const old = isObj(v1.hunter) ? v1.hunter : {}
  const { equipment, rejected } = sanitizeEquipment(v1.equipment)
  const level = clampInt(old.level, 1, MAX_LEVEL, 1)
  const hero = createHero(STARTER_HERO_ID, 'warrior', {
    level,
    xp: level >= MAX_LEVEL ? 0 : clampInt(old.xp, 0, 1e9, 0),
    equipment,
    source: 'starter',
  })
  const squad: (string | null)[] = Array.from({ length: SQUAD_SIZE }, () => null)
  squad[0] = hero.id
  return {
    version: 2,
    heroes: [hero],
    squad,
    ...shared,
    stash: rejected.length > 0 ? returnToStash(shared.stash, rejected) : shared.stash,
  }
}

/** Repairs a v2 profile instead of discarding it. Always returns a valid profile. */
export function sanitizeV2(raw: unknown): Profile {
  const src: Obj = isObj(raw) ? raw : {}
  const shared = sanitizeShared(src)
  const heroes: HeroInstance[] = []
  let stash = shared.stash
  const rawHeroes = Array.isArray(src.heroes) ? src.heroes : []
  rawHeroes.forEach((h, i) => {
    const res = sanitizeHero(h, `hero-recovered-${i + 1}`)
    if (!res) return
    let hero = res.hero
    if (heroes.some((x) => x.id === hero.id)) hero = { ...hero, id: nextHeroId(heroes, hero.classId) }
    heroes.push(hero)
    if (res.rejected.length > 0) stash = returnToStash(stash, res.rejected)
  })
  if (!heroes.some((h) => isPlayableClass(h.classId))) heroes.unshift(heroes.some((h) => h.id === STARTER_HERO_ID) ? { ...starterHero(), id: nextHeroId(heroes, 'warrior') } : starterHero())

  // Squad: known Heroes only, each once, one per class, a playable lead in slot 0.
  const ids = Array.isArray(src.squad) ? src.squad.slice(0, SQUAD_SIZE) : []
  const squad: (string | null)[] = Array.from({ length: SQUAD_SIZE }, () => null)
  const classes = new Set<HunterClassId>()
  const used = new Set<string>()
  ids.forEach((id, i) => {
    const hero = typeof id === 'string' ? heroes.find((h) => h.id === id) : undefined
    if (!hero || used.has(hero.id) || classes.has(hero.classId)) return
    used.add(hero.id)
    classes.add(hero.classId)
    squad[i] = hero.id
  })
  const lead = heroes.find((h) => h.id === squad[0])
  if (!lead || !isPlayableClass(lead.classId)) {
    const pick = heroes.find((h) => used.has(h.id) && isPlayableClass(h.classId)) ?? heroes.find((h) => isPlayableClass(h.classId))
    if (pick) {
      const at = squad.indexOf(pick.id)
      if (at > 0) squad[at] = null
      const displaced = squad[0]
      squad[0] = pick.id
      // The previous slot-0 Hero moves to a free slot if its class does not clash with the new lead.
      if (displaced && displaced !== pick.id) {
        const d = heroes.find((h) => h.id === displaced)
        const free = squad.indexOf(null, 1)
        if (d && free > 0 && d.classId !== pick.classId) squad[free] = d.id
      }
    }
  }
  return { version: 2, heroes, squad, ...shared, stash }
}

export interface ParsedSave {
  profile: Profile
  activeExpedition?: ExpeditionRecord
  /** True if the text was a v1 save that was converted. */
  migrated: boolean
}

/** A live expedition saved with the profile, cleaned. Missing fields are filled in. */
function parseActive(raw: unknown): ExpeditionRecord | undefined {
  if (!isObj(raw) || typeof raw.id !== 'string') return undefined
  return {
    id: raw.id,
    riftId: typeof raw.riftId === 'string' ? raw.riftId : 'forgotten-forest',
    seed: clampInt(raw.seed, 0, 4294967295, 0),
    carried: Array.isArray(raw.carried) ? raw.carried.filter(validStack).map((s) => ({ itemId: s.itemId, qty: s.qty })) : [],
    loot: Array.isArray(raw.loot) ? raw.loot.filter(validStack).map((s) => ({ itemId: s.itemId, qty: s.qty })) : [],
    kills: clampInt(raw.kills, 0, 1e9, 0),
    xp: clampInt(raw.xp, 0, 1e9, 0),
    bossDefeated: raw.bossDefeated === true,
    startedAt: clampInt(raw.startedAt, 0, Number.MAX_SAFE_INTEGER, 0),
    heroIds: Array.isArray(raw.heroIds) ? raw.heroIds.filter((id): id is string => typeof id === 'string') : undefined,
  }
}

/** Turns saved text (already JSON-parsed) in either format into a valid v2 profile. */
export function parseSave(raw: unknown): ParsedSave {
  const isV2 = isObj(raw) && raw.version === 2
  const profile = isV2 ? sanitizeV2(raw) : migrateV1ToV2(raw)
  const errors = validateProfile(profile)
  if (errors.length > 0) throw new Error(`Invalid profile after load: ${errors.join('; ')}`)
  return { profile, activeExpedition: isObj(raw) ? parseActive(raw.activeExpedition) : undefined, migrated: !isV2 }
}
