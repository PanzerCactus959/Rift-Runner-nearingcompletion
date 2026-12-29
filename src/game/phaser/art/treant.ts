import { createRng, disc, line, outline, rect, type Ctx } from './draw'

/**
 * Ancient Treant boss sheet. 12 frames per variant, cell 64x72 logical px:
 * idle 0-1, walk 2-5, swing 6-8, slam 9-11. The enraged variant swaps in ember
 * eyes, cracked bark and autumn leaves for phase 2.
 */
export const TREANT_CELL = { w: 64, h: 72 }
export const TREANT_FRAMES = 12
export const TREANT_ANIMS = {
  idle: { start: 0, end: 1, frameRate: 2, repeat: -1 },
  walk: { start: 2, end: 5, frameRate: 6, repeat: -1 },
  swing: { start: 6, end: 8, frameRate: 4, repeat: 0 },
  slam: { start: 9, end: 11, frameRate: 3, repeat: 0 },
} as const

const BARK = { base: '#4a3326', hi: '#6b4a36', lo: '#2e2018', deep: '#1c130d', moss: '#35603f', mossHi: '#4a8052' }

interface Pose {
  bob: number
  liftL: number
  liftR: number
  sway: number
  /** Hand targets in cell coordinates. */
  left: [number, number]
  right: [number, number]
  crack: boolean
}

function poseFor(k: number): Pose {
  const pose: Pose = { bob: 0, liftL: 0, liftR: 0, sway: 0, left: [7, 50], right: [57, 50], crack: false }
  if (k < 2) {
    pose.bob = k
    pose.left = [7, 50 + k]
    pose.right = [57, 50 + k]
  } else if (k < 6) {
    const w = k - 2
    pose.bob = [1, 0, 1, 0][w]
    pose.liftL = w === 0 ? 2 : 0
    pose.liftR = w === 2 ? 2 : 0
    pose.sway = [-1, 0, 1, 0][w]
    pose.left = [7 + pose.sway * 2, 50 - (w === 2 ? 3 : 0)]
    pose.right = [57 + pose.sway * 2, 50 - (w === 0 ? 3 : 0)]
  } else if (k === 6) {
    pose.right = [60, 8]
    pose.left = [8, 44]
  } else if (k === 7) {
    pose.bob = 2
    pose.right = [16, 62]
    pose.left = [8, 44]
  } else if (k === 8) {
    pose.bob = 1
    pose.right = [50, 56]
    pose.left = [8, 48]
  } else if (k === 9) {
    pose.bob = -1
    pose.left = [8, 6]
    pose.right = [56, 6]
  } else if (k === 10) {
    pose.bob = 3
    pose.left = [14, 63]
    pose.right = [50, 63]
    pose.crack = true
  } else {
    pose.bob = 2
    pose.left = [12, 65]
    pose.right = [52, 65]
    pose.crack = true
  }
  return pose
}

function arm(ctx: Ctx, ox: number, from: [number, number], to: [number, number], enraged: boolean) {
  const [fx, fy] = [ox + from[0], from[1]]
  const [tx, ty] = [ox + to[0], to[1]]
  line(ctx, fx, fy, tx, ty, BARK.lo, 7)
  line(ctx, fx, fy - 1, tx, ty - 1, BARK.base, 5)
  line(ctx, fx - 1, fy - 2, tx - 1, ty - 2, BARK.hi, 1)
  // Root fingers.
  for (const [dx, dy] of [[-3, 3], [0, 4], [3, 3]]) line(ctx, tx + 1, ty + 1, tx + dx + 1, ty + dy + 1, BARK.lo, 2)
  rect(ctx, tx - 1, ty - 1, 4, 3, enraged ? '#5a3a24' : BARK.moss)
}

