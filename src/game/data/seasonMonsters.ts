import type { MonsterDef } from '../types'

/**
 * The twelve monsters of the four seasonal maps. Stats rise with map progression and are kept honest by
 * `systems/seasonBalance.ts`, which derives each map's recommended Squad Power from these numbers.
 * Forest monsters live in `monsters.ts` and are not touched.
 */
export const SEASON_MONSTERS: MonsterDef[] = [
  // ---------------------------------------------------------------- Spring: Blooming Wilds
  {
    id: 'forest-slime',
    name: 'Forest Slime',
    description: 'A glossy green blob that has swallowed half a meadow. Its sticky touch slows you down.',
    maxHp: 52, attack: 10, defense: 0, speed: 66, xp: 12, size: 12, aggroRange: 150, attackCooldownMs: 1200,
    spriteKey: 'mob-forest-slime',
    behavior: { windupMs: 300 },
    onHit: [{ effect: 'slow', chance: 0.35 }],
    loot: [
      { itemId: 'bloom-essence', chance: 0.35, min: 1, max: 1 },
      { itemId: 'living-wood', chance: 0.3, min: 1, max: 1 },
      { itemId: 'healing-draught', chance: 0.06, min: 1, max: 1 },
    ],
  },
  {
    id: 'thorn-wolf',
    name: 'Thorn Wolf',
    description: 'A wolf grown through with briars. Its bite leaves poison behind.',
    maxHp: 66, attack: 16, defense: 1, speed: 116, xp: 16, size: 12, aggroRange: 190, attackCooldownMs: 950,
    spriteKey: 'mob-thorn-wolf',
    onHit: [{ effect: 'poison', chance: 0.4 }],
    loot: [
      { itemId: 'living-wood', chance: 0.55, min: 1, max: 2 },
      { itemId: 'bloom-essence', chance: 0.12, min: 1, max: 1 },
      { itemId: 'healing-draught', chance: 0.07, min: 1, max: 1 },
    ],
  },
  {
    id: 'bloom-sprite',
    name: 'Bloom Sprite',
    description: 'A petal-winged spirit. It mends the monsters near it and flings slowing pollen. Kill it first.',
    maxHp: 41, attack: 12, defense: 0, speed: 84, xp: 18, size: 10, aggroRange: 260, attackCooldownMs: 1900,
    spriteKey: 'mob-bloom-sprite',
    behavior: {
      ranged: { range: 280, preferred: 190, speed: 150, windupMs: 380, kind: 'petal', radius: 10 },
      healAura: { radius: 150, pct: 0.12, intervalMs: 3500 },
    },
    onHit: [{ effect: 'slow', chance: 0.5 }],
    loot: [
      { itemId: 'bloom-essence', chance: 0.6, min: 1, max: 2 },
      { itemId: 'living-wood', chance: 0.1, min: 1, max: 1 },
      { itemId: 'healing-draught', chance: 0.1, min: 1, max: 1 },
    ],
  },
  // ---------------------------------------------------------------- Summer: Sunscorched Expanse
  {
    id: 'flame-beetle',
    name: 'Flame Beetle',
    description: 'A shell like a forge door. Its mandibles set what they touch alight.',
    maxHp: 98, attack: 21, defense: 7, speed: 78, xp: 34, size: 14, aggroRange: 170, attackCooldownMs: 1200,
    spriteKey: 'mob-flame-beetle',
    behavior: { windupMs: 300 },
    onHit: [{ effect: 'burn', chance: 0.4 }],
    loot: [
      { itemId: 'ember-core', chance: 0.45, min: 1, max: 1 },
      { itemId: 'sun-crystal', chance: 0.08, min: 1, max: 1 },
      { itemId: 'healing-draught', chance: 0.08, min: 1, max: 1 },
    ],
  },
  {
    id: 'sand-raider',
    name: 'Sand Raider',
    description: 'A desert bandit with twin scimitars. Strikes twice before you can blink.',
    maxHp: 87, attack: 15, defense: 4, speed: 132, xp: 38, size: 12, aggroRange: 200, attackCooldownMs: 560,
    spriteKey: 'mob-sand-raider',
    behavior: { windupMs: 150, reach: 34, doubleStrike: true },
    loot: [
      { itemId: 'sun-crystal', chance: 0.4, min: 1, max: 1 },
      { itemId: 'ember-core', chance: 0.06, min: 1, max: 1 },
      { itemId: 'healing-draught', chance: 0.1, min: 1, max: 1 },
      { itemId: 'greater-draught', chance: 0.05, min: 1, max: 1 },
    ],
  },
  {
    id: 'fire-wisp',
    name: 'Fire Wisp',
    description: 'A flame with a grudge. It hovers back and hurls fire that leaves you burning.',
    maxHp: 59, attack: 20, defense: 1, speed: 104, xp: 36, size: 10, aggroRange: 280, attackCooldownMs: 1500,
    spriteKey: 'mob-fire-wisp',
    behavior: { ranged: { range: 300, preferred: 230, speed: 190, windupMs: 320, kind: 'fire', radius: 10 } },
    onHit: [{ effect: 'burn', chance: 0.6 }],
    loot: [
      { itemId: 'sun-crystal', chance: 0.45, min: 1, max: 1 },
      { itemId: 'ember-core', chance: 0.3, min: 1, max: 1 },
    ],
  },
  // ---------------------------------------------------------------- Autumn: Hollow Harvest
  {
    id: 'cursed-stag',
    name: 'Cursed Stag',
    description: 'A great stag with a wreath of rotten antlers. Its charge carries a curse.',
    maxHp: 150, attack: 24, defense: 5, speed: 136, xp: 70, size: 16, aggroRange: 240, attackCooldownMs: 1300,
    spriteKey: 'mob-cursed-stag',
    behavior: { windupMs: 260 },
    onHit: [{ effect: 'curse', chance: 0.35 }],
    loot: [
      { itemId: 'cursed-amber', chance: 0.4, min: 1, max: 1 },
      { itemId: 'ancient-bone', chance: 0.3, min: 1, max: 1 },
      { itemId: 'healing-draught', chance: 0.1, min: 1, max: 1 },
    ],
  },
  {
    id: 'hollow-knight',
    name: 'Hollow Knight',
    description: 'Empty armour that keeps its post. Heavily plated, and each blow rends your own armour.',
    maxHp: 230, attack: 28, defense: 12, speed: 76, xp: 95, size: 16, aggroRange: 200, attackCooldownMs: 1500,
    spriteKey: 'mob-hollow-knight',
    behavior: { windupMs: 340 },
    onHit: [{ effect: 'armor-break', chance: 0.5 }],
    loot: [
      { itemId: 'ancient-bone', chance: 0.55, min: 1, max: 2 },
      { itemId: 'cursed-amber', chance: 0.1, min: 1, max: 1 },
      { itemId: 'greater-draught', chance: 0.12, min: 1, max: 1 },
    ],
  },
  {
    id: 'rot-witch',
    name: 'Rot Witch',
    description: 'A hunched crone who curdles the harvest. She curses from range and keeps away from you.',
    maxHp: 100, attack: 22, defense: 2, speed: 88, xp: 85, size: 12, aggroRange: 300, attackCooldownMs: 2000,
    spriteKey: 'mob-rot-witch',
    behavior: { ranged: { range: 320, preferred: 250, speed: 170, windupMs: 420, kind: 'curse', radius: 11 } },
    onHit: [
      { effect: 'curse', chance: 0.5 },
      { effect: 'armor-break', chance: 0.25 },
    ],
    loot: [
      { itemId: 'cursed-amber', chance: 0.45, min: 1, max: 1 },
      { itemId: 'ancient-bone', chance: 0.15, min: 1, max: 1 },
      { itemId: 'greater-draught', chance: 0.1, min: 1, max: 1 },
    ],
  },
  // ---------------------------------------------------------------- Winter: Frostbound Reach
  {
    id: 'ice-golem',
    name: 'Ice Golem',
    description: 'A glacier that learned to walk. Slow, enormous, and its blows chill you toward a freeze.',
    maxHp: 430, attack: 39, defense: 18, speed: 62, xp: 150, size: 22, aggroRange: 190, attackCooldownMs: 1900,
    spriteKey: 'mob-ice-golem',
    behavior: { windupMs: 460, reach: 44 },
    onHit: [{ effect: 'chill', chance: 0.6 }],
    loot: [
      { itemId: 'frozen-ore', chance: 0.5, min: 1, max: 2 },
      { itemId: 'frost-core', chance: 0.12, min: 1, max: 1 },
      { itemId: 'greater-draught', chance: 0.12, min: 1, max: 1 },
    ],
  },
  {
    id: 'frost-wraith',
    name: 'Frost Wraith',
    description: 'A shroud of breath and ice. It hurls frost from afar. Three chills in a row freeze you solid.',
    maxHp: 175, attack: 31, defense: 3, speed: 112, xp: 130, size: 12, aggroRange: 310, attackCooldownMs: 1700,
    spriteKey: 'mob-frost-wraith',
    behavior: { ranged: { range: 330, preferred: 260, speed: 200, windupMs: 400, kind: 'frost', radius: 11 } },
    onHit: [{ effect: 'chill', chance: 0.7 }],
    loot: [
      { itemId: 'frost-core', chance: 0.35, min: 1, max: 1 },
      { itemId: 'frozen-ore', chance: 0.1, min: 1, max: 1 },
    ],
  },
  {
    id: 'snow-reaper',
    name: 'Snow Reaper',
    description: 'A hooded harvester of the long night. One scythe stroke hurts more than anything else here.',
    maxHp: 265, attack: 60, defense: 8, speed: 118, xp: 200, size: 16, aggroRange: 250, attackCooldownMs: 2000,
    spriteKey: 'mob-snow-reaper',
    behavior: { windupMs: 420 },
    onHit: [{ effect: 'chill', chance: 0.3 }],
    loot: [
      { itemId: 'frost-core', chance: 0.3, min: 1, max: 1 },
      { itemId: 'frozen-ore', chance: 0.35, min: 1, max: 1 },
      { itemId: 'greater-draught', chance: 0.12, min: 1, max: 1 },
    ],
  },
]
