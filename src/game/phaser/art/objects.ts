import { createRng, disc, ellipse, line, outline, rect, speckle, type Ctx } from './draw'

/** A static world sprite baked from code. All sizes are logical px (drawn 2x in game). */
export interface ObjectArt {
  key: string
  w: number
  h: number
  frames: number
  /** Row where the object touches the ground (sprite origin y = baseY / h). */
  baseY: number
  outline: boolean
  draw: (ctx: Ctx, ox: number, frame: number) => void
}

const STONE = { lo: '#2a3144', mid: '#3a4258', hi: '#566079', top: '#6b7690', lit: '#8e9ab4', mortar: '#1e2434', moss: '#35553a' }

function tri(ctx: Ctx, cx: number, top: number, h: number, halfW: number, color: string) {
  for (let i = 0; i < h; i++) {
    const hw = Math.round((i / Math.max(1, h - 1)) * halfW)
    rect(ctx, cx - hw, top + i, hw * 2 + 1, 1, color)
  }
}

// ---------------------------------------------------------------- Trees

function oak(ctx: Ctx, ox: number, variant: number) {
  const rng = createRng(11 + variant)
  rect(ctx, ox + 15, 28, 7, 13, '#4a3326')
  rect(ctx, ox + 15, 28, 2, 13, '#6b4a36')
  rect(ctx, ox + 20, 28, 2, 13, '#2e2018')
  rect(ctx, ox + 13, 38, 11, 3, '#4a3326')
  rect(ctx, ox + 12, 40, 3, 2, '#2e2018')
  rect(ctx, ox + 22, 40, 3, 2, '#2e2018')
  for (const [x, y, r] of [
    [18, 16, 14],
    [9, 22, 9],
    [27, 22, 9],
    [18, 9, 10],
  ]) disc(ctx, ox + x, y, r, '#13281f')
  for (const [x, y, r] of [
    [16, 14, 11],
    [8, 21, 7],
    [26, 21, 7],
  ]) disc(ctx, ox + x, y, r, '#183327')
  disc(ctx, ox + 14, 10, 7, '#21432f')
  disc(ctx, ox + 7, 19, 4, '#21432f')
  disc(ctx, ox + 11, 7, 3, '#2f5c3f')
  ellipse(ctx, ox + 18, 29, 11, 2, '#0d1a14')
  speckle(ctx, ox, 0, 36, 44, rng, ['#13281f', '#183327', '#21432f'], ['#1b3a2a', '#0f2018', '#295238', '#244a33'], 0.38)
}

function pine(ctx: Ctx, ox: number) {
  const rng = createRng(31)
  rect(ctx, ox + 13, 44, 4, 7, '#4a3326')
  rect(ctx, ox + 13, 44, 1, 7, '#6b4a36')
  const tiers: [number, number, number][] = [
    [2, 17, 7],
    [11, 18, 10],
    [22, 19, 12],
    [33, 17, 14],
  ]
  for (const [top, h, hw] of tiers) {
    tri(ctx, ox + 15, top, h, hw, '#10241c')
    for (let i = 0; i < h; i++) {
      const w = Math.round((i / (h - 1)) * hw)
      rect(ctx, ox + 15 - w, top + i, Math.ceil(w * 0.7) + 1, 1, '#1a3a2a')
    }
    rect(ctx, ox + 15 - hw, top + h - 1, hw * 2 + 1, 1, '#0a1812')
  }
  speckle(ctx, ox, 0, 30, 52, rng, ['#10241c', '#1a3a2a'], ['#0a1812', '#245038', '#163226'], 0.3)
}

