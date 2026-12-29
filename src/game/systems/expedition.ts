import { recordMapResult } from './mapProgress'
import { getItem } from '../data/items'
import type { ExpeditionResult, ItemStack, PendingItem, Profile } from '../types'
import type { RunOutcome, RunSettlement } from './extraction'
import {
  STASH_SLOTS,
  addItem,
  countItem,
  planTransfer,
  removeItem,
  totalValue,
} from './inventory'
import { applyXp } from './progression'
import { POWER_CONFIG } from '../data/powerConfig'
import { squadHeroes } from './heroes'

/**
 * Item ownership rules for an expedition. Everything here is pure, so each rule is
 * testable and the same code settles an expedition whether it ends in the Rift or
 * is found unfinished after a page refresh.
 *
 *  - Secure Inventory (profile.stash)  Safe. Only extraction adds to it.
 *  - Equipment                         Safe. Never touched by an expedition.
 *  - Carried supplies                  Healing draughts lent from the Secure Inventory.
 *                                      Unused ones always come back, win or lose.
 *  - Loot                              Found during this expedition. Kept only by extracting.
 *  - Pending                           Extracted items that did not fit. Held safely until claimed.
 */

export const MAX_CARRIED_HEALING = 3
export const CARRIED_ITEM_ID = 'healing-draught'

export type ExpeditionOutcome = RunOutcome | 'abandoned'

/** Everything needed to settle an expedition, and the shape saved while one is running. */
export interface ExpeditionRecord {
  id: string
  riftId: string
  seed: number
  carried: ItemStack[]
  loot: ItemStack[]
  kills: number
  xp: number
  bossDefeated: boolean
  startedAt: number
  /** Squad when the expedition began, lead first. They share its XP. Older saves lack it. */
  heroIds?: string[]
}

/** XP a Hero received from an expedition. */
export interface HeroXpGain {
  heroId: string
  gained: number
  levelsGained: number
}

export interface Settlement extends RunSettlement {
  /** Carried supplies that were not used and went back to the Secure Inventory. */
  returned: ItemStack[]
  /** Loot that was moved into the Secure Inventory. */
  banked: ItemStack[]
  /** Items that did not fit and are now held as pending. */
  pending: ItemStack[]
  /** XP given to each Hero of the squad (lead first). */
  heroXp: HeroXpGain[]
  /** True if this expedition had already been settled. Nothing was changed. */
  duplicate: boolean
}

export function newExpeditionId(seed: number, now: number): string {
  return `exp-${now.toString(36)}-${(seed >>> 0).toString(36)}`
}

/** Lends healing draughts from the Secure Inventory. They leave the stash now and return on settlement. */
export function beginExpedition(
  profile: Profile,
  riftId: string,
  seed: number,
  now: number,
): { profile: Profile; record: ExpeditionRecord } {
  const lend = Math.min(MAX_CARRIED_HEALING, countItem(profile.stash, CARRIED_ITEM_ID))
  const carried: ItemStack[] = lend > 0 ? [{ itemId: CARRIED_ITEM_ID, qty: lend }] : []
  return {
    profile: {
      ...profile,
      stash: lend > 0 ? removeItem(profile.stash, CARRIED_ITEM_ID, lend) : profile.stash,
      stats: { ...profile.stats, runs: profile.stats.runs + 1 },
    },
    record: {
      id: newExpeditionId(seed, now),
      riftId,
      seed,
      carried,
      loot: [],
      kills: 0,
      xp: 0,
      bossDefeated: false,
      startedAt: now,
      heroIds: squadHeroes(profile).map((h) => h.id),
    },
  }
}

function emptySettlement(outcome: RunOutcome): Settlement {
  return { outcome, kept: [], lost: [], keptValue: 0, lostValue: 0, returned: [], banked: [], pending: [], heroXp: [], duplicate: true }
}

/**
 * Applies the end of an expedition exactly once. Calling it again for the same id
 * changes nothing. Nothing is ever deleted silently: whatever cannot be placed in
 * the Secure Inventory becomes a pending item.
 */
