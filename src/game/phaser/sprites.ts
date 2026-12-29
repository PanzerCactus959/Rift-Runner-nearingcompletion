import * as Phaser from 'phaser'
import type { RiftMap } from '../systems/map'
import { createRng, disc, ellipse, rect, type Ctx } from './art/draw'
import { LT, drawGround } from './art/ground'
import { drawHeroSheet } from './art/heroes/sheet'
import {
  HERO_CELL, HERO_FACINGS, HERO_FRAME_COUNT, HERO_STATES, STATE_FPS, STATE_FRAMES, STATE_LOOPS,
  heroAnimKey, heroFrameIndex, heroTextureKey,
} from './art/heroes/types'
import type { HunterClassId } from '../types'
import { MOB_ANIMS, MOB_ART, MOB_FRAMES, drawMobSheet } from './art/monsters'
import { ITEM_ART_IDS, ITEM_CELL, drawItem } from './art/items'
import { OBJECT_ART, drawObjectSheet, type ObjectArt } from './art/objects'
import { SEASON_MOB_ART } from './art/seasons/monsters'
import { SEASON_OBJECT_ART } from './art/seasons'
import { SEASON_BY_ID } from '../data/seasons'
import { getMonster } from '../data/monsters'
import type { SeasonTheme } from '../types'
import { TREANT_ANIMS, TREANT_CELL, TREANT_FRAMES, drawTreantSheet } from './art/treant'

/** Every sprite is authored at 1x and displayed at this scale, so the whole game shares one pixel size. */
export const PX = 2
/** Texture key of an item's baked artwork. */
export const itemTextureKey = (itemId: string) => `item-${itemId}`

export { HERO_ANCHOR_Y } from './art/heroes/types'

/** Treant sheets: normal and the phase 2 enraged look. */
export const BOSS_KEYS = ['boss-treant', 'boss-treant-enraged'] as const

export const ART_BY_KEY = new Map<string, ObjectArt>([...OBJECT_ART, ...SEASON_OBJECT_ART].map((a) => [a.key, a]))

/** Forest and seasonal monster art, for lookups by sprite key. */
export const ALL_MOB_ART = [...MOB_ART, ...SEASON_MOB_ART]

function bakeSheet(
  scene: Phaser.Scene,
  key: string,
  cellW: number,
  cellH: number,
  frames: number,
  draw: (ctx: Ctx) => void,
) {
  const tex = scene.textures.createCanvas(key, cellW * frames, cellH)
  if (!tex) return
  draw(tex.getContext())
  tex.refresh()
  if (frames > 1) for (let i = 0; i < frames; i++) tex.add(i, 0, i * cellW, 0, cellW, cellH)
}

function bakeFx(scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: Ctx) => void) {
  bakeSheet(scene, key, w, h, 1, draw)
}

const range = (key: string, start: number, end: number) =>
  Array.from({ length: end - start + 1 }, (_, i) => ({ key, frame: start + i }))

function createAnimations(scene: Phaser.Scene) {
  const anims = scene.anims
  for (const art of MOB_ART) {
    for (const [name, a] of Object.entries(MOB_ANIMS)) {
      anims.create({ key: `${art.key}-${name}`, frames: range(art.key, a.start, a.end), frameRate: a.frameRate, repeat: a.repeat })
    }
  }
  anims.create({ key: 'portal-spin', frames: range('portal-vortex', 0, 5), frameRate: 10, repeat: -1 })
  anims.create({ key: 'brazier-burn', frames: range('brazier', 0, 2), frameRate: 7, repeat: -1 })
  anims.create({ key: 'campfire-burn', frames: range('campfire', 0, 2), frameRate: 7, repeat: -1 })
  anims.create({ key: 'root-spike-erupt', frames: range('root-spike', 0, 3), frameRate: 16, repeat: 0 })
  for (const key of BOSS_KEYS) {
    for (const [name, a] of Object.entries(TREANT_ANIMS)) {
      anims.create({ key: `${key}-${name}`, frames: range(key, a.start, a.end), frameRate: a.frameRate, repeat: a.repeat })
    }
  }
}

/**
 * Bakes one class's sheet (4 facings x 6 states) and creates its animations. Called for the
 * playable Warrior at startup and on demand for the other classes, so unused sheets cost nothing.
 */
export function bakeHeroClass(scene: Phaser.Scene, classId: HunterClassId) {
  const key = heroTextureKey(classId)
  if (scene.textures.exists(key)) return
  bakeSheet(scene, key, HERO_CELL, HERO_CELL, HERO_FRAME_COUNT, (ctx) => drawHeroSheet(ctx, classId))
  for (const facing of HERO_FACINGS) {
    for (const state of HERO_STATES) {
      const start = heroFrameIndex(facing, state, 0)
      scene.anims.create({
        key: heroAnimKey(classId, state, facing),
        frames: range(key, start, start + STATE_FRAMES[state] - 1),
        frameRate: STATE_FPS[state],
        repeat: STATE_LOOPS[state] ? -1 : 0,
      })
    }
  }
}


