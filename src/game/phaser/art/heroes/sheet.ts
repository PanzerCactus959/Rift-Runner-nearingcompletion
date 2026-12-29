import { outline, type Ctx } from '../draw'
import { HERO_LOOKS } from './classes'
import { drawHeroBody } from './rig'
import {
  HERO_CELL, HERO_FACINGS, HERO_FRAME_COUNT, HERO_FRAMES_PER_FACING, HERO_STATES, STATE_FRAMES,
  heroFrameIndex, viewOf, type ArmPose, type HeroFacing, type HeroState, type Look, type Pose, type View,
} from './types'
import type { HunterClassId } from '../../../types'

/** Left edge of the body grid inside a cell, and the row of the head top at rest. */
const BODY_X = 4
const BODY_Y = 8
/** Row of the lowest boot pixel, i.e. the ground line. */
const GROUND_ROW = 29

const ATTACK_ARMS: Record<Look['weapon'], ArmPose[]> = {
  sword: ['raised', 'swing', 'swing', 'low'],
  mace: ['raised', 'swing', 'swing', 'low'],
  daggers: ['raised', 'swing', 'swing', 'low'],
  staff: ['raised', 'swing', 'swing', 'rest'],
  bow: ['raised', 'draw', 'release', 'rest'],
}

const SKILL_ARMS: Record<Look['id'], ArmPose[]> = {
  warrior: ['low', 'swing', 'swing', 'raised'],
  assassin: ['cast', 'swing', 'swing', 'low'],
  mage: ['raised', 'cast', 'cast', 'cast'],
  ranger: ['draw', 'release', 'release', 'release'],
  guardian: ['guard', 'guard', 'guard', 'guard'],
}

function basePose(view: View): Pose {
  return { view, bob: 0, liftL: 0, liftR: 0, stride: 0, lean: 0, sway: 0, arm: 'rest', crouch: 0, fx: -1 }
}

/** Pose for frame `k` of `state`. Pure data, so tests can check every frame without drawing. */
export function poseFor(look: Look, view: View, state: HeroState, k: number): Pose {
  const p = basePose(view)
  const side = view === 'side'
  switch (state) {
    case 'idle':
      p.bob = k
      p.sway = k === 0 ? 0 : 1
      break
    case 'walk': {
      p.bob = [1, 0, 1, 0][k]
      p.sway = [-1, 0, 1, 0][k]
      if (side) {
        p.stride = [2, 0, -2, 0][k]
        p.liftL = k === 1 ? 1 : 0
        p.liftR = k === 3 ? 1 : 0
      } else {
        p.liftL = [1, 0, 0, 0][k]
        p.liftR = [0, 0, 1, 0][k]
      }
      break
    }
    case 'attack':
      p.arm = ATTACK_ARMS[look.weapon][k]
      p.bob = [0, 0, 1, 1][k]
      p.lean = side ? [-1, 1, 2, 1][k] : 0
      p.sway = [1, -1, -1, 0][k]
      break
    case 'skill':
      p.arm = SKILL_ARMS[look.id][k]
      p.fx = k
      p.bob = [1, 0, 0, 0][k]
      p.crouch = k === 0 && look.id !== 'mage' && look.id !== 'ranger' ? 1 : 0
      p.lean = side ? (look.id === 'assassin' ? [1, 3, 3, 1][k] : [-2, 2, 2, 0][k]) : 0
      p.sway = [1, -1, -1, 0][k]
      break
    case 'hit':
      p.arm = 'low'
      p.bob = k === 0 ? 2 : 1
      p.lean = side ? (k === 0 ? -3 : -1) : 0
      p.sway = k === 0 ? 2 : 1
      break
    case 'death':
      p.arm = k < 3 ? 'low' : 'rest'
      p.bob = [2, 1, 1, 0, 1][k]
      p.crouch = [0, 2, 3, 0, 0][k]
      p.lean = side ? [-3, -2, -3, 0, 0][k] : 0
      p.sway = [2, 1, 0, 0, 1][k]
      break
  }
  return p
}

function readCell(ctx: Ctx, x0: number) {
  return ctx.getImageData(x0, 0, HERO_CELL, HERO_CELL)
}

/** Whitens opaque pixels, used for the instant of a hit. */
function flash(ctx: Ctx, x0: number, amount: number) {
  const img = readCell(ctx, x0)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue
    d[i] = d[i] + (255 - d[i]) * amount
    d[i + 1] = d[i + 1] + (255 - d[i + 1]) * amount
    d[i + 2] = d[i + 2] + (255 - d[i + 2]) * amount
  }
  ctx.putImageData(img, x0, 0)
}

