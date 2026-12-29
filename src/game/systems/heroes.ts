import { HUNTER_CLASSES, getHunterClass } from '../data/hunters'
import { STARTER_HERO_CLASS, STARTER_HERO_ID, TEST_DEFAULT_HEROES } from '../data/heroDefaults'
import { STARTER_EQUIPMENT, getItem } from '../data/items'
import { POWER_CONFIG } from '../data/powerConfig'
import { MAX_LEVEL } from './progression'
import { computeStats } from './character'
import { equipItem, unequipSlot } from './inventory'
import {
  SQUAD_SIZE,
  type Equipment,
  type HeroInstance,
  type HeroSource,
  type HunterClassId,
  type ItemDef,
  type ItemSlot,
  type Profile,
  type Rarity,
  type Stats,
} from '../types'

export { SQUAD_SIZE }

export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary']

export function createHero(
  id: string,
  classId: HunterClassId,
  opts: { rarity?: Rarity; level?: number; xp?: number; equipment?: Equipment; acquiredAt?: number; source?: HeroSource } = {},
): HeroInstance {
  return {
    id,
    classId,
    rarity: opts.rarity ?? 'common',
    level: opts.level ?? 1,
    xp: opts.xp ?? 0,
    equipment: { ...(opts.equipment ?? {}) },
    acquiredAt: opts.acquiredAt ?? 0,
    source: opts.source ?? 'dev-grant',
  }
}

export function starterHero(): HeroInstance {
  return createHero(STARTER_HERO_ID, STARTER_HERO_CLASS, { equipment: STARTER_EQUIPMENT, source: 'starter' })
}

/** Next free id for a class: hero-mage-1, hero-mage-2, ... */
export function nextHeroId(heroes: HeroInstance[], classId: HunterClassId): string {
  const taken = new Set(heroes.map((h) => h.id))
  for (let n = 1; ; n++) {
    const id = `hero-${classId}-${n}`
    if (!taken.has(id)) return id
  }
}

/** A brand-new profile: the Warrior, in slot 0, plus any configured test heroes (none by default). */
export function newHeroRoster(): Pick<Profile, 'heroes' | 'squad'> {
  const heroes: HeroInstance[] = [starterHero()]
  for (const t of TEST_DEFAULT_HEROES) heroes.push(createHero(nextHeroId(heroes, t.classId), t.classId, { rarity: t.rarity, source: 'dev-grant' }))
  const squad: (string | null)[] = Array.from({ length: SQUAD_SIZE }, () => null)
  squad[0] = STARTER_HERO_ID
  for (const h of heroes.slice(1)) {
    const free = squad.indexOf(null)
    const taken = squad.some((id) => id && heroes.find((x) => x.id === id)?.classId === h.classId)
    if (free > 0 && !taken) squad[free] = h.id
  }
  return { heroes, squad }
}

export const findHero = (profile: Pick<Profile, 'heroes'>, id: string | null | undefined): HeroInstance | undefined =>
  id ? profile.heroes.find((h) => h.id === id) : undefined

/** The Hero played in a Rift: slot 0 of the squad. */
export function leadHero(profile: Pick<Profile, 'heroes' | 'squad'>): HeroInstance {
  return findHero(profile, profile.squad[0]) ?? profile.heroes[0]
}

/** Heroes in the active squad, in slot order. Empty slots are skipped. */
export function squadHeroes(profile: Pick<Profile, 'heroes' | 'squad'>): HeroInstance[] {
  return profile.squad.flatMap((id) => {
    const h = findHero(profile, id)
    return h ? [h] : []
  })
}

export const squadSlotOf = (profile: Pick<Profile, 'squad'>, heroId: string) => profile.squad.indexOf(heroId)

export const computeHeroStats = (hero: HeroInstance): Stats => computeStats(hero, hero.equipment, hero.rarity)

export const isPlayableClass = (classId: HunterClassId) => getHunterClass(classId).status === 'playable'

// ------------------------------------------------------------------ equipment rules

/** Why this Hero cannot use the item, or null if it can. Applies when equipping, not to gear already worn. */
export function equipBlocker(hero: HeroInstance, def: ItemDef): string | null {
  const cls = getHunterClass(hero.classId)
  if (def.kind !== 'equipment' || !def.slot) return `${def.name} cannot be equipped.`
  if (def.slot === 'offhand' && !cls.offhand) return `${cls.name}s cannot carry shields.`
  if (def.slot === 'weapon' && def.weaponType && !cls.weaponTypes.includes(def.weaponType)) {
    return `${cls.name}s cannot use ${def.weaponType === 'staff' ? 'staves' : `${def.weaponType}s`}.`
  }
  return null
}

export type HeroEdit = { ok: true; profile: Profile } | { ok: false; reason: string }

export function equipOnHero(profile: Profile, heroId: string, itemId: string): HeroEdit {
  const hero = findHero(profile, heroId)
  if (!hero) return { ok: false, reason: 'Unknown Hero.' }
  const def = getItem(itemId)
  const blocked = equipBlocker(hero, def)
  if (blocked) return { ok: false, reason: blocked }
  const res = equipItem(profile.stash, hero.equipment, itemId)
  if (!res) return { ok: false, reason: 'Not enough room in the Secure Inventory, or the item is not available.' }
  return { ok: true, profile: withHero(profile, { ...hero, equipment: res.equipment }, res.stash) }
}