export function drawTreant(ctx: Ctx, ox: number, k: number, enraged: boolean) {
  const rng = createRng(77)
  const p = poseFor(k)
  const by = p.bob
  const glow = enraged ? '#ff5a3c' : '#ffd24a'
  const glowHi = enraged ? '#ffb38a' : '#fff0a8'

  // Ground cracks during the slam.
  if (p.crack) {
    for (const [x1, y1, x2, y2] of [[32, 68, 6, 70], [32, 68, 58, 70], [20, 69, 10, 66], [44, 69, 54, 66]]) {
      line(ctx, ox + x1, y1, ox + x2, y2, BARK.deep, 2)
    }
  }

  // Root legs.
  for (const [x, lift] of [
    [17, p.liftL],
    [36, p.liftR],
  ]) {
    rect(ctx, ox + x, 48, 11, 18 - lift, BARK.base)
    rect(ctx, ox + x, 48, 3, 18 - lift, BARK.hi)
    rect(ctx, ox + x + 8, 48, 3, 18 - lift, BARK.lo)
    for (const [dx, w] of [[-3, 5], [4, 5], [10, 5]]) rect(ctx, ox + x + dx, 64 - lift, w, 4, BARK.lo)
    rect(ctx, ox + x - 2, 64 - lift, 15, 1, BARK.deep)
  }

  // Trunk.
  rect(ctx, ox + 14, 18 + by, 36, 36, BARK.base)
  rect(ctx, ox + 14, 18 + by, 5, 36, BARK.hi)
  rect(ctx, ox + 44, 18 + by, 6, 36, BARK.lo)
  for (let i = 0; i < 9; i++) rect(ctx, ox + 18 + Math.floor(rng() * 26), 20 + by + Math.floor(rng() * 28), 1, 4 + Math.floor(rng() * 6), BARK.deep)
  rect(ctx, ox + 12, 22 + by, 6, 5, BARK.moss)
  rect(ctx, ox + 46, 22 + by, 6, 5, BARK.moss)
  rect(ctx, ox + 12, 22 + by, 6, 1, BARK.mossHi)
  rect(ctx, ox + 46, 22 + by, 6, 1, BARK.mossHi)
  if (enraged) for (const [x1, y1, x2, y2] of [[20, 42, 26, 52], [40, 38, 36, 50], [30, 46, 34, 54]]) line(ctx, ox + x1, y1 + by, ox + x2, y2 + by, '#ff7a3c', 1)

  // Face.
  rect(ctx, ox + 19, 24 + by, 26, 6, BARK.lo)
  rect(ctx, ox + 21, 27 + by, 8, 6, BARK.deep)
  rect(ctx, ox + 35, 27 + by, 8, 6, BARK.deep)
  rect(ctx, ox + 23, 28 + by, 4, 3, glow)
  rect(ctx, ox + 37, 28 + by, 4, 3, glow)
  rect(ctx, ox + 24, 28 + by, 2, 1, glowHi)
  rect(ctx, ox + 38, 28 + by, 2, 1, glowHi)
  rect(ctx, ox + 29, 30 + by, 6, 5, BARK.hi)
  rect(ctx, ox + 25, 37 + by, 14, 6, BARK.deep)
  for (let i = 0; i < 5; i++) rect(ctx, ox + 26 + i * 3, 37 + by, 2, 3, '#a89870')
  // Mossy beard.
  for (let i = 0; i < 8; i++) {
    const h = 4 + Math.floor(rng() * 8)
    rect(ctx, ox + 21 + i * 3, 42 + by, 3, h, i % 2 ? BARK.moss : BARK.mossHi)
  }
  // Chest runes.
  for (const [x, y] of [[26, 52], [32, 54], [38, 52]]) {
    rect(ctx, ox + x, y + by - 2, 2, 4, enraged ? '#ff7a3c' : '#8fd47f')
    rect(ctx, ox + x - 1, y + by, 4, 1, enraged ? '#ff7a3c' : '#8fd47f')
  }

  // Crown of leaves and antler branches.
  line(ctx, ox + 24, 18 + by, ox + 14, 5 + by, BARK.lo, 3)
  line(ctx, ox + 40, 18 + by, ox + 50, 5 + by, BARK.lo, 3)
  line(ctx, ox + 18, 11 + by, ox + 10, 8 + by, BARK.lo, 2)
  line(ctx, ox + 46, 11 + by, ox + 54, 8 + by, BARK.lo, 2)
  const leaf = enraged ? ['#4a1f14', '#7a2f18', '#a8431f'] : ['#13281f', '#1d4630', '#2f6044']
  for (const [x, y, r] of [[32, 10, 13], [18, 12, 8], [46, 12, 8], [32, 4, 8]]) disc(ctx, ox + x, y + by, r, leaf[0])
  for (const [x, y, r] of [[30, 9, 10], [17, 11, 5], [45, 11, 5]]) disc(ctx, ox + x, y + by, r, leaf[1])
  disc(ctx, ox + 27, 6 + by, 5, leaf[2])
  // Leaf clumps and bark flecks: fixed positions so every frame matches.
  const flecks = createRng(5)
  for (let i = 0; i < 46; i++) {
    const a = flecks() * Math.PI * 2
    const d = Math.sqrt(flecks()) * 13
    rect(ctx, ox + 32 + Math.cos(a) * d * 1.15, 9 + by + Math.sin(a) * d * 0.8, 2, 2, leaf[i % 3])
  }
  for (let i = 0; i < 26; i++) rect(ctx, ox + 16 + Math.floor(flecks() * 31), 20 + by + Math.floor(flecks() * 30), 1, 2, i % 2 ? BARK.hi : BARK.lo)

  // Arms last so they read in front.
  arm(ctx, ox, [15, 26 + by], p.left, enraged)
  arm(ctx, ox, [49, 26 + by], p.right, enraged)
}

export function drawTreantSheet(ctx: Ctx, enraged: boolean) {
  for (let k = 0; k < TREANT_FRAMES; k++) {
    const x = k * TREANT_CELL.w
    drawTreant(ctx, x, k, enraged)
    outline(ctx, x, 0, TREANT_CELL.w, TREANT_CELL.h)
  }
}