/** Enemy projectile textures, one per kind. Small glowing shapes with a dark outline. */
const PROJECTILES: Record<string, (ctx: Ctx) => void> = {
  'proj-petal': (ctx) => {
    ellipse(ctx, 8, 8, 5, 3, '#a8307a')
    ellipse(ctx, 8, 8, 4, 2, '#f088b0')
    rect(ctx, 6, 7, 3, 1, '#ffe0f0')
  },
  'proj-fire': (ctx) => {
    ellipse(ctx, 8, 8, 5, 4, '#b0381c')
    ellipse(ctx, 8, 8, 4, 3, '#f2742c')
    ellipse(ctx, 8, 8, 2, 2, '#ffd98a')
  },
  'proj-curse': (ctx) => {
    disc(ctx, 8, 8, 5, '#3a1a5a')
    disc(ctx, 8, 8, 4, '#7a3ac0')
    disc(ctx, 8, 8, 2, '#0e0620')
    rect(ctx, 6, 6, 2, 2, '#e0c8ff')
  },
  'proj-frost': (ctx) => {
    for (let i = 0; i < 6; i++) rect(ctx, 8 - Math.abs(i - 3) * 1 - 1, 3 + i * 2 - 1, 3 + Math.abs(i - 3) * 0, 2, '#62d4de')
    rect(ctx, 6, 5, 4, 6, '#9ad4f0')
    rect(ctx, 7, 3, 2, 10, '#dcfbff')
    rect(ctx, 4, 7, 8, 2, '#62d4de')
  },
}

const bakedThemes = new WeakMap<Phaser.Game, Set<SeasonTheme>>()

/** Bakes one season's world art, monster sheets and animations. Done on first use, so Forest play never pays for it. */
export function bakeSeasonTheme(scene: Phaser.Scene, theme: SeasonTheme) {
  const done = bakedThemes.get(scene.game) ?? new Set<SeasonTheme>()
  bakedThemes.set(scene.game, done)
  if (done.has(theme)) return
  done.add(theme)
  for (const art of SEASON_OBJECT_ART.filter((a) => a.key.startsWith(`${theme}-`))) {
    if (!scene.textures.exists(art.key)) bakeSheet(scene, art.key, art.w, art.h, art.frames, (ctx) => drawObjectSheet(ctx, art))
  }
  const def = [...SEASON_BY_ID.values()].find((m) => m.theme === theme)
  for (const id of def?.monsters ?? []) {
    const art = SEASON_MOB_ART.find((a) => a.key === getMonster(id).spriteKey)
    if (!art || scene.textures.exists(art.key)) continue
    bakeSheet(scene, art.key, art.cellW, art.cellH, MOB_FRAMES, (ctx) => drawMobSheet(ctx, art))
    for (const [name, a] of Object.entries(MOB_ANIMS)) {
      scene.anims.create({ key: `${art.key}-${name}`, frames: range(art.key, a.start, a.end), frameRate: a.frameRate, repeat: a.repeat })
    }
  }
  for (const [key, draw] of Object.entries(PROJECTILES)) if (!scene.textures.exists(key)) bakeFx(scene, key, 16, 16, draw)
}

/** Bakes every texture and animation once per game. Safe to call on every scene start. */
export function bakeTextures(scene: Phaser.Scene) {
  if (scene.textures.exists(heroTextureKey('warrior'))) return

  bakeHeroClass(scene, 'warrior')
  for (const art of MOB_ART) bakeSheet(scene, art.key, art.cellW, art.cellH, MOB_FRAMES, (ctx) => drawMobSheet(ctx, art))
  BOSS_KEYS.forEach((key) =>
    bakeSheet(scene, key, TREANT_CELL.w, TREANT_CELL.h, TREANT_FRAMES, (ctx) => drawTreantSheet(ctx, key === 'boss-treant-enraged')),
  )
  for (const art of OBJECT_ART) bakeSheet(scene, art.key, art.w, art.h, art.frames, (ctx) => drawObjectSheet(ctx, art))
  // The same item artwork the inventory uses, for loot on the ground.
  for (const id of ITEM_ART_IDS) bakeSheet(scene, itemTextureKey(id), ITEM_CELL, ITEM_CELL, 1, (ctx) => drawItem(ctx, 0, id))

  bakeFx(scene, 'blocker', 32, 32, () => {})

  bakeFx(scene, 'spark', 6, 6, (ctx) => {
    disc(ctx, 3, 3, 2, 'rgba(255,255,255,0.35)')
    rect(ctx, 2, 2, 2, 2, '#ffffff')
  })

  bakeFx(scene, 'glow', 64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    g.addColorStop(0, 'rgba(255,255,255,0.95)')
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })

  bakeFx(scene, 'vignette', 256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 70, 128, 128, 200)
    g.addColorStop(0, 'rgba(3,5,10,0)')
    g.addColorStop(1, 'rgba(3,5,10,0.85)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 256, 256)
  })

  // Crescent sword slash, drawn facing right with its pivot at the left edge.
  bakeFx(scene, 'slash', 72, 96, (ctx) => {
    const cx = 6
    const cy = 48
    for (let a = -62; a <= 62; a += 1.5) {
      const rad = (a * Math.PI) / 180
      const taper = Math.cos((a / 62) * (Math.PI / 2))
      const thick = Math.max(1, Math.round(9 * taper))
      for (let t = 0; t < thick; t++) {
        const r = 58 - t
        ctx.fillStyle = t === 0 ? '#ffffff' : t < thick / 2 ? '#cfe6ff' : '#7fa8d8'
        ctx.fillRect(Math.round(cx + Math.cos(rad) * r), Math.round(cy + Math.sin(rad) * r), 2, 2)
      }
    }
  })

  createAnimations(scene)
}

/** Bakes the whole ground layer for a map into one texture. Replaces any previous map's ground. */
export function bakeGroundTexture(scene: Phaser.Scene, map: RiftMap): string {
  const key = 'ground-layer'
  if (scene.textures.exists(key)) scene.textures.remove(key)
  const tex = scene.textures.createCanvas(key, map.width * LT, map.height * LT)
  if (tex) {
    drawGround(tex.getContext(), map)
    tex.refresh()
  }
  return key
}

/** Deterministic star-ish scatter for fireflies, kept here so scene code stays readable. */
export function scatter(seed: number, count: number, w: number, h: number) {
  const rng = createRng(seed)
  return Array.from({ length: count }, () => ({ x: rng() * w, y: rng() * h }))
}