function deadTree(ctx: Ctx, ox: number) {
  const rng = createRng(47)
  const bark = '#3d3430'
  const hi = '#5a4d44'
  line(ctx, ox + 15, 43, ox + 16, 24, bark, 4)
  line(ctx, ox + 16, 24, ox + 12, 12, bark, 3)
  line(ctx, ox + 12, 16, ox + 5, 10, bark, 2)
  line(ctx, ox + 15, 20, ox + 24, 12, bark, 2)
  line(ctx, ox + 24, 12, ox + 27, 6, bark, 2)
  line(ctx, ox + 12, 12, ox + 11, 4, bark, 2)
  line(ctx, ox + 15, 42, ox + 15, 25, hi, 1)
  line(ctx, ox + 15, 24, ox + 11, 12, hi, 1)
  rect(ctx, ox + 11, 40, 9, 3, bark)
  rect(ctx, ox + 9, 42, 3, 1, bark)
  rect(ctx, ox + 19, 42, 3, 1, bark)
  disc(ctx, ox + 5, 10, 3, '#2a3a22')
  disc(ctx, ox + 27, 6, 3, '#4a3a22')
  disc(ctx, ox + 11, 4, 2, '#2a3a22')
  speckle(ctx, ox, 0, 32, 44, rng, ['#3d3430'], ['#2e2622', '#4a403a'], 0.3)
}

function ancient(ctx: Ctx, ox: number) {
  const rng = createRng(63)
  const bark = '#3b2a22'
  rect(ctx, ox + 18, 30, 13, 24, bark)
  rect(ctx, ox + 18, 30, 3, 24, '#5a4034')
  rect(ctx, ox + 28, 30, 3, 24, '#241912')
  for (const [x1, x2] of [
    [18, 8],
    [31, 41],
    [20, 13],
    [29, 36],
  ]) line(ctx, ox + x1, 48, ox + x2, 54, bark, 3)
  for (const [x, y, r] of [
    [24, 18, 20],
    [10, 26, 11],
    [38, 26, 11],
    [24, 9, 12],
  ]) disc(ctx, ox + x, y, r, '#102a26')
  for (const [x, y, r] of [
    [22, 16, 15],
    [9, 25, 8],
    [37, 25, 8],
  ]) disc(ctx, ox + x, y, r, '#15403a')
  disc(ctx, ox + 18, 11, 9, '#1d5a50')
  disc(ctx, ox + 8, 22, 4, '#1d5a50')
  ellipse(ctx, ox + 24, 31, 14, 2, '#0a1a18')
  speckle(ctx, ox, 0, 48, 56, rng, ['#102a26', '#15403a', '#1d5a50'], ['#0c211f', '#1a4e46', '#246b5e'], 0.35)
  for (let i = 0; i < 9; i++) rect(ctx, ox + 8 + Math.floor(rng() * 32), 8 + Math.floor(rng() * 24), 1, 1, '#7ff0de')
}

// ---------------------------------------------------------------- Bushes and rocks

function bush(ctx: Ctx, ox: number, v: number) {
  const rng = createRng(70 + v)
  const [dark, mid, hi] = v === 2 ? ['#241d33', '#342a4a', '#4a3d66'] : ['#173222', '#1f4430', '#2f6044']
  for (const [x, y, r] of [
    [7, 9, 5],
    [12, 8, 6],
    [16, 10, 5],
  ]) disc(ctx, ox + x, y, r, dark)
  disc(ctx, ox + 10, 7, 5, mid)
  disc(ctx, ox + 15, 9, 3, mid)
  disc(ctx, ox + 8, 6, 3, hi)
  speckle(ctx, ox, 0, 22, 16, rng, [dark, mid], [hi, dark], 0.3)
  if (v === 1) for (const [x, y] of [[6, 9], [11, 6], [15, 10], [9, 11], [13, 8]]) rect(ctx, ox + x, y, 1, 1, '#c8493f')
  if (v === 2) for (const [x, y] of [[5, 6], [12, 3], [17, 8]]) line(ctx, ox + x, y, ox + x - 1, y - 2, '#8a7aa8')
}