export function unequipFromHero(profile: Profile, heroId: string, slot: ItemSlot): HeroEdit {
  const hero = findHero(profile, heroId)
  if (!hero) return { ok: false, reason: 'Unknown Hero.' }
  const res = unequipSlot(profile.stash, hero.equipment, slot)
  if (!res) return { ok: false, reason: 'Nothing to unequip, or the Secure Inventory is full.' }
  return { ok: true, profile: withHero(profile, { ...hero, equipment: res.equipment }, res.stash) }
}

function withHero(profile: Profile, hero: HeroInstance, stash = profile.stash): Profile {
  return { ...profile, stash, heroes: profile.heroes.map((h) => (h.id === hero.id ? hero : h)) }
}

// ------------------------------------------------------------------ squad rules

/** Reason a Hero cannot take `slot`, or null. Used by the UI to explain greyed-out choices. */
export function squadBlocker(profile: Profile, slot: number, heroId: string): string | null {
  const hero = findHero(profile, heroId)
  if (!hero) return 'Unknown Hero.'
  if (!Number.isInteger(slot) || slot < 0 || slot >= SQUAD_SIZE) return 'No such squad slot.'
  const cls = getHunterClass(hero.classId)
  if (slot === 0 && !isPlayableClass(hero.classId)) return `${cls.name} cannot lead yet: it is not playable. It can still support.`
  if (POWER_CONFIG.uniqueClassPerSquad) {
    const clash = profile.squad.some((id, i) => i !== slot && id !== heroId && id && findHero(profile, id)?.classId === hero.classId)
    if (clash) return `Your squad already has a ${cls.name}. One of each class.`
  }
  return null
}

/**
 * Puts a Hero in a slot. A Hero already in another slot swaps places with whoever is there,
 * so one Hero can never fill two slots.
 */
export function assignSquadSlot(profile: Profile, slot: number, heroId: string): HeroEdit {
  const blocker = squadBlocker(profile, slot, heroId)
  if (blocker) return { ok: false, reason: blocker }
  const squad = [...profile.squad]
  const from = squad.indexOf(heroId)
  const displaced = squad[slot]
  if (from === 0 && slot !== 0 && !displaced) return { ok: false, reason: 'The lead slot cannot be empty. Move another Hero into it first.' }
  if (from >= 0 && from !== slot) {
    // Swapping: the displaced Hero moves to where this one was. Check that is allowed too.
    if (displaced) {
      const test: Profile = { ...profile, squad: squad.map((id, i) => (i === from ? null : id)) }
      const why = squadBlocker(test, from, displaced)
      if (why) return { ok: false, reason: why }
    }
    squad[from] = displaced ?? null
  }
  squad[slot] = heroId
  return { ok: true, profile: { ...profile, squad } }
}

export function clearSquadSlot(profile: Profile, slot: number): HeroEdit {
  if (slot === 0) return { ok: false, reason: 'The lead slot cannot be empty.' }
  if (slot < 0 || slot >= SQUAD_SIZE) return { ok: false, reason: 'No such squad slot.' }
  if (!profile.squad[slot]) return { ok: false, reason: 'That slot is already empty.' }
  const squad = [...profile.squad]
  squad[slot] = null
  return { ok: true, profile: { ...profile, squad } }
}

/** Local testing grant. Costs nothing and talks to nothing. */
export function grantHero(profile: Profile, classId: HunterClassId, rarity: Rarity, now: number): { profile: Profile; hero: HeroInstance } {
  const hero = createHero(nextHeroId(profile.heroes, classId), classId, { rarity, acquiredAt: now, source: 'dev-grant' })
  return { profile: { ...profile, heroes: [...profile.heroes, hero] }, hero }
}

export const HERO_CLASS_LIST = HUNTER_CLASSES

// ------------------------------------------------------------------ validation

/** Problems that make a profile invalid. An empty list means it is valid. */
export function validateProfile(p: Profile): string[] {
  const errors: string[] = []
  const ids = new Set<string>()
  for (const h of p.heroes) {
    if (ids.has(h.id)) errors.push(`duplicate Hero id ${h.id}`)
    ids.add(h.id)
    if (!Number.isInteger(h.level) || h.level < 1 || h.level > MAX_LEVEL) errors.push(`${h.id}: level ${h.level} out of range`)
    for (const itemId of Object.values(h.equipment)) {
      try {
        getItem(itemId)
      } catch {
        errors.push(`${h.id}: unknown item ${itemId}`)
      }
    }
  }
  if (p.heroes.length === 0) errors.push('no Heroes')
  if (p.squad.length !== SQUAD_SIZE) errors.push(`squad must have ${SQUAD_SIZE} slots`)
  const seen = new Set<string>()
  const classes = new Set<HunterClassId>()
  p.squad.forEach((id, i) => {
    if (id === null) return
    const hero = findHero(p, id)
    if (!hero) return void errors.push(`squad slot ${i}: unknown Hero ${id}`)
    if (seen.has(id)) errors.push(`${id} is in the squad twice`)
    seen.add(id)
    if (POWER_CONFIG.uniqueClassPerSquad && classes.has(hero.classId)) errors.push(`two ${hero.classId} Heroes in the squad`)
    classes.add(hero.classId)
  })
  const lead = findHero(p, p.squad[0])
  if (!lead) errors.push('the lead slot is empty')
  else if (!isPlayableClass(lead.classId)) errors.push(`the lead (${lead.classId}) is not playable`)
  return errors
}

/** Display name: the class, plus a number for later copies ("Mage", "Mage 2"). */
export function heroName(hero: HeroInstance): string {
  const cls = getHunterClass(hero.classId).name
  const m = /-(\d+)$/.exec(hero.id)
  return m && Number(m[1]) > 1 ? `${cls} ${m[1]}` : cls
}
