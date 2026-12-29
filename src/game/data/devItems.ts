import type { ItemDef } from '../types'

const DEV = 'Dev Armory (local testing only). Not in any loot table yet.'

/**
 * Items added with the Stage 1 art pass. They are not in any loot table, so Forgotten Forest
 * is unchanged. They can only be granted from the Dev Armory on the Inventory page.
 * Stats are modest, in line with the existing gear of the same rarity.
 */
export const DEV_ITEMS: ItemDef[] = [
  // Weapons
  { id: 'hatchet', name: 'Hatchet', kind: 'equipment', slot: 'weapon', weaponType: 'axe', rarity: 'common', description: 'A woodsman’s axe. It fells trees and, in a pinch, wolves.', value: 9, stats: { attack: 2 }, source: DEV, devOnly: true, stackable: false },
  { id: 'rift-dagger', name: 'Rift Dagger', kind: 'equipment', slot: 'weapon', weaponType: 'dagger', rarity: 'uncommon', description: 'A short blade with a pale Rift sheen along its edge.', value: 38, stats: { attack: 4, critChance: 0.06 }, source: DEV, devOnly: true, stackable: false },
  { id: 'shadowfang-dagger', name: 'Shadowfang Dagger', kind: 'equipment', slot: 'weapon', weaponType: 'dagger', rarity: 'rare', description: 'A curved blade that seems to drink the light around it.', value: 85, stats: { attack: 7, critChance: 0.09, speed: 4 }, source: DEV, devOnly: true, stackable: false },
  { id: 'hunters-bow', name: 'Hunter’s Bow', kind: 'equipment', slot: 'weapon', weaponType: 'bow', rarity: 'common', description: 'Yew and sinew. Quiet, reliable and easy to carry.', value: 12, stats: { attack: 3 }, source: DEV, devOnly: true, stackable: false },
  { id: 'wardens-longbow', name: 'Warden’s Longbow', kind: 'equipment', slot: 'weapon', weaponType: 'bow', rarity: 'rare', description: 'Moss-wrapped and gold-bound. Forest wardens could hit a crow at a hundred paces.', value: 88, stats: { attack: 8, critChance: 0.05 }, source: DEV, devOnly: true, stackable: false },
  { id: 'apprentice-staff', name: 'Apprentice Staff', kind: 'equipment', slot: 'weapon', weaponType: 'staff', rarity: 'common', description: 'A plain staff capped with a sapphire. Good for learning on.', value: 12, stats: { attack: 4, maxStamina: 6 }, source: DEV, devOnly: true, stackable: false },
  { id: 'riftwood-staff', name: 'Riftwood Staff', kind: 'equipment', slot: 'weapon', weaponType: 'staff', rarity: 'rare', description: 'Wood that grew around a Rift shard and never let go.', value: 92, stats: { attack: 9, maxStamina: 10 }, source: DEV, devOnly: true, stackable: false },
  // Shields
  { id: 'oak-buckler', name: 'Oak Buckler', kind: 'equipment', slot: 'offhand', rarity: 'common', description: 'A round shield of oak planks with an iron boss.', value: 10, stats: { defense: 1, maxHp: 4 }, source: DEV, devOnly: true, stackable: false },
  { id: 'iron-kite-shield', name: 'Iron Kite Shield', kind: 'equipment', slot: 'offhand', rarity: 'uncommon', description: 'Border-guard issue. The red cross is mostly paint.', value: 36, stats: { defense: 3, maxHp: 10, speed: -2 }, source: DEV, devOnly: true, stackable: false },
  { id: 'wardens-bulwark', name: 'Warden’s Bulwark', kind: 'equipment', slot: 'offhand', rarity: 'rare', description: 'A tall tower shield trimmed in gold. Behind it, wardens held the line for a night and a day.', value: 90, stats: { defense: 5, maxHp: 22, speed: -4 }, source: DEV, devOnly: true, stackable: false },
  // Helms
  { id: 'leather-hood', name: 'Leather Hood', kind: 'equipment', slot: 'helm', rarity: 'common', description: 'Keeps the rain off and the face in shadow.', value: 9, stats: { defense: 1, speed: 2 }, source: DEV, devOnly: true, stackable: false },
  { id: 'sage-hat', name: 'Sage Hat', kind: 'equipment', slot: 'helm', rarity: 'uncommon', description: 'A pointed blue hat, stitched with a little too much confidence.', value: 34, stats: { maxStamina: 10, attack: 1 }, source: DEV, devOnly: true, stackable: false },
  { id: 'crown-of-the-hollow', name: 'Crown of the Hollow', kind: 'equipment', slot: 'helm', rarity: 'legendary', description: 'Antlers of living wood around a green heart-gem. The forest bows to whoever wears it.', value: 380, stats: { defense: 4, maxHp: 30, attack: 3, maxStamina: 10 }, source: DEV, devOnly: true, stackable: false },
  // Armor
  { id: 'cloth-robe', name: 'Cloth Robe', kind: 'equipment', slot: 'armor', rarity: 'common', description: 'Violet cloth with a gold hem. Lighter than it looks.', value: 14, stats: { defense: 1, maxHp: 8, maxStamina: 8 }, source: DEV, devOnly: true, stackable: false },
  { id: 'hunters-cloak', name: 'Hunter’s Cloak', kind: 'equipment', slot: 'armor', rarity: 'uncommon', description: 'A hooded green cloak that blends into the undergrowth.', value: 38, stats: { defense: 3, maxHp: 14, speed: 4 }, source: DEV, devOnly: true, stackable: false },
  { id: 'plate-cuirass', name: 'Plate Cuirass', kind: 'equipment', slot: 'armor', rarity: 'rare', description: 'Riveted steel plate with a gold trim. Heavy, honest protection.', value: 98, stats: { defense: 6, maxHp: 26, speed: -3 }, source: DEV, devOnly: true, stackable: false },
  // Boots
  { id: 'iron-greaves', name: 'Iron Greaves', kind: 'equipment', slot: 'boots', rarity: 'uncommon', description: 'Banded iron boots. Loud on stone, solid in a fight.', value: 36, stats: { defense: 2, maxHp: 8, speed: 2 }, source: DEV, devOnly: true, stackable: false },
  // Accessories
  { id: 'silver-band', name: 'Silver Band', kind: 'equipment', slot: 'trinket', rarity: 'common', description: 'A plain ring that fits everyone and belongs to no one.', value: 12, stats: { critChance: 0.03, maxHp: 8 }, source: DEV, devOnly: true, stackable: false },
  { id: 'sage-amulet', name: 'Sage Amulet', kind: 'equipment', slot: 'trinket', rarity: 'uncommon', description: 'A blue stone in a gold setting. It hums softly when spells are near.', value: 34, stats: { maxStamina: 12, attack: 2 }, source: DEV, devOnly: true, stackable: false },
  // Consumables
  { id: 'stamina-draught', name: 'Stamina Draught', kind: 'consumable', rarity: 'common', description: 'Green and sharp. Restores 60 stamina. Press R during a run.', value: 15, restoreStamina: 60, source: DEV, devOnly: true, stackable: true },
  { id: 'greater-stamina-draught', name: 'Greater Stamina Draught', kind: 'consumable', rarity: 'uncommon', description: 'Distilled twice and sweetened with gold dust. Restores 120 stamina. Press R during a run.', value: 40, restoreStamina: 120, source: DEV, devOnly: true, stackable: true },
  // Crafting resources
  { id: 'iron-ingot', name: 'Iron Ingot', kind: 'material', rarity: 'common', description: 'Smelted and ready for the forge. No crafting yet, but smiths will want it.', value: 8, source: DEV, devOnly: true, stackable: true },
  { id: 'tanned-hide', name: 'Tanned Hide', kind: 'material', rarity: 'common', description: 'Cured leather, stitched at the edge. Armorers need plenty.', value: 7, source: DEV, devOnly: true, stackable: true },
  { id: 'arcane-dust', name: 'Arcane Dust', kind: 'material', rarity: 'uncommon', description: 'Violet grit that glitters in the dark. Casters hoard it.', value: 16, source: DEV, devOnly: true, stackable: true },
  { id: 'herb-bundle', name: 'Herb Bundle', kind: 'material', rarity: 'common', description: 'Fresh-cut forest herbs tied with twine. Alchemists use them in every draught.', value: 6, source: DEV, devOnly: true, stackable: true },
  // Boss trophy
  { id: 'treant-trophy', name: 'Treant Trophy', kind: 'material', rarity: 'epic', description: 'A carved heartwood mask on a gold plinth. A trophy only, with no gameplay effect.', value: 120, source: DEV, devOnly: true, stackable: true },
]