function rock(ctx: Ctx, ox: number, v: number) {
  const rng = createRng(90 + v)
  const [lo, mid, hi] = [STONE.mid, STONE.hi, '#8e9ab4']
  if (v === 0) {
    ellipse(ctx, ox + 8, 8, 6, 3, lo)
    ellipse(ctx, ox + 7, 6, 5, 3, mid)
    ellipse(ctx, ox + 6, 5, 3, 1, hi)
  } else if (v === 1) {
    ellipse(ctx, ox + 12, 12, 10, 5, lo)
    ellipse(ctx, ox + 11, 9, 9, 6, mid)
    ellipse(ctx, ox + 8, 6, 5, 3, hi)
    line(ctx, ox + 13, 5, ox + 15, 11, STONE.lo)
  } else {
    ellipse(ctx, ox + 17, 20, 15, 8, lo)
    ellipse(ctx, ox + 16, 13, 14, 10, mid)
    ellipse(ctx, ox + 12, 8, 8, 5, hi)
    line(ctx, ox + 20, 6, ox + 24, 18, STONE.lo)
    line(ctx, ox + 9, 14, ox + 13, 22, STONE.lo)
    ellipse(ctx, ox + 21, 5, 7, 2, STONE.moss)
    ellipse(ctx, ox + 8, 14, 3, 2, STONE.moss)
  }
  speckle(ctx, ox, 0, 34, 28, rng, [lo, mid], [STONE.lo, hi, lo], 0.22)
}

// ---------------------------------------------------------------- Ruins

function wall(ctx: Ctx, ox: number, broken: boolean) {
  const rng = createRng(broken ? 120 : 110)
  for (let c = 0; c < 16; c++) {
    const topY = broken ? 8 + Math.floor(rng() * 7) : 5
    rect(ctx, ox + c, topY + 4, 1, 25 - (topY + 4), STONE.mid)
    rect(ctx, ox + c, topY, 1, 4, STONE.top)
    rect(ctx, ox + c, topY, 1, 1, STONE.lit)
  }
  for (const y of [12, 16, 20]) {
    rect(ctx, ox, y, 16, 1, STONE.mortar)
    for (let x = (y / 4) % 2 ? 3 : 8; x < 16; x += 8) rect(ctx, ox + x, y - 3, 1, 3, STONE.mortar)
  }
  rect(ctx, ox, 22, 16, 3, STONE.lo)
  rect(ctx, ox, 25, 16, 2, '#161b28')
  for (let i = 0; i < 3; i++) rect(ctx, ox + Math.floor(rng() * 12), broken ? 12 : 6, 3, 1, STONE.moss)
  speckle(ctx, ox, 0, 16, 28, rng, [STONE.mid], [STONE.lo, STONE.hi], 0.18)
}

function pillar(ctx: Ctx, ox: number, broken: boolean) {
  const rng = createRng(broken ? 140 : 130)
  const top = broken ? 12 : 4
  rect(ctx, ox + 2, top + 4, 10, 30 - top - 4, STONE.mid)
  rect(ctx, ox + 2, top + 4, 3, 30 - top - 4, STONE.hi)
  rect(ctx, ox + 9, top + 4, 3, 30 - top - 4, STONE.lo)
  if (broken) {
    for (let c = 2; c < 12; c++) rect(ctx, ox + c, top + Math.floor(rng() * 5), 1, 5, STONE.top)
  } else {
    rect(ctx, ox + 1, top, 12, 4, STONE.top)
    rect(ctx, ox + 1, top, 12, 1, STONE.lit)
  }
  rect(ctx, ox + 1, 30, 12, 4, STONE.hi)
  rect(ctx, ox + 1, 33, 12, 2, '#161b28')
  rect(ctx, ox + 4, top + 12, 1, 5, STONE.lo)
  rect(ctx, ox + 3, 26, 3, 1, STONE.moss)
  speckle(ctx, ox, 0, 14, 38, rng, [STONE.mid, STONE.hi], [STONE.lo, STONE.top], 0.14)
}

