import { createRng, disc, ellipse, line, rect, speckle, type Ctx } from '../draw'
import type { ObjectArt } from '../objects'
import { SEASON_PALETTES, type SeasonPal } from './palettes'
import type { SeasonTheme } from '../../../types'

type Ramp = readonly [string, string, string, string]
const art = (key: string, w: number, h: number, baseY: number, draw: ObjectArt['draw']): ObjectArt => ({ key, w, h, frames: 1, baseY, outline: true, draw })

function canopy(ctx: Ctx, ox: number, ramp: Ramp, seed: number, cx = 18, cy = 15, r = 13) {
  const rng = createRng(seed)
  disc(ctx, ox + cx, cy, r, ramp[0])
  disc(ctx, ox + cx - 9, cy + 7, r - 5, ramp[0])
  disc(ctx, ox + cx + 9, cy + 7, r - 5, ramp[0])
  disc(ctx, ox + cx - 2, cy - 1, r - 2, ramp[1])
  disc(ctx, ox + cx - 9, cy + 6, r - 7, ramp[1])
  disc(ctx, ox + cx + 8, cy + 6, r - 7, ramp[1])
  disc(ctx, ox + cx - 4, cy - 4, r - 6, ramp[2])
  disc(ctx, ox + cx - 8, cy + 4, 3, ramp[2])
  disc(ctx, ox + cx - 6, cy - 7, 2, ramp[3])
  speckle(ctx, ox, 0, ox + cx * 2 + 4 > 40 ? 40 : 36, 44, rng, [ramp[0], ramp[1], ramp[2]], [ramp[0], ramp[1], ramp[2], ramp[3]], 0.3)
}

function trunk(ctx: Ctx, ox: number, pal: SeasonPal, x = 15, top = 28, h = 13, w = 6) {
  rect(ctx, ox + x, top, w, h, pal.trunk[1])
  rect(ctx, ox + x, top, 2, h, pal.trunk[2])
  rect(ctx, ox + x + w - 2, top, 2, h, pal.trunk[0])
  rect(ctx, ox + x - 2, top + h - 3, w + 4, 3, pal.trunk[1])
  rect(ctx, ox + x - 3, top + h - 1, 3, 2, pal.trunk[0])
  rect(ctx, ox + x + w, top + h - 1, 3, 2, pal.trunk[0])
}

function bareTree(ctx: Ctx, ox: number, pal: SeasonPal, leafy?: Ramp, snow = false) {
  const t = pal.trunk
  line(ctx, ox + 16, 43, ox + 16, 24, t[1], 4)
  line(ctx, ox + 16, 24, ox + 12, 12, t[1], 3)
  line(ctx, ox + 12, 16, ox + 5, 9, t[1], 2)
  line(ctx, ox + 14, 20, ox + 25, 12, t[1], 2)
  line(ctx, ox + 25, 12, ox + 28, 6, t[1], 2)
  line(ctx, ox + 12, 12, ox + 11, 4, t[1], 2)
  line(ctx, ox + 15, 42, ox + 15, 25, t[2], 1)
  rect(ctx, ox + 12, 40, 9, 3, t[1])
  if (leafy) for (const [x, y, r] of [[5, 9, 3], [28, 6, 3], [11, 4, 2], [24, 11, 2]] as const) disc(ctx, ox + x, y, r, leafy[1 + ((x + y) % 2)])
  if (snow) for (const [x, y] of [[5, 8], [28, 5], [11, 3], [25, 11], [16, 23], [12, 11]] as const) rect(ctx, ox + x - 1, y, 4, 1, '#f4faff')
}

function pine(ctx: Ctx, ox: number, pal: SeasonPal, tall: boolean, snowy: boolean) {
  const tiers = tall ? 5 : 4
  rect(ctx, ox + 12, 44, 4, 7, pal.trunk[1])
  const g = pal.leaf
  for (let i = 0; i < tiers; i++) {
    const top = 2 + i * (tall ? 9 : 10)
    const hh = tall ? 14 : 16
    const half = 5 + i * 2
    for (let r = 0; r < hh; r++) {
      const hw = Math.round((r / (hh - 1)) * half)
      rect(ctx, ox + 14 - hw, top + r, hw * 2 + 1, 1, g[0])
      rect(ctx, ox + 14 - hw, top + r, Math.ceil(hw * 0.7), 1, g[1])
      if (snowy) rect(ctx, ox + 14 - hw, top + r, Math.max(1, Math.ceil(hw * 0.5)), r < hh * 0.4 ? 1 : 0, '#eef6ff')
    }
    if (snowy) rect(ctx, ox + 14 - half, top + hh - 2, half * 2 + 1, 1, '#c8dcf0')
  }
  speckle(ctx, ox, 0, 30, 52, createRng(77), [g[0], g[1]], [g[0], g[1], g[2]], 0.25)
}

