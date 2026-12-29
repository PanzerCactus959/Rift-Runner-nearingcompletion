import type { ItemDef } from '../types'

/**
 * Crafting materials dropped by the four seasonal maps. They are real loot (not Dev Armory items)
 * and each is identifiable by the map that drops it.
 */
export const SEASON_ITEMS: ItemDef[] = [
  { id: 'bloom-essence', name: 'Bloom Essence', kind: 'material', rarity: 'uncommon', description: 'Distilled spring light. Warm to the touch and faintly sweet.', value: 14, stackable: true, source: 'Blooming Wilds: Bloom Sprites and Forest Slimes.' },
  { id: 'living-wood', name: 'Living Wood', kind: 'material', rarity: 'uncommon', description: 'A branch that has not noticed it was cut. It still tries to grow.', value: 16, stackable: true, source: 'Blooming Wilds: Thorn Wolves and Forest Slimes.' },
  { id: 'sun-crystal', name: 'Sun Crystal', kind: 'material', rarity: 'rare', description: 'A shard of noon, fused in the desert glass. It is never cold.', value: 40, stackable: true, source: 'Sunscorched Expanse: Fire Wisps and Sand Raiders.' },
  { id: 'ember-core', name: 'Ember Core', kind: 'material', rarity: 'rare', description: 'The heart of a burned-out beetle. Still hot enough to cook on.', value: 46, stackable: true, source: 'Sunscorched Expanse: Flame Beetles and Fire Wisps.' },
  { id: 'cursed-amber', name: 'Cursed Amber', kind: 'material', rarity: 'rare', description: 'Something is trapped in it, and it has not stopped looking at you.', value: 62, stackable: true, source: 'Hollow Harvest: Cursed Stags and Rot Witches.' },
  { id: 'ancient-bone', name: 'Ancient Bone', kind: 'material', rarity: 'uncommon', description: 'Older than the fields it was buried under. Faint runes run along the shaft.', value: 30, stackable: true, source: 'Hollow Harvest: Hollow Knights and Cursed Stags.' },
  { id: 'frost-core', name: 'Frost Core', kind: 'material', rarity: 'epic', description: 'A sphere of winter that will not melt. It hums when something warm is near.', value: 110, stackable: true, source: 'Frostbound Reach: Frost Wraiths, Snow Reapers and Ice Golems.' },
  { id: 'frozen-ore', name: 'Frozen Ore', kind: 'material', rarity: 'rare', description: 'Iron that froze mid-vein. Smiths swear it rings like a bell.', value: 74, stackable: true, source: 'Frostbound Reach: Ice Golems and Snow Reapers.' },
]