function rubble(ctx: Ctx, ox: number) {
  const rng = createRng(150)
  for (let i = 0; i < 7; i++) {
    const x = 1 + Math.floor(rng() * 12)
    const y = 3 + Math.floor(rng() * 4)
    rect(ctx, ox + x, y, 3 + Math.floor(rng() * 2), 3, STONE.hi)
    rect(ctx, ox + x, y, 3, 1, STONE.top)
    rect(ctx, ox + x, y + 2, 3, 1, STONE.lo)
  }
}

function grave(ctx: Ctx, ox: number, v: number) {
  if (v === 0) {
    rect(ctx, ox + 2, 5, 8, 11, STONE.hi)
    rect(ctx, ox + 3, 3, 6, 2, STONE.hi)
    rect(ctx, ox + 4, 2, 4, 1, STONE.top)
    rect(ctx, ox + 2, 5, 2, 11, STONE.top)
    rect(ctx, ox + 8, 5, 2, 11, STONE.mid)
    rect(ctx, ox + 5, 6, 2, 4, STONE.lo)
  } else {
    rect(ctx, ox + 5, 1, 3, 15, STONE.hi)
    rect(ctx, ox + 2, 4, 9, 3, STONE.hi)
    rect(ctx, ox + 5, 1, 1, 15, STONE.top)
    rect(ctx, ox + 2, 4, 9, 1, STONE.top)
  }
  rect(ctx, ox + 1, 14, 10, 3, STONE.moss)
  rect(ctx, ox + 1, 16, 10, 1, '#161b28')
}

// ---------------------------------------------------------------- Props

function brazier(ctx: Ctx, ox: number, f: number) {
  rect(ctx, ox + 6, 13, 2, 7, '#3a4258')
  rect(ctx, ox + 3, 19, 8, 2, '#566079')
  rect(ctx, ox + 2, 10, 10, 4, '#4c566e')
  rect(ctx, ox + 2, 10, 10, 1, '#8e9ab4')
  rect(ctx, ox + 3, 10, 8, 2, '#1a1410')
  const sway = [0, 1, -1][f % 3]
  const h = [7, 8, 6][f % 3]
  rect(ctx, ox + 4 + sway, 10 - h + 3, 6, h - 1, '#d2561f')
  rect(ctx, ox + 5 + sway, 10 - h + 1, 4, h, '#f2a03a')
  rect(ctx, ox + 6 + sway, 10 - h + 3, 2, h - 2, '#ffe08a')
  rect(ctx, ox + 6 + sway * 2, 10 - h - 1, 1, 2, '#f2a03a')
}

function obelisk(ctx: Ctx, ox: number) {
  for (let y = 6; y < 35; y++) {
    const half = 3 + Math.round(((y - 6) / 29) * 2)
    rect(ctx, ox + 7 - half, y, half * 2, 1, STONE.lo)
    rect(ctx, ox + 7 - half, y, 2, 1, STONE.mid)
  }
  tri(ctx, ox + 7, 0, 7, 3, STONE.mid)
  rect(ctx, ox + 1, 34, 12, 4, STONE.hi)
  rect(ctx, ox + 1, 37, 12, 2, '#161b28')
  for (const y of [10, 15, 20, 25, 30]) {
    rect(ctx, ox + 6, y, 2, 1, '#7ff0de')
    rect(ctx, ox + 5 + (y % 10 === 0 ? 0 : 3), y + 2, 1, 1, '#7ff0de')
  }
}

function stump(ctx: Ctx, ox: number) {
  rect(ctx, ox + 2, 5, 10, 6, '#4a3326')
  rect(ctx, ox + 2, 5, 3, 6, '#6b4a36')
  rect(ctx, ox + 1, 10, 12, 2, '#2e2018')
  ellipse(ctx, ox + 7, 5, 5, 2, '#7a5a3a')
  ellipse(ctx, ox + 7, 5, 3, 1, '#5a4030')
  rect(ctx, ox + 6, 5, 2, 1, '#8a6a46')
}