function cactus(ctx: Ctx, ox: number, pal: SeasonPal) {
  const g: Ramp = ['#1c3a22', '#2f6a34', '#4c9a48', '#8ad26a']
  void pal
  rect(ctx, ox + 13, 8, 7, 34, g[1])
  rect(ctx, ox + 13, 8, 2, 34, g[2])
  rect(ctx, ox + 18, 8, 2, 34, g[0])
  rect(ctx, ox + 6, 18, 7, 4, g[1])
  rect(ctx, ox + 6, 10, 4, 12, g[1])
  rect(ctx, ox + 6, 10, 1, 12, g[2])
  rect(ctx, ox + 20, 22, 7, 4, g[1])
  rect(ctx, ox + 24, 14, 4, 12, g[1])
  rect(ctx, ox + 24, 14, 1, 12, g[2])
  for (const [x, y] of [[14, 12], [18, 16], [14, 24], [18, 30], [7, 14], [25, 18], [14, 36]] as const) rect(ctx, ox + x, y, 1, 1, '#f4ecc8')
  rect(ctx, ox + 14, 5, 5, 3, '#f088b0')
  rect(ctx, ox + 15, 4, 3, 1, '#ffd0e0')
  rect(ctx, ox + 10, 41, 13, 2, pal.trunk[0])
}

function palm(ctx: Ctx, ox: number, pal: SeasonPal) {
  line(ctx, ox + 14, 42, ox + 16, 22, pal.trunk[1], 4)
  line(ctx, ox + 15, 42, ox + 17, 22, pal.trunk[2], 1)
  for (let i = 0; i < 4; i++) rect(ctx, ox + 12 + (i % 2), 28 + i * 4, 6, 1, pal.trunk[0])
  const g: Ramp = ['#2a4a1c', '#4a7a2c', '#7aa83c', '#b8d86a']
  for (const [dx, dy] of [[-12, -2], [-8, -9], [0, -12], [9, -9], [13, -2], [-6, 4], [8, 4]] as const) {
    line(ctx, ox + 17, 22, ox + 17 + dx, 22 + dy, g[1], 3)
    line(ctx, ox + 17, 22, ox + 17 + dx, 22 + dy, g[2], 1)
    rect(ctx, ox + 17 + dx - 1, 22 + dy, 3, 3, g[0])
  }
  disc(ctx, ox + 17, 24, 2, '#6a4a1c')
}

function willow(ctx: Ctx, ox: number, pal: SeasonPal) {
  trunk(ctx, ox, pal, 15, 24, 17, 6)
  canopy(ctx, ox, pal.leaf, 91, 18, 13, 12)
  for (let x = 6; x < 31; x += 3) line(ctx, ox + x, 18, ox + x + ((x % 2) * 2 - 1), 30 + (x % 4) * 2, pal.leaf[2], 1)
}

function bush(ctx: Ctx, ox: number, ramp: Ramp, seed: number, dots?: { colors: string[]; n: number }) {
  const rng = createRng(seed)
  disc(ctx, ox + 7, 9, 5, ramp[0])
  disc(ctx, ox + 12, 8, 6, ramp[0])
  disc(ctx, ox + 16, 10, 5, ramp[0])
  disc(ctx, ox + 7, 8, 4, ramp[1])
  disc(ctx, ox + 12, 7, 5, ramp[1])
  disc(ctx, ox + 16, 9, 4, ramp[1])
  disc(ctx, ox + 10, 5, 3, ramp[2])
  rect(ctx, ox + 9, 4, 2, 1, ramp[3])
  if (dots) for (let i = 0; i < dots.n; i++) rect(ctx, ox + 4 + Math.floor(rng() * 15), 4 + Math.floor(rng() * 8), 1, 1, dots.colors[Math.floor(rng() * dots.colors.length)])
}

function pumpkins(ctx: Ctx, ox: number) {
  const o: Ramp = ['#7a2e0e', '#c4601e', '#e8902e', '#ffc86a']
  for (const [x, y, r] of [[6, 10, 4], [14, 9, 5], [18, 12, 3]] as const) {
    disc(ctx, ox + x, y, r, o[1])
    disc(ctx, ox + x - 1, y - 1, Math.max(1, r - 2), o[2])
    rect(ctx, ox + x, y - r - 1, 1, 2, '#3a5a22')
    rect(ctx, ox + x - r + 1, y, 1, r, o[0])
  }
  line(ctx, ox + 3, 14, ox + 20, 14, '#3a5a22', 1)
}