/** Mirrors a cell left to right in place. Pixel exact. */
function mirror(ctx: Ctx, x0: number) {
  const src = readCell(ctx, x0)
  const out = ctx.createImageData(HERO_CELL, HERO_CELL)
  for (let y = 0; y < HERO_CELL; y++) {
    for (let x = 0; x < HERO_CELL; x++) {
      const a = (y * HERO_CELL + x) * 4
      const b = (y * HERO_CELL + (HERO_CELL - 1 - x)) * 4
      out.data[b] = src.data[a]
      out.data[b + 1] = src.data[a + 1]
      out.data[b + 2] = src.data[a + 2]
      out.data[b + 3] = src.data[a + 3]
    }
  }
  ctx.putImageData(out, x0, 0)
}

/** Turns the standing frame 90 degrees clockwise and lays it on the ground line, centred. */
function lieDown(ctx: Ctx, x0: number) {
  const src = readCell(ctx, x0)
  const out = ctx.createImageData(HERO_CELL, HERO_CELL)
  let minX = HERO_CELL
  let maxX = 0
  let maxY = 0
  const pts: [number, number, number][] = []
  for (let y = 0; y < HERO_CELL; y++) {
    for (let x = 0; x < HERO_CELL; x++) {
      if (src.data[(y * HERO_CELL + x) * 4 + 3] === 0) continue
      const nx = HERO_CELL - 1 - y
      const ny = x
      pts.push([nx, ny, (y * HERO_CELL + x) * 4])
      minX = Math.min(minX, nx)
      maxX = Math.max(maxX, nx)
      maxY = Math.max(maxY, ny)
    }
  }
  const dy = GROUND_ROW + 1 - maxY
  const dx = Math.round((HERO_CELL - (maxX - minX + 1)) / 2) - minX
  for (const [nx, ny, i] of pts) {
    const tx = nx + dx
    const ty = ny + dy
    if (tx < 0 || ty < 0 || tx >= HERO_CELL || ty >= HERO_CELL) continue
    const o = (ty * HERO_CELL + tx) * 4
    out.data[o] = src.data[i]
    out.data[o + 1] = src.data[i + 1]
    out.data[o + 2] = src.data[i + 2]
    out.data[o + 3] = src.data[i + 3]
  }
  ctx.putImageData(out, x0, 0)
}

/** Draws one frame into the cell at `x0`, with outline, flash, fall and mirror applied. */
export function drawHeroFrame(ctx: Ctx, x0: number, classId: HunterClassId, facing: HeroFacing, state: HeroState, k: number) {
  const look = HERO_LOOKS[classId]
  // A body lying on the ground is always drawn from the side, so it is slim whatever way it faced.
  const lying = state === 'death' && k >= 3
  const view = lying ? 'side' : viewOf(facing)
  const pose = poseFor(look, view, state, k)
  drawHeroBody(ctx, x0 + BODY_X, BODY_Y, look, pose)
  // Anything sunk below the ground line (hems, skirts of a crouching body) is cut off.
  ctx.clearRect(x0, GROUND_ROW + 1, HERO_CELL, HERO_CELL - GROUND_ROW - 1)
  outline(ctx, x0, 0, HERO_CELL, HERO_CELL)
  if ((state === 'hit' && k === 0) || (state === 'death' && k === 0)) flash(ctx, x0, 0.4)
  if (lying) lieDown(ctx, x0)
  // Left, and up when lying (it falls the other way), are mirrors of the right-facing drawing.
  if (facing === 'left' || (lying && facing === 'up')) mirror(ctx, x0)
}

/** Draws the whole sheet for a class: one row, `HERO_FRAME_COUNT` cells, facing-major. */
export function drawHeroSheet(ctx: Ctx, classId: HunterClassId) {
  ctx.imageSmoothingEnabled = false
  for (const facing of HERO_FACINGS) {
    for (const state of HERO_STATES) {
      for (let k = 0; k < STATE_FRAMES[state]; k++) {
        drawHeroFrame(ctx, heroFrameIndex(facing, state, k) * HERO_CELL, classId, facing, state, k)
      }
    }
  }
}

export { HERO_FRAME_COUNT, HERO_FRAMES_PER_FACING }