function log(ctx: Ctx, ox: number) {
  rect(ctx, ox + 3, 3, 24, 8, '#4a3326')
  rect(ctx, ox + 3, 3, 24, 2, '#6b4a36')
  rect(ctx, ox + 3, 9, 24, 2, '#2e2018')
  ellipse(ctx, ox + 3, 7, 2, 4, '#7a5a3a')
  ellipse(ctx, ox + 3, 7, 1, 2, '#5a4030')
  rect(ctx, ox + 12, 3, 6, 1, STONE.moss)
  rect(ctx, ox + 22, 4, 2, 1, STONE.moss)
}

function mushrooms(ctx: Ctx, ox: number, v: number) {
  const cap = v === 0 ? '#5b8bb8' : '#b4483f'
  const glow = v === 0 ? '#a8ecf7' : '#e8c0a0'
  for (const [x, y, w] of [
    [3, 6, 5],
    [9, 3, 6],
    [12, 7, 4],
  ]) {
    rect(ctx, ox + x + Math.floor(w / 2) - 1, y + 3, 2, 4, '#cfc9b8')
    ellipse(ctx, ox + x + Math.floor(w / 2), y + 2, Math.floor(w / 2) + 1, 2, cap)
    rect(ctx, ox + x + 1, y + 1, 1, 1, glow)
  }
}

function chest(ctx: Ctx, ox: number) {
  rect(ctx, ox + 1, 6, 16, 9, '#4a321d')
  rect(ctx, ox + 1, 2, 16, 5, '#6b4a2c')
  rect(ctx, ox + 1, 2, 16, 1, '#8a6238')
  rect(ctx, ox + 1, 6, 16, 1, '#2a1a10')
  for (const x of [3, 13]) rect(ctx, ox + x, 2, 2, 13, '#6a6f7c')
  rect(ctx, ox + 8, 5, 3, 4, '#c9a45c')
  rect(ctx, ox + 9, 7, 1, 1, '#2a1a10')
  rect(ctx, ox + 1, 14, 16, 1, '#2a1a10')
}

function bag(ctx: Ctx, ox: number) {
  rect(ctx, ox + 5, 1, 4, 2, '#e0c488')
  rect(ctx, ox + 4, 3, 6, 1, '#a67846')
  ellipse(ctx, ox + 7, 8, 5, 4, '#7a5230')
  ellipse(ctx, ox + 6, 7, 3, 2, '#a67846')
  rect(ctx, ox + 4, 4, 6, 1, '#4a321d')
  rect(ctx, ox + 6, 3, 2, 2, '#c9a45c')
}

// ---------------------------------------------------------------- Landmarks

function well(ctx: Ctx, ox: number) {
  ellipse(ctx, ox + 12, 21, 11, 5, STONE.lo)
  ellipse(ctx, ox + 12, 19, 10, 5, STONE.hi)
  ellipse(ctx, ox + 12, 18, 7, 3, '#0b1626')
  ellipse(ctx, ox + 11, 18, 4, 1, '#2a5a7a')
  rect(ctx, ox + 2, 19, 20, 3, STONE.mid)
  for (let x = 3; x < 21; x += 4) rect(ctx, ox + x, 19, 1, 3, STONE.mortar)
  rect(ctx, ox + 3, 6, 2, 14, '#4a3326')
  rect(ctx, ox + 19, 6, 2, 14, '#4a3326')
  tri(ctx, ox + 12, 0, 7, 11, '#6b4a2c')
  rect(ctx, ox + 11, 7, 2, 4, '#c9a45c')
  rect(ctx, ox + 11, 7, 2, 12, '#8a7a5a')
  rect(ctx, ox + 3, 21, 4, 1, STONE.moss)
}