function rock(ctx: Ctx, ox: number, pal: SeasonPal, big: boolean, cap: 'moss' | 'sand' | 'leaf' | 'snow') {
  const r = pal.rock
  const w = big ? 28 : 16
  const h = big ? 22 : 12
  const cx = w / 2
  ellipse(ctx, ox + cx, h - 5, w / 2 - 1, h / 3 + 1, r[0])
  ellipse(ctx, ox + cx - 1, h - 8, w / 2 - 2, h / 2 - 1, r[1])
  ellipse(ctx, ox + cx - 3, h - 11, w / 3, h / 3, r[2])
  ellipse(ctx, ox + cx - 5, h - 13, Math.max(2, w / 6), Math.max(1, h / 6), r[3])
  const capColor = { moss: '#3a7a44', sand: '#d8b878', leaf: '#c4601e', snow: '#f0f8ff' }[cap]
  if (big || cap === 'snow') ellipse(ctx, ox + cx - 1, h - (big ? 16 : 10), Math.max(3, w / 3), Math.max(1, h / 8), capColor)
  if (big) line(ctx, ox + cx + 2, h - 14, ox + cx + 4, h - 6, r[0], 1)
}

const CAP: Record<SeasonTheme, 'moss' | 'sand' | 'leaf' | 'snow'> = { spring: 'moss', summer: 'sand', autumn: 'leaf', winter: 'snow' }

/** Trees, bushes and rocks for one season. Keys: `<season>-tree-0..2`, `-bush-0..1`, `-rock-0..1`. */
export function terrainArt(theme: SeasonTheme): ObjectArt[] {
  const pal = SEASON_PALETTES[theme]
  const out: ObjectArt[] = []
  const p = `${theme}-`
  if (theme === 'spring') {
    out.push(
      art(`${p}tree-0`, 36, 44, 41, (c, o) => { trunk(c, o, pal); canopy(c, o, pal.leafAlt, 31) }),
      art(`${p}tree-1`, 36, 44, 41, (c, o) => { trunk(c, o, pal); canopy(c, o, pal.leaf, 32) }),
      art(`${p}tree-2`, 36, 44, 41, (c, o) => willow(c, o, pal)),
      art(`${p}bush-0`, 22, 16, 14, (c, o) => bush(c, o, pal.leaf, 5, { colors: ['#f088b0', '#f4f0e0', '#ffd25a'], n: 7 })),
      art(`${p}bush-1`, 22, 16, 14, (c, o) => bush(c, o, pal.leaf, 6, { colors: ['#c4483f', '#e8605a'], n: 6 })),
    )
  } else if (theme === 'summer') {
    out.push(
      art(`${p}tree-0`, 32, 44, 43, (c, o) => bareTree(c, o, pal)),
      art(`${p}tree-1`, 32, 44, 43, (c, o) => cactus(c, o, pal)),
      art(`${p}tree-2`, 36, 44, 43, (c, o) => palm(c, o, pal)),
      art(`${p}bush-0`, 22, 16, 14, (c, o) => bush(c, o, pal.leafAlt, 7, { colors: ['#e8d8a0', '#b89440'], n: 5 })),
      art(`${p}bush-1`, 22, 16, 14, (c, o) => bush(c, o, ['#3a4a1c', '#5a7a2c', '#86a03c', '#c2d870'], 8, { colors: ['#f2a03a', '#f088b0'], n: 4 })),
    )
  } else if (theme === 'autumn') {
    out.push(
      art(`${p}tree-0`, 36, 44, 41, (c, o) => { trunk(c, o, pal); canopy(c, o, pal.leaf, 33) }),
      art(`${p}tree-1`, 36, 44, 41, (c, o) => { trunk(c, o, pal); canopy(c, o, pal.leafAlt, 34) }),
      art(`${p}tree-2`, 32, 44, 43, (c, o) => bareTree(c, o, pal, pal.leaf)),
      art(`${p}bush-0`, 22, 16, 14, (c, o) => pumpkins(c, o)),
      art(`${p}bush-1`, 22, 16, 14, (c, o) => bush(c, o, pal.leaf, 9, { colors: ['#f2b052', '#a02a22', '#d8701e'], n: 9 })),
    )
  } else {
    out.push(
      art(`${p}tree-0`, 30, 52, 51, (c, o) => pine(c, o, pal, false, true)),
      art(`${p}tree-1`, 30, 52, 51, (c, o) => pine(c, o, pal, true, true)),
      art(`${p}tree-2`, 32, 44, 43, (c, o) => bareTree(c, o, pal, undefined, true)),
      art(`${p}bush-0`, 22, 16, 14, (c, o) => bush(c, o, ['#9ab4d0', '#c8dcf0', '#e8f4ff', '#ffffff'], 10, { colors: ['#4a7a96', '#8fe8ff'], n: 3 })),
      art(`${p}bush-1`, 22, 16, 14, (c, o) => bush(c, o, ['#3a7a96', '#62d4de', '#a8f0ff', '#e8fbff'], 11)),
    )
  }
  out.push(
    art(`${p}rock-0`, 16, 12, 10, (c, o) => rock(c, o, pal, false, CAP[theme])),
    art(`${p}rock-1`, 28, 22, 20, (c, o) => rock(c, o, pal, true, CAP[theme])),
  )
  return out
}
