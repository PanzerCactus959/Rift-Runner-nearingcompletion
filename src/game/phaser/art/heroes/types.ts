import type { HunterClassId } from '../../../types'

/** One cell of a hero sheet, in logical pixels. Every class uses the same cell and the same pivot. */
export const HERO_CELL = 32
/** Row just below the feet (the pivot), so a sprite placed at a position stands on it. */
export const HERO_FEET_Y = 30
export const HERO_ANCHOR_Y = HERO_FEET_Y / HERO_CELL

export type HeroFacing = 'down' | 'left' | 'right' | 'up'
export const HERO_FACINGS: readonly HeroFacing[] = ['down', 'left', 'right', 'up']

export type HeroState = 'idle' | 'walk' | 'attack' | 'skill' | 'hit' | 'death'
export const HERO_STATES: readonly HeroState[] = ['idle', 'walk', 'attack', 'skill', 'hit', 'death']

export const STATE_FRAMES: Record<HeroState, number> = { idle: 2, walk: 4, attack: 4, skill: 4, hit: 2, death: 5 }
export const STATE_FPS: Record<HeroState, number> = { idle: 2.5, walk: 9, attack: 16, skill: 12, hit: 12, death: 8 }
export const STATE_LOOPS: Record<HeroState, boolean> = { idle: true, walk: true, attack: false, skill: false, hit: false, death: false }

const STATE_OFFSET = (() => {
  const out = {} as Record<HeroState, number>
  let at = 0
  for (const s of HERO_STATES) {
    out[s] = at
    at += STATE_FRAMES[s]
  }
  return out
})()

export const HERO_FRAMES_PER_FACING = HERO_STATES.reduce((n, s) => n + STATE_FRAMES[s], 0)
export const HERO_FRAME_COUNT = HERO_FRAMES_PER_FACING * HERO_FACINGS.length

/** Index of a frame in a class sheet. Sheets are one row: facing-major, then state, then frame. */
export function heroFrameIndex(facing: HeroFacing, state: HeroState, k: number): number {
  return HERO_FACINGS.indexOf(facing) * HERO_FRAMES_PER_FACING + STATE_OFFSET[state] + k
}

export const HERO_CLASS_IDS: readonly HunterClassId[] = ['warrior', 'assassin', 'mage', 'ranger', 'guardian']

export const heroTextureKey = (classId: HunterClassId) => `hero-${classId}`
export const heroAnimKey = (classId: HunterClassId, state: HeroState, facing: HeroFacing) => `hero-${classId}-${state}-${facing}`

/** The three drawn views. Left is a pixel-exact mirror of right. */
export type View = 'front' | 'back' | 'side'
export const viewOf = (f: HeroFacing): View => (f === 'down' ? 'front' : f === 'up' ? 'back' : 'side')

export type ArmPose = 'rest' | 'raised' | 'swing' | 'low' | 'cast' | 'draw' | 'release' | 'guard'

export interface Pose {
  view: View
  bob: number
  liftL: number
  liftR: number
  stride: number
  lean: number
  sway: number
  arm: ArmPose
  /** Kneel depth in px (death), shortens the legs and lowers the torso. */
  crouch: number
  /** Skill effect frame 0..3, or -1 for none. */
  fx: number
}

export type Palette = Record<
  | 'armor' | 'armorHi' | 'armorLo' | 'metal' | 'metalHi' | 'metalLo' | 'trim' | 'trimLo'
  | 'cloth' | 'clothLo' | 'clothHi' | 'boot' | 'bootHi' | 'leather' | 'skin' | 'skinLo'
  | 'visor' | 'glint' | 'accent' | 'accentHi' | 'plume' | 'plumeLo' | 'blade' | 'bladeLo',
  string
>

export type HeadStyle = 'helm' | 'hood' | 'hat' | 'greathelm' | 'cowl'
export type TorsoStyle = 'plate' | 'leather' | 'robe' | 'tunic' | 'heavy'
export type BackStyle = 'cape' | 'cloak' | 'robe' | 'quiver' | 'tabard'
export type WeaponStyle = 'sword' | 'daggers' | 'staff' | 'bow' | 'mace'

export interface Look {
  id: HunterClassId
  pal: Palette
  head: HeadStyle
  torso: TorsoStyle
  back: BackStyle
  weapon: WeaponStyle
  /** Shield in the off-hand. */
  shield?: boolean
  /** Pauldron size: 0 none, 1 small, 2 big. */
  shoulders: 0 | 1 | 2
}