function statue(ctx: Ctx, ox: number) {
  rect(ctx, ox + 3, 32, 14, 6, STONE.mid)
  rect(ctx, ox + 3, 32, 14, 2, STONE.top)
  rect(ctx, ox + 5, 15, 10, 17, STONE.hi)
  rect(ctx, ox + 5, 15, 3, 17, STONE.top)
  rect(ctx, ox + 12, 15, 3, 17, STONE.mid)
  rect(ctx, ox + 6, 6, 8, 9, STONE.hi)
  rect(ctx, ox + 6, 6, 8, 2, STONE.top)
  rect(ctx, ox + 8, 10, 5, 2, STONE.lo)
  rect(ctx, ox + 9, 2, 2, 4, STONE.mid)
  rect(ctx, ox + 9, 20, 2, 14, STONE.top)
  rect(ctx, ox + 5, 20, 10, 2, STONE.mid)
  rect(ctx, ox + 5, 12, 5, 2, STONE.moss)
  rect(ctx, ox + 11, 28, 4, 3, STONE.moss)
  rect(ctx, ox + 2, 37, 16, 2, '#161b28')
}

function standingStone(ctx: Ctx, ox: number, v: number) {
  const rng = createRng(200 + v)
  const h = v === 0 ? 28 : 24
  for (let y = 0; y < h; y++) {
    const half = 3 + Math.round(Math.sin((y / h) * Math.PI) * 2) + (y > h - 6 ? 1 : 0)
    rect(ctx, ox + 7 - half + (v ? 1 : 0), 30 - h + y, half * 2, 1, STONE.mid)
    rect(ctx, ox + 7 - half + (v ? 1 : 0), 30 - h + y, 2, 1, STONE.hi)
  }
  rect(ctx, ox + 6, 30 - h + 4, 2, 2, '#7fd7e8')
  rect(ctx, ox + 7, 30 - h + 9, 1, 3, '#7fd7e8')
  rect(ctx, ox + 5, 30 - h + 13, 3, 1, '#7fd7e8')
  rect(ctx, ox + 3, 28, 8, 2, STONE.moss)
  speckle(ctx, ox, 0, 14, 32, rng, [STONE.mid], [STONE.lo, STONE.hi], 0.2)
}

function campfire(ctx: Ctx, ox: number, f: number) {
  rect(ctx, ox + 3, 16, 14, 3, '#2e2018')
  line(ctx, ox + 3, 18, ox + 17, 14, '#4a3326', 3)
  line(ctx, ox + 3, 14, ox + 17, 18, '#6b4a36', 3)
  for (const x of [1, 6, 12, 17]) rect(ctx, ox + x, 18, 3, 2, STONE.hi)
  const h = [8, 10, 7][f % 3]
  const sway = [0, 1, -1][f % 3]
  rect(ctx, ox + 6 + sway, 15 - h, 8, h, '#d2561f')
  rect(ctx, ox + 7 + sway, 14 - h, 6, h, '#f2a03a')
  rect(ctx, ox + 8 + sway, 14 - h + 3, 4, h - 3, '#ffe08a')
}

function tent(ctx: Ctx, ox: number) {
  tri(ctx, ox + 18, 0, 26, 17, '#6b4a2c')
  tri(ctx, ox + 18, 0, 26, 8, '#8a6238')
  tri(ctx, ox + 18, 12, 14, 5, '#1a120c')
  rect(ctx, ox + 17, 0, 2, 26, '#4a3326')
  line(ctx, ox + 18, 0, ox + 3, 26, '#4a321d', 1)
  line(ctx, ox + 18, 0, ox + 33, 26, '#4a321d', 1)
  rect(ctx, ox + 8, 14, 5, 4, '#7a5a3a')
  rect(ctx, ox + 24, 18, 5, 4, '#5a4030')
  rect(ctx, ox + 1, 26, 34, 2, '#2e2018')
  rect(ctx, ox + 5, 24, 3, 2, '#d8d2c0')
  rect(ctx, ox + 29, 24, 3, 2, '#d8d2c0')
}

