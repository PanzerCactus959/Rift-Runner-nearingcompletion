import type { SeasonTheme } from '../types'

/**
 * The four seasonal farming maps. Free to enter: no fee of any kind. Monster stats are in `seasonMonsters.ts`;
 * recommended power is derived from them (`systems/seasonBalance.ts`); unlock rules are in `seasonConfig.ts`.
 */
export interface SeasonZoneDef {
  id: string
  name: string
  /** Position as a fraction of the map size. */
  fx: number
  fy: number
  /** Radius in tiles. */
  r: number
  /** Monsters placed here. Omit for a safe area. */
  count?: number
  table?: { monsterId: string; weight: number }[]
  /** Fill part of the zone with the map's feature terrain (pond, scorched ground, mud, ice). */
  patch?: boolean
}

export interface SeasonLandmarkDef {
  id: string
  name: string
  prop: 'feature-a' | 'feature-b' | 'feature-c'
  fx: number
  fy: number
}

export interface SeasonMapDef {
  id: string
  theme: SeasonTheme
  season: string
  name: string
  tagline: string
  description: string
  /** Short mechanic labels for cards. */
  mechanics: string[]
  /** Monster ids in display order. */
  monsters: string[]
  /** Material item ids this map is known for. */
  materials: string[]
  width: number
  height: number
  monsterCount: number
  instabilitySeconds: number
  /** 1 to 4 pips. */
  difficulty: number
  difficultyLabel: string
  /** 0 sparse to 1 dense. */
  treeDensity: number
  spawnTable: { monsterId: string; weight: number }[]
  zones: SeasonZoneDef[]
  landmarks: SeasonLandmarkDef[]
}