export function settleExpedition(
  profile: Profile,
  record: ExpeditionRecord,
  outcome: ExpeditionOutcome,
  now: number,
): { profile: Profile; settlement: Settlement; levelsGained: number } {
  const runOutcome: RunOutcome = outcome === 'extracted' ? 'extracted' : 'dead'
  if (profile.processedExpeditions.includes(record.id)) {
    return { profile, settlement: emptySettlement(runOutcome), levelsGained: 0 }
  }

  const kept = outcome === 'extracted' ? record.loot : []
  const lost = outcome === 'extracted' ? [] : record.loot

  const back = planTransfer(profile.stash, record.carried, STASH_SLOTS)
  const bank = planTransfer(back.items, kept, STASH_SLOTS)
  const overflow = [...back.overflow, ...bank.overflow]

  const pending: PendingItem[] = [...profile.pending]
  overflow.forEach((stack, i) => {
    const id = `${record.id}:${stack.itemId}:${i}`
    const existing = pending.find((p) => p.id === id)
    if (existing) existing.qty += stack.qty
    else pending.push({ id, itemId: stack.itemId, qty: stack.qty, fromExpedition: record.id, at: now })
  })

  // The lead earns all the XP, the other Heroes of the squad earn a share (config).
  const squadIds = record.heroIds && record.heroIds.length > 0 ? record.heroIds : squadHeroes(profile).map((h) => h.id)
  const heroXp: HeroXpGain[] = []
  const heroes = profile.heroes.map((h) => {
    const at = squadIds.indexOf(h.id)
    if (at < 0) return h
    const share = at === 0 ? POWER_CONFIG.xpShare.lead : POWER_CONFIG.xpShare.support
    const gained = Math.floor(record.xp * share)
    const res = applyXp(h, gained)
    heroXp.push({ heroId: h.id, gained, levelsGained: res.levelsGained })
    return { ...h, level: res.hunter.level, xp: res.hunter.xp }
  })
  heroXp.sort((a, b) => squadIds.indexOf(a.heroId) - squadIds.indexOf(b.heroId))
  const levelsGained = heroXp[0]?.levelsGained ?? 0
  const stats = profile.stats
  const keptValue = totalValue(kept)
  const lostValue = totalValue(lost)
  const result: ExpeditionResult = {
    id: record.id,
    riftId: record.riftId,
    outcome,
    kills: record.kills,
    xp: record.xp,
    bossDefeated: record.bossDefeated,
    value: outcome === 'extracted' ? keptValue : lostValue,
    pendingStacks: overflow.length,
    at: now,
  }

  return {
    profile: {
      ...profile,
      heroes,
      stash: bank.items,
      pending,
      stats: {
        ...stats,
        kills: stats.kills + record.kills,
        extractions: stats.extractions + (outcome === 'extracted' ? 1 : 0),
        deaths: stats.deaths + (outcome === 'extracted' ? 0 : 1),
        bossKills: stats.bossKills + (record.bossDefeated ? 1 : 0),
      },
      lastExpedition: result,
      mapProgress: recordMapResult(profile.mapProgress, record.riftId, outcome === 'extracted', record.bossDefeated),
      processedExpeditions: [...profile.processedExpeditions, record.id].slice(-30),
    },
    levelsGained,
    settlement: {
      outcome: runOutcome,
      kept,
      lost,
      keptValue,
      lostValue,
      returned: back.transferred,
      banked: bank.transferred,
      pending: overflow,
      heroXp,
      duplicate: false,
    },
  }
}

export interface ClaimResult {
  profile: Profile
  claimed: ItemStack[]
  /** Item quantity still waiting afterwards. */
  stillPending: number
}

/**
 * Moves pending items into the Secure Inventory as far as space allows. The pending
 * entry is reduced in the same step, so a claim can never be applied twice.
 */
export function claimPending(profile: Profile, pendingId?: string): ClaimResult {
  let stash = profile.stash
  const claimed: ItemStack[] = []
  const pending: PendingItem[] = []
  for (const entry of profile.pending) {
    if (pendingId !== undefined && entry.id !== pendingId) {
      pending.push(entry)
      continue
    }
    const res = addItem(stash, entry.itemId, entry.qty, STASH_SLOTS)
    stash = res.items
    const moved = entry.qty - res.overflow
    if (moved > 0) claimed.push({ itemId: entry.itemId, qty: moved })
    if (res.overflow > 0) pending.push({ ...entry, qty: res.overflow })
  }
  return {
    profile: claimed.length > 0 ? { ...profile, stash, pending } : profile,
    claimed,
    stillPending: pending.reduce((sum, p) => sum + p.qty, 0),
  }
}

/** Permanently removes items from the Secure Inventory to free space. Only for items the player owns. */
export function discardFromStash(profile: Profile, itemId: string, qty: number): Profile {
  const have = countItem(profile.stash, itemId)
  if (qty <= 0 || have < qty) return profile
  return { ...profile, stash: removeItem(profile.stash, itemId, qty) }
}

export const pendingTotal = (pending: PendingItem[]) => pending.reduce((sum, p) => sum + p.qty, 0)

/** Short label for UI, e.g. "2x Treant Heartwood". */
export const stackLabel = (s: ItemStack) => `${s.qty}x ${getItem(s.itemId).name}`