function rootSpike(ctx: Ctx, ox: number, f: number) {
  const h = [10, 22, 34, 30][f]
  const w = [8, 12, 14, 12][f]
  for (let y = 0; y < h; y++) {
    const half = Math.max(1, Math.round((w / 2) * (1 - y / (h + 6))))
    const x = 12 + Math.round(Math.sin(y * 0.4) * 1.5)
    rect(ctx, ox + x - half, 38 - h + y, half * 2, 1, y < 4 ? '#6b8a3a' : '#4a3326')
    rect(ctx, ox + x - half, 38 - h + y, 1, 1, '#6b4a36')
  }
  if (f >= 2) {
    line(ctx, ox + 8, 38 - h + 10, ox + 2, 38 - h + 4, '#4a3326', 2)
    line(ctx, ox + 16, 38 - h + 14, ox + 22, 38 - h + 7, '#4a3326', 2)
  }
  rect(ctx, ox + 3, 36, 18, 2, '#1c130d')
}

// ---------------------------------------------------------------- Portal

function portalBase(ctx: Ctx, ox: number) {
  const cx = ox + 40
  const cy = 26
  ellipse(ctx, cx, cy + 3, 37, 21, '#0b0f1a')
  ellipse(ctx, cx, cy, 36, 21, '#2a3144')
  ellipse(ctx, cx, cy - 2, 34, 19, '#3a4258')
  ellipse(ctx, cx, cy, 30, 17, '#161b28')
  ellipse(ctx, cx, cy, 26, 14, '#0e1a2a')
  ellipse(ctx, cx, cy, 20, 10, '#12263d')
  ellipse(ctx, cx, cy, 12, 6, '#1a3a5a')
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2
    const x = cx + Math.cos(a) * 32
    const y = cy + Math.sin(a) * 18
    rect(ctx, x - 1, y - 1, 3, 3, i % 2 ? '#7fd7e8' : '#3a5a8a')
    rect(ctx, x, y, 1, 1, '#e8fcff')
  }
}

function vortex(ctx: Ctx, ox: number, f: number) {
  const cx = ox + 20
  const cy = 30
  ellipse(ctx, cx, cy, 15, 26, '#0b1830')
  ellipse(ctx, cx, cy, 12, 22, '#102848')
  const palette = ['#e8fcff', '#a8ecf7', '#7fd7e8', '#5b8bb8', '#3a5a8a']
  for (let ring = 0; ring < 5; ring++) {
    const rx = 3 + ring * 2.6
    const ry = 6 + ring * 4.2
    for (let a = 0; a < 360; a += 9) {
      if ((a / 9 + ring * 2 + f * (ring % 2 ? -1 : 1) * 2) % 5 === 0) continue
      const rad = (a * Math.PI) / 180
      rect(ctx, cx + Math.cos(rad) * rx, cy + Math.sin(rad) * ry, 2, 2, palette[4 - ring])
    }
  }
  for (let t = 0; t < 70; t++) {
    const ang = t * 0.33 + (f * Math.PI) / 3
    const frac = t / 70
    rect(ctx, cx + Math.cos(ang) * 13 * frac, cy + Math.sin(ang) * 24 * frac, 1, 1, palette[Math.min(4, Math.floor(frac * 5))])
  }
  ellipse(ctx, cx, cy, 2 + (f % 2), 4 + (f % 3), '#ffffff')
}

