import { getItem } from '../data/items'
import type { ItemDef, ItemSlot, Stats } from '../types'

export const STAT_LABEL: Record<keyof Stats, string> = {
  maxHp: 'Health',
  maxStamina: 'Stamina',
  attack: 'Attack',
  defense: 'Defense',
  speed: 'Speed',
  critChance: 'Crit chance',
}

export const SLOT_LABEL: Record<ItemSlot, string> = {
  weapon: 'Weapon',
  offhand: 'Off-hand',
  helm: 'Helm',
  armor: 'Armor',
  boots: 'Boots',
  trinket: 'Accessory',
}

const STAT_ORDER: (keyof Stats)[] = ['attack', 'defense', 'maxHp', 'maxStamina', 'speed', 'critChance']

export function formatStat(key: keyof Stats, value: number): string {
  const sign = value > 0 ? '+' : ''
  return key === 'critChance' ? `${sign}${Math.round(value * 100)}%` : `${sign}${value}`
}

export interface StatRow {
  key: keyof Stats
  label: string
  value: number
  /** Change versus what the player has equipped in the same slot. Undefined when nothing to compare. */
  delta?: number
}

/** Stat lines for an item, with the difference against the currently equipped item in that slot. */
export function statRows(def: ItemDef, equippedId?: string): StatRow[] {
  const mine = def.stats ?? {}
  const other = equippedId && equippedId !== def.id ? (getItem(equippedId).stats ?? {}) : undefined
  const keys = STAT_ORDER.filter((k) => mine[k] !== undefined || (other && other[k] !== undefined))
  return keys.map((key) => ({
    key,
    label: STAT_LABEL[key],
    value: mine[key] ?? 0,
    delta: other ? (mine[key] ?? 0) - (other[key] ?? 0) : undefined,
  }))
}

/** "Rare Weapon · Sword", "Common Consumable", ... */
export function typeLine(def: ItemDef): string {
  const rarity = def.rarity[0].toUpperCase() + def.rarity.slice(1)
  if (def.kind === 'equipment' && def.slot) {
    const type = def.weaponType ? ` · ${def.weaponType[0].toUpperCase()}${def.weaponType.slice(1)}` : ''
    return `${rarity} ${SLOT_LABEL[def.slot]}${type}`
  }
  return `${rarity} ${def.kind === 'consumable' ? 'Consumable' : 'Material'}`
}

/** Short notes shown as chips: where the item stands in the game today. */
export function itemTags(def: ItemDef): string[] {
  const tags: string[] = []
  if (def.devOnly) tags.push('Dev Armory')
  if (/boss exclusive/i.test(def.source)) tags.push('Boss exclusive')
  if (def.kind === 'consumable') tags.push('Use during a run')
  return tags
}
