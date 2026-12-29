/** Shared domain types for Rift Runners. No React or Phaser imports allowed here. */

export type HunterClassId = 'warrior' | 'assassin' | 'mage' | 'ranger' | 'guardian'

export interface Stats {
  maxHp: number
  maxStamina: number
  attack: number
  defense: number
  /** Movement speed in pixels per second. */
  speed: number
  /** 0..1 */
  critChance: number
}

export interface HunterClass {
  id: HunterClassId
  name: string
  role: string
  description: string
  signature: string
  /** `playable` classes are wired into the game; `placeholder` classes only exist as data. */
  status: 'playable' | 'placeholder'
  baseStats: Stats
  /** Per-level stat growth. */
  growth: Pick<Stats, 'maxHp' | 'maxStamina' | 'attack' | 'defense'>
  accent: string
  /** Weapon families this class can equip. */
  weaponTypes: WeaponType[]
  /** Whether the class can carry a shield in the off-hand. */
  offhand: boolean
}

export type ItemSlot = 'weapon' | 'offhand' | 'helm' | 'armor' | 'boots' | 'trinket'
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'
export type ItemKind = 'equipment' | 'consumable' | 'material'
export type WeaponType = 'sword' | 'axe' | 'dagger' | 'bow' | 'staff'

export interface ItemDef {
  id: string
  name: string
  kind: ItemKind
  rarity: Rarity
  description: string
  /** Placeholder relative worth, used only to rank loot in run summaries. Not a token amount. */
  value: number
  slot?: ItemSlot
  stats?: Partial<Stats>
  /** Health restored when drunk during a run. */
  heal?: number
  /** Stamina restored when drunk during a run. */
  restoreStamina?: number
  /** Weapon family, used for art and (later) class rules. */
  weaponType?: WeaponType
  /** Where the item comes from. Shown in the item preview. */
  source: string
  /** Only obtainable from the local-testing Dev Armory until a map or reward table adds it. */
  devOnly?: boolean
  stackable: boolean
}

export interface ItemStack {
  itemId: string
  qty: number
}

export type Equipment = Partial<Record<ItemSlot, string>>

export interface LootEntry {
  itemId: string
  /** 0..1 chance per kill. */
  chance: number
  min: number
  max: number
}

export interface MonsterDef {
  id: string
  name: string
  description: string
  maxHp: number
  attack: number
  defense: number
  speed: number
  xp: number
  /** Display radius in px. */
  size: number
  aggroRange: number
  attackCooldownMs: number
  spriteKey: string
  loot: LootEntry[]
  /** Present only on bosses. Bosses use the boss controller instead of the normal chase AI. */
  boss?: { title: string; phase2At: number }
  /** Seasonal monsters only: special attack and support behaviour. Forest monsters leave this out. */
  behavior?: MonsterBehavior
  /** Status effects a landed hit can put on the player. */
  onHit?: StatusApply[]
}

export type StatusId = 'poison' | 'burn' | 'slow' | 'chill' | 'freeze' | 'curse' | 'armor-break'

export interface StatusApply {
  effect: StatusId
  /** 0..1 chance per landed hit. */
  chance: number
}

export type ProjectileKind = 'petal' | 'fire' | 'curse' | 'frost'

export interface MonsterBehavior {
  /** Melee wind-up before the hit lands. Default 230. */
  windupMs?: number
  /** Extra melee reach added to the monster's size. Default 36. */
  reach?: number
  /** Two quick strikes per attack (fast attackers). */
  doubleStrike?: boolean
  /** Fires slow, visible projectiles and keeps its distance. */
  ranged?: { range: number; preferred: number; speed: number; windupMs: number; kind: ProjectileKind; radius: number }
  /** Heals nearby allies on a timer. */
  healAura?: { radius: number; pct: number; intervalMs: number }
}

export interface RiftDef {
  id: string
  name: string
  biome: string
  description: string
  /** Recommended hunter level. */
  recommendedLevel: number
  /** Map size in tiles. */
  width: number
  height: number
  monsterCount: number
  /** Boss monster id, if this Rift has a boss arena. */
  bossId?: string
  /** Monster ids that may spawn here with weights. */
  spawnTable: { monsterId: string; weight: number }[]
  /** Seconds until the Rift is fully unstable. */
  instabilitySeconds: number
  status: 'open' | 'locked'
  /** Seasonal maps use their own art, terrain and atmosphere. Forest Rifts leave this out. */
  theme?: SeasonTheme
}

export type SeasonTheme = 'spring' | 'summer' | 'autumn' | 'winter'

export interface Vec2 {
  x: number
  y: number
}

export interface Hunter {
  classId: HunterClassId
  level: number
  xp: number
}

/** Result of the most recent expedition, saved with the profile. */
export interface ExpeditionResult {
  id: string
  riftId: string
  /** `abandoned` means the page was closed or refreshed mid-expedition. */
  outcome: 'extracted' | 'dead' | 'abandoned'
  kills: number
  xp: number
  bossDefeated: boolean
  /** Loot value banked (extracted) or lost (dead or abandoned). */
  value: number
  /** Item stacks that did not fit in the Secure Inventory and were held as pending. */
  pendingStacks: number
  at: number
}

/** Extracted items that did not fit in the Secure Inventory. Held until claimed. */
export interface PendingItem {
  id: string
  itemId: string
  qty: number
  fromExpedition: string
  at: number
}

/** Where an owned Hero came from. Never a payment. */
export type HeroSource = 'starter' | 'dev-grant'

/**
 * One owned Hero. A player may own several Heroes of the same class; each has its own level,
 * XP, rarity and equipment. The Secure Inventory is shared.
 */
export interface HeroInstance {
  id: string
  classId: HunterClassId
  rarity: Rarity
  level: number
  xp: number
  equipment: Equipment
  acquiredAt: number
  source: HeroSource
}

export const SQUAD_SIZE = 4

export interface Profile {
  /** Save format. v1 saves (a single `hunter` and `equipment`) are migrated on load. */
  version: 2
  /** Hero Collection: every Hero the player owns. */
  heroes: HeroInstance[]
  /** Active squad as Hero ids. Slot 0 is the lead (the Hero played in a Rift), slots 1 to 3 are supports. */
  squad: (string | null)[]
  /** Secure Inventory: items banked by extracting. */
  stash: ItemStack[]
  stats: { runs: number; extractions: number; deaths: number; kills: number; bossKills: number }
  lastExpedition?: ExpeditionResult
  /** Extracted items waiting for Secure Inventory space. Persisted, claimed exactly once. */
  pending: PendingItem[]
  /** Ids of expeditions already settled, so a result can never be applied twice. */
  processedExpeditions: string[]
  /** Reward claim ids (reserved for the map reward system). */
  rewardClaims: string[]
  /** Per-map completion record. A completion is an extraction from that map, counted once per expedition. */
  mapProgress: Record<string, MapProgress>
  /** Local testing switches. Never set by normal play. */
  devFlags?: { unlockAllMaps?: boolean }
}

export interface MapProgress {
  completions: number
  bossDefeated: boolean
}