export const OBJECT_ART: ObjectArt[] = [
  { key: 'tree-0', w: 36, h: 44, frames: 1, baseY: 41, outline: true, draw: (c, o) => oak(c, o, 0) },
  { key: 'tree-1', w: 30, h: 52, frames: 1, baseY: 51, outline: true, draw: pine },
  { key: 'tree-2', w: 32, h: 44, frames: 1, baseY: 43, outline: true, draw: deadTree },
  { key: 'tree-3', w: 48, h: 56, frames: 1, baseY: 54, outline: true, draw: ancient },
  { key: 'bush-0', w: 22, h: 16, frames: 1, baseY: 14, outline: true, draw: (c, o) => bush(c, o, 0) },
  { key: 'bush-1', w: 22, h: 16, frames: 1, baseY: 14, outline: true, draw: (c, o) => bush(c, o, 1) },
  { key: 'bush-2', w: 22, h: 16, frames: 1, baseY: 14, outline: true, draw: (c, o) => bush(c, o, 2) },
  { key: 'rock-0', w: 16, h: 12, frames: 1, baseY: 10, outline: true, draw: (c, o) => rock(c, o, 0) },
  { key: 'rock-1', w: 24, h: 18, frames: 1, baseY: 16, outline: true, draw: (c, o) => rock(c, o, 1) },
  { key: 'rock-2', w: 34, h: 28, frames: 1, baseY: 26, outline: true, draw: (c, o) => rock(c, o, 2) },
  { key: 'ruin-wall', w: 16, h: 28, frames: 1, baseY: 25, outline: true, draw: (c, o) => wall(c, o, false) },
  { key: 'ruin-wall-broken', w: 16, h: 28, frames: 1, baseY: 25, outline: true, draw: (c, o) => wall(c, o, true) },
  { key: 'ruin-pillar', w: 14, h: 38, frames: 1, baseY: 35, outline: true, draw: (c, o) => pillar(c, o, false) },
  { key: 'ruin-pillar-broken', w: 14, h: 38, frames: 1, baseY: 35, outline: true, draw: (c, o) => pillar(c, o, true) },
  { key: 'ruin-rubble', w: 18, h: 10, frames: 1, baseY: 8, outline: true, draw: rubble },
  { key: 'grave-0', w: 12, h: 18, frames: 1, baseY: 16, outline: true, draw: (c, o) => grave(c, o, 0) },
  { key: 'grave-1', w: 12, h: 18, frames: 1, baseY: 16, outline: true, draw: (c, o) => grave(c, o, 1) },
  { key: 'brazier', w: 14, h: 22, frames: 3, baseY: 21, outline: true, draw: brazier },
  { key: 'obelisk', w: 14, h: 40, frames: 1, baseY: 38, outline: true, draw: obelisk },
  { key: 'stump', w: 14, h: 14, frames: 1, baseY: 12, outline: true, draw: stump },
  { key: 'log', w: 30, h: 14, frames: 1, baseY: 11, outline: true, draw: log },
  { key: 'mushrooms-0', w: 18, h: 12, frames: 1, baseY: 10, outline: true, draw: (c, o) => mushrooms(c, o, 0) },
  { key: 'mushrooms-1', w: 18, h: 12, frames: 1, baseY: 10, outline: true, draw: (c, o) => mushrooms(c, o, 1) },
  { key: 'chest', w: 18, h: 16, frames: 1, baseY: 15, outline: true, draw: chest },
  { key: 'loot-bag', w: 14, h: 14, frames: 1, baseY: 12, outline: true, draw: bag },
  { key: 'well', w: 24, h: 28, frames: 1, baseY: 24, outline: true, draw: well },
  { key: 'statue', w: 20, h: 40, frames: 1, baseY: 38, outline: true, draw: statue },
  { key: 'standing-stone-0', w: 14, h: 32, frames: 1, baseY: 30, outline: true, draw: (c, o) => standingStone(c, o, 0) },
  { key: 'standing-stone-1', w: 14, h: 32, frames: 1, baseY: 30, outline: true, draw: (c, o) => standingStone(c, o, 1) },
  { key: 'campfire', w: 20, h: 22, frames: 3, baseY: 20, outline: true, draw: campfire },
  { key: 'tent', w: 36, h: 30, frames: 1, baseY: 27, outline: true, draw: tent },
  { key: 'root-spike', w: 24, h: 40, frames: 4, baseY: 37, outline: true, draw: rootSpike },
  { key: 'portal-base', w: 80, h: 52, frames: 1, baseY: 26, outline: false, draw: portalBase },
  { key: 'portal-vortex', w: 40, h: 60, frames: 6, baseY: 52, outline: false, draw: vortex },
]

export function drawObjectSheet(ctx: Ctx, art: ObjectArt) {
  for (let f = 0; f < art.frames; f++) {
    art.draw(ctx, f * art.w, f)
    if (art.outline) outline(ctx, f * art.w, 0, art.w, art.h)
  }
}