export const SEASON_MAPS: SeasonMapDef[] = [
  {
    id: 'blooming-wilds',
    theme: 'spring',
    season: 'Spring',
    name: 'Blooming Wilds',
    tagline: 'A gentle meadow with sharp thorns.',
    description:
      'Wildflower meadows, blossom groves and a quiet stream. Slimes slow you, thorn wolves poison you and Bloom Sprites mend their allies, so pick them off first. The friendliest place to farm.',
    mechanics: ['Poison', 'Healing', 'Slow'],
    monsters: ['forest-slime', 'thorn-wolf', 'bloom-sprite'],
    materials: ['bloom-essence', 'living-wood'],
    width: 56,
    height: 42,
    monsterCount: 24,
    instabilitySeconds: 540,
    difficulty: 1,
    difficultyLabel: 'Gentle',
    treeDensity: 0.55,
    spawnTable: [
      { monsterId: 'forest-slime', weight: 4 },
      { monsterId: 'thorn-wolf', weight: 4 },
      { monsterId: 'bloom-sprite', weight: 2 },
    ],
    zones: [
      { id: 'dewmeadow', name: 'Dewmeadow', fx: 0.14, fy: 0.5, r: 6 },
      { id: 'briar-hollow', name: 'Briar Hollow', fx: 0.42, fy: 0.22, r: 7, count: 7, table: [{ monsterId: 'thorn-wolf', weight: 5 }, { monsterId: 'forest-slime', weight: 2 }] },
      { id: 'pollen-glen', name: 'Pollen Glen', fx: 0.46, fy: 0.78, r: 7, count: 8, patch: true, table: [{ monsterId: 'bloom-sprite', weight: 3 }, { monsterId: 'forest-slime', weight: 5 }] },
      { id: 'heartbloom-grove', name: 'Heartbloom Grove', fx: 0.76, fy: 0.5, r: 8, count: 9, table: [{ monsterId: 'thorn-wolf', weight: 3 }, { monsterId: 'forest-slime', weight: 3 }, { monsterId: 'bloom-sprite', weight: 3 }] },
    ],
    landmarks: [
      { id: 'bloom-arch', name: 'The Heartbloom Arch', prop: 'feature-a', fx: 0.6, fy: 0.5 },
      { id: 'giant-cap', name: 'The Great Cap', prop: 'feature-b', fx: 0.42, fy: 0.3 },
      { id: 'spring-stone', name: 'Springstone', prop: 'feature-c', fx: 0.28, fy: 0.62 },
    ],
  },
  {
    id: 'sunscorched-expanse',
    theme: 'summer',
    season: 'Summer',
    name: 'Sunscorched Expanse',
    tagline: 'No shade. No mercy. Plenty of fire.',
    description:
      'Wind-carved dunes, cracked glass flats and old sandstone ruins under a brutal sun. Beetles and wisps set you alight, and Sand Raiders strike twice before you can blink.',
    mechanics: ['Burning', 'Fast attacks', 'Fire damage'],
    monsters: ['flame-beetle', 'sand-raider', 'fire-wisp'],
    materials: ['sun-crystal', 'ember-core'],
    width: 60,
    height: 44,
    monsterCount: 26,
    instabilitySeconds: 500,
    difficulty: 2,
    difficultyLabel: 'Hard',
    treeDensity: 0.3,
    spawnTable: [
      { monsterId: 'flame-beetle', weight: 3 },
      { monsterId: 'sand-raider', weight: 4 },
      { monsterId: 'fire-wisp', weight: 3 },
    ],
    zones: [
      { id: 'dune-camp', name: 'Dunewatch Camp', fx: 0.12, fy: 0.5, r: 6 },
      { id: 'cinder-flats', name: 'Cinder Flats', fx: 0.4, fy: 0.24, r: 8, count: 9, patch: true, table: [{ monsterId: 'flame-beetle', weight: 4 }, { monsterId: 'fire-wisp', weight: 3 }] },
      { id: 'raider-warren', name: 'Raider Warren', fx: 0.44, fy: 0.78, r: 8, count: 9, table: [{ monsterId: 'sand-raider', weight: 5 }, { monsterId: 'flame-beetle', weight: 2 }] },
      { id: 'glass-ruins', name: 'Glassfall Ruins', fx: 0.76, fy: 0.5, r: 8, count: 8, table: [{ monsterId: 'fire-wisp', weight: 3 }, { monsterId: 'sand-raider', weight: 3 }, { monsterId: 'flame-beetle', weight: 2 }] },
    ],
    landmarks: [
      { id: 'sun-obelisk', name: 'The Sun Obelisk', prop: 'feature-a', fx: 0.58, fy: 0.5 },
      { id: 'bleached-ribs', name: 'The Bleached Colossus', prop: 'feature-b', fx: 0.4, fy: 0.5 },
      { id: 'sandstone-pillar', name: 'Broken Sundial', prop: 'feature-c', fx: 0.26, fy: 0.3 },
    ],
  },
  {
    id: 'hollow-harvest',
    theme: 'autumn',
    season: 'Autumn',
    name: 'Hollow Harvest',
    tagline: 'The fields remember who they fed.',
    description:
      'Fallen leaves, scarecrow fields and a drowned chapel under a blood-orange dusk. Curses and armor-rending blows punish careless fighting, and the witches never let you close.',
    mechanics: ['Curses', 'Defense reduction', 'Heavy armor'],
    monsters: ['cursed-stag', 'hollow-knight', 'rot-witch'],
    materials: ['cursed-amber', 'ancient-bone'],
    width: 64,
    height: 46,
    monsterCount: 28,
    instabilitySeconds: 480,
    difficulty: 3,
    difficultyLabel: 'Brutal',
    treeDensity: 0.7,
    spawnTable: [
      { monsterId: 'cursed-stag', weight: 3 },
      { monsterId: 'hollow-knight', weight: 3 },
      { monsterId: 'rot-witch', weight: 3 },
    ],
    zones: [
      { id: 'orchard-gate', name: 'Orchard Gate', fx: 0.11, fy: 0.5, r: 6 },
      { id: 'rotten-orchard', name: 'Rotten Orchard', fx: 0.4, fy: 0.22, r: 8, count: 9, table: [{ monsterId: 'cursed-stag', weight: 4 }, { monsterId: 'rot-witch', weight: 2 }] },
      { id: 'scarecrow-field', name: 'Scarecrow Field', fx: 0.44, fy: 0.78, r: 8, count: 9, patch: true, table: [{ monsterId: 'hollow-knight', weight: 4 }, { monsterId: 'rot-witch', weight: 3 }] },
      { id: 'hollow-chapel', name: 'The Hollow Chapel', fx: 0.76, fy: 0.5, r: 8, count: 10, table: [{ monsterId: 'hollow-knight', weight: 4 }, { monsterId: 'cursed-stag', weight: 2 }, { monsterId: 'rot-witch', weight: 3 }] },
    ],
    landmarks: [
      { id: 'old-scarecrow', name: 'The Old Scarecrow', prop: 'feature-a', fx: 0.44, fy: 0.62 },
      { id: 'haystack-heap', name: 'The Tithe Stack', prop: 'feature-b', fx: 0.6, fy: 0.3 },
      { id: 'tilted-graves', name: 'Tilted Graves', prop: 'feature-c', fx: 0.7, fy: 0.62 },
    ],
  },
  {
    id: 'frostbound-reach',
    theme: 'winter',
    season: 'Winter',
    name: 'Frostbound Reach',
    tagline: 'Everything here wants you still.',
    description:
      'Wind-scoured snowfields, a frozen mere and crystal spires. Chills pile up until you freeze, golems shrug off ordinary blows, and a Snow Reaper hits harder than anything else in the seasons.',
    mechanics: ['Freezing', 'Slow', 'High damage'],
    monsters: ['ice-golem', 'frost-wraith', 'snow-reaper'],
    materials: ['frost-core', 'frozen-ore'],
    width: 68,
    height: 48,
    monsterCount: 30,
    instabilitySeconds: 460,
    difficulty: 4,
    difficultyLabel: 'Merciless',
    treeDensity: 0.5,
    spawnTable: [
      { monsterId: 'ice-golem', weight: 2 },
      { monsterId: 'frost-wraith', weight: 3 },
      { monsterId: 'snow-reaper', weight: 3 },
    ],
    zones: [
      { id: 'snowbound-camp', name: 'Snowbound Camp', fx: 0.1, fy: 0.5, r: 6 },
      { id: 'whiteout-plains', name: 'Whiteout Plains', fx: 0.38, fy: 0.22, r: 9, count: 10, table: [{ monsterId: 'snow-reaper', weight: 4 }, { monsterId: 'frost-wraith', weight: 3 }] },
      { id: 'frozen-mere', name: 'The Frozen Mere', fx: 0.45, fy: 0.78, r: 9, count: 10, patch: true, table: [{ monsterId: 'frost-wraith', weight: 4 }, { monsterId: 'ice-golem', weight: 2 }] },
      { id: 'wraith-spires', name: 'Wraith Spires', fx: 0.76, fy: 0.5, r: 9, count: 10, table: [{ monsterId: 'ice-golem', weight: 3 }, { monsterId: 'snow-reaper', weight: 3 }, { monsterId: 'frost-wraith', weight: 3 }] },
    ],
    landmarks: [
      { id: 'crystal-spire', name: 'The Crystal Spire', prop: 'feature-a', fx: 0.58, fy: 0.5 },
      { id: 'frozen-shrine', name: 'The Frozen Shrine', prop: 'feature-b', fx: 0.4, fy: 0.5 },
      { id: 'frozen-knight', name: 'The Frozen Knight', prop: 'feature-c', fx: 0.24, fy: 0.3 },
    ],
  },
]

export const SEASON_BY_ID = new Map(SEASON_MAPS.map((m) => [m.id, m]))
