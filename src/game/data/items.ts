import type { ItemDef } from '../types'
import { DEV_ITEMS } from './devItems'
import { SEASON_ITEMS } from './seasonItems'

/**
 * Item catalogue. Values are placeholder balance numbers for Phase 1 and
 * will be tuned during playtesting.
 */
const CORE_ITEMS: ItemDef[] = [
  // Weapons
  {
    id: 'rusted-longsword',
    name: 'Rusted Longsword',
    kind: 'equipment',
    slot: 'weapon',
    rarity: 'common',
    description: 'Standard issue for border levies. Chipped, but it still bites.',
    value: 12,
    stats: { attack: 3 },
    stackable: false,
    source: 'Starter kit.',
    weaponType: 'sword',
  },
  {
    id: 'riftforged-blade',
    name: 'Riftforged Blade',
    kind: 'equipment',
    slot: 'weapon',
    rarity: 'rare',
    description: 'Steel quenched in Rift mist. The edge hums when monsters are near.',
    value: 80,
    stats: { attack: 8, critChance: 0.04 },
    stackable: false,
    source: 'Forgotten Forest: rare drop from Hollow Revenants.',
    weaponType: 'sword',
  },
  {
    id: 'hollow-greataxe',
    name: 'Hollow King Greataxe',
    kind: 'equipment',
    slot: 'weapon',
    rarity: 'epic',
    description: 'Carried by a revenant that never stopped fighting.',
    value: 190,
    stats: { attack: 13, speed: -8 },
    stackable: false,
    source: 'Forgotten Forest: very rare drop from Hollow Revenants.',
    weaponType: 'axe',
  },
  // Helms
  {
    id: 'iron-cap',
    name: 'Iron Cap',
    kind: 'equipment',
    slot: 'helm',
    rarity: 'common',
    description: 'A dented iron cap. Better than a hat.',
    value: 10,
    stats: { defense: 1, maxHp: 6 },
    stackable: false,
    source: 'Starter kit. Forgotten Forest: Rift Goblins and ruin chests.',
  },
  {
    id: 'wardens-helm',
    name: "Warden's Helm",
    kind: 'equipment',
    slot: 'helm',
    rarity: 'uncommon',
    description: 'Forest wardens wore these to hide their faces from the Rift.',
    value: 36,
    stats: { defense: 2, maxHp: 14 },
    stackable: false,
    source: 'Forgotten Forest: Hollow Revenants and ruin chests.',
  },
  // Armor
  {
    id: 'padded-jerkin',
    name: 'Padded Jerkin',
    kind: 'equipment',
    slot: 'armor',
    rarity: 'common',
    description: 'Layers of quilted linen. Stops claws, mostly.',
    value: 14,
    stats: { defense: 2, maxHp: 10 },
    stackable: false,
    source: 'Starter kit. Forgotten Forest: Rift Goblins and ruin chests.',
  },
  {
    id: 'thornweave-mail',
    name: 'Thornweave Mail',
    kind: 'equipment',
    slot: 'armor',
    rarity: 'rare',
    description: 'Chain links braided with living briar.',
    value: 95,
    stats: { defense: 5, maxHp: 28 },
    stackable: false,
    source: 'Forgotten Forest: rare drop from Hollow Revenants.',
  },
  // Boots
  {
    id: 'worn-boots',
    name: 'Worn Boots',
    kind: 'equipment',
    slot: 'boots',
    rarity: 'common',
    description: 'Resoled twice already.',
    value: 8,
    stats: { speed: 4, maxStamina: 6 },
    stackable: false,
    source: 'Starter kit. Forgotten Forest: Rift Goblins.',
  },
  {
    id: 'mistwalker-boots',
    name: 'Mistwalker Boots',
    kind: 'equipment',
    slot: 'boots',
    rarity: 'uncommon',
    description: 'Light soles that barely disturb the undergrowth.',
    value: 40,
    stats: { speed: 10, maxStamina: 14 },
    stackable: false,
    source: 'Forgotten Forest: Hollow Revenants.',
  },
  // Trinkets
  {
    id: 'bone-charm',
    name: 'Bone Charm',
    kind: 'equipment',
    slot: 'trinket',
    rarity: 'uncommon',
    description: 'A wolf knucklebone on a leather cord.',
    value: 30,
    stats: { critChance: 0.05, attack: 1 },
    stackable: false,
    source: 'Forgotten Forest: rare drop from Dire Wolves, and ruin chests.',
  },
  {
    id: 'emberheart-ring',
    name: 'Emberheart Ring',
    kind: 'equipment',
    slot: 'trinket',
    rarity: 'legendary',
    description: 'A coal that refuses to go cold. Warm to the touch, even in the Rift.',
    value: 400,
    stats: { maxHp: 40, attack: 5, critChance: 0.06 },
    stackable: false,
    source: 'Forgotten Forest: extremely rare drop from Hollow Revenants.',
  },
  // Consumables
  {
    id: 'healing-draught',
    name: 'Healing Draught',
    kind: 'consumable',
    rarity: 'common',
    description: 'Bitter herbs in cheap spirits. Restores 45 health.',
    value: 15,
    heal: 45,
    stackable: true,
    source: 'Starter kit. Forgotten Forest: Dire Wolves and chests.',
  },
  {
    id: 'greater-draught',
    name: 'Greater Draught',
    kind: 'consumable',
    rarity: 'uncommon',
    description: 'Distilled from Rift moss. Restores 90 health.',
    value: 40,
    heal: 90,
    stackable: true,
    source: 'Forgotten Forest: Hollow Revenants. Ancient Treant reward.',
  },
  // Materials
  {
    id: 'wolf-fang',
    name: 'Dire Wolf Fang',
    kind: 'material',
    rarity: 'common',
    description: 'Yellowed and sharp. Smiths pay for these.',
    value: 6,
    stackable: true,
    source: 'Forgotten Forest: Dire Wolves.',
  },
  {
    id: 'goblin-scrap',
    name: 'Goblin Scrap',
    kind: 'material',
    rarity: 'common',
    description: 'Bent nails, wire and bone. Goblins hoard everything.',
    value: 5,
    stackable: true,
    source: 'Forgotten Forest: Rift Goblins and the goblin camp.',
  },
  {
    id: 'rift-moss',
    name: 'Rift Moss',
    kind: 'material',
    rarity: 'uncommon',
    description: 'Glows faintly. Alchemists prize it.',
    value: 14,
    stackable: true,
    source: 'Forgotten Forest: Rift Goblins, ruins and the goblin camp.',
  },
  {
    id: 'rift-shard',
    name: 'Rift Shard',
    kind: 'material',
    rarity: 'rare',
    description: 'A splinter of the Rift itself. Cold, and slightly too heavy.',
    value: 45,
    stackable: true,
    source: 'Forgotten Forest: Rift Goblins, Hollow Revenants, Ancient Treant reward.',
  },
  {
    id: 'treant-heartwood',
    name: 'Treant Heartwood',
    kind: 'material',
    rarity: 'epic',
    description: 'The living core of the Ancient Treant. Warm, and faintly humming.',
    value: 140,
    stackable: true,
    source: 'Forgotten Forest: Ancient Treant reward (boss exclusive).',
  },
  {
    id: 'treantbark-armor',
    name: 'Treantbark Armor',
    kind: 'equipment',
    slot: 'armor',
    rarity: 'epic',
    description: 'Plates of ancient bark that never rot. Heavy, but the forest remembers every blow.',
    value: 210,
    stats: { defense: 7, maxHp: 45, speed: -4 },
    stackable: false,
    source: 'Forgotten Forest: Ancient Treant reward (boss exclusive).',
  },
  {
    id: 'hollow-sigil',
    name: 'Hollow Sigil',
    kind: 'material',
    rarity: 'epic',
    description: 'Etched with a king’s name that nobody remembers.',
    value: 110,
    stackable: true,
    source: 'Forgotten Forest: Hollow Revenants.',
  },
]

export const ITEMS: ItemDef[] = [...CORE_ITEMS, ...DEV_ITEMS, ...SEASON_ITEMS]

const BY_ID = new Map(ITEMS.map((i) => [i.id, i]))

export function getItem(id: string): ItemDef {
  const item = BY_ID.get(id)
  if (!item) throw new Error(`Unknown item: ${id}`)
  return item
}

export const STARTER_STASH = [
  { itemId: 'healing-draught', qty: 3 },
  { itemId: 'worn-boots', qty: 1 },
  { itemId: 'iron-cap', qty: 1 },
]

export const STARTER_EQUIPMENT = {
  weapon: 'rusted-longsword',
  armor: 'padded-jerkin',
}
