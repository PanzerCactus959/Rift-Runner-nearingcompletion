import type { Decor, RiftMap } from '../../../systems/map'
import { TILE } from '../../../systems/tile'
import { createRng, ellipse, line, rect, type Ctx, type Rng } from '../draw'
import { SEASON_PALETTES, type SeasonPal } from './palettes'
import type { SeasonTheme } from '../../../types'

const LT = TILE / 2
const pick = <T,>(rng: Rng, a: readonly T[]): T => a[Math.floor(rng() * a.length)]

function baseTile(ctx: Ctx, x: number, y: number, v: number, theme: SeasonTheme, pal: SeasonPal) {
  const rng = createRng(2000 + v * 97 + theme.length * 13)
  rect(ctx, x, y, LT, LT, pal.base[v % pal.base.length])
  for (let i = 0; i < 16; i++) rect(ctx, x + Math.floor(rng() * 15), y + Math.floor(rng() * 15), 1 + Math.floor(rng() * 2), 1, pick(rng, pal.speck))
  if (theme === 'spring') {
    for (let i = 0; i < 3; i++) {
      const bx = x + 1 + Math.floor(rng() * 13)
      const by = y + 3 + Math.floor(rng() * 11)
      rect(ctx, bx, by - 2, 1, 3, pal.leaf[2])
      rect(ctx, bx + 1, by - 1, 1, 2, pal.leaf[3])
    }
  } else if (theme === 'summer') {
    for (let i = 0; i < 2; i++) rect(ctx, x + 1 + Math.floor(rng() * 8), y + 2 + Math.floor(rng() * 12), 4 + Math.floor(rng() * 4), 1, pal.speck[0])
    if (v % 2) rect(ctx, x + 3 + Math.floor(rng() * 8), y + 4 + Math.floor(rng() * 8), 2, 1, pal.speck[1])
  } else if (theme === 'autumn') {
    for (let i = 0; i < 5; i++) rect(ctx, x + Math.floor(rng() * 14), y + Math.floor(rng() * 14), 2, 1, pick(rng, ['#c4601e', '#a02a22', '#d8a03a', '#7a3a1e']))
  } else {
    for (let i = 0; i < 2; i++) {
      const sx = x + 1 + Math.floor(rng() * 13)
      const sy = y + 1 + Math.floor(rng() * 13)
      rect(ctx, sx, sy, 1, 1, '#f4faff')
    }
    if (v % 3 === 0) rect(ctx, x + 2 + Math.floor(rng() * 8), y + 8 + Math.floor(rng() * 6), 5, 1, pal.speck[1])
  }
}

function pathTile(ctx: Ctx, x: number, y: number, v: number, theme: SeasonTheme, pal: SeasonPal) {
  const rng = createRng(4000 + v * 71 + theme.length)
  rect(ctx, x, y, LT, LT, pal.path[v % pal.path.length])
  for (let i = 0; i < 14; i++) rect(ctx, x + Math.floor(rng() * 15), y + Math.floor(rng() * 15), 1 + Math.floor(rng() * 2), 1, pick(rng, pal.pathSpeck))
  for (let i = 0; i < 2; i++) {
    const px = x + 2 + Math.floor(rng() * 11)
    const py = y + 2 + Math.floor(rng() * 11)
    rect(ctx, px, py, 2, 2, pal.pathSpeck[2])
    rect(ctx, px, py + 2, 2, 1, pal.pathSpeck[1])
  }
  if (theme === 'summer' && v % 2) line(ctx, x + 2, y + 3, x + 9, y + 9, pal.pathSpeck[1], 1)
  if (theme === 'autumn') rect(ctx, x + Math.floor(rng() * 12), y + Math.floor(rng() * 12), 2, 1, '#c4601e')
  if (theme === 'winter') rect(ctx, x, y + 6 + (v % 3), LT, 1, pal.pathSpeck[1])
}

function plazaTile(ctx: Ctx, x: number, y: number, v: number, pal: SeasonPal) {
  const rng = createRng(6000 + v * 53)
  const p = pal.plaza
  rect(ctx, x, y, LT, LT, p.base)
  rect(ctx, x, y + 7, LT, 1, p.line)
  rect(ctx, x + 4 + v * 3, y, 1, 7, p.line)
  rect(ctx, x + 10 - v * 2, y + 8, 1, 8, p.line)
  rect(ctx, x, y, LT, 1, p.hi)
  rect(ctx, x, y + 8, LT, 1, p.hi)
  if (v === 1) line(ctx, x + 3, y + 10, x + 8, y + 14, p.crack, 1)
  for (let i = 0; i < 4; i++) rect(ctx, x + Math.floor(rng() * 14), y + Math.floor(rng() * 14), 1, 1, p.hi)
}

function patchTile(ctx: Ctx, x: number, y: number, v: number, theme: SeasonTheme, pal: SeasonPal) {
  const rng = createRng(8000 + v * 41 + theme.length * 7)
  rect(ctx, x, y, LT, LT, pal.patch[v % pal.patch.length])
  if (theme === 'summer') {
    // Scorched earth with glowing cracks.
    for (let i = 0; i < 2; i++) {
      const sx = x + 1 + Math.floor(rng() * 6)
      const sy = y + 1 + Math.floor(rng() * 12)
      line(ctx, sx, sy, sx + 4 + Math.floor(rng() * 5), sy + Math.floor(rng() * 5) - 2, pal.patchHi, 1)
      rect(ctx, sx + 2, sy, 1, 1, pal.patchDetail)
    }
    for (let i = 0; i < 5; i++) rect(ctx, x + Math.floor(rng() * 15), y + Math.floor(rng() * 15), 1, 1, '#1e120a')
    return
  }
  if (theme === 'spring') {
    // Pond water with ripples and lily pads.
    rect(ctx, x + 1 + Math.floor(rng() * 6), y + 3 + Math.floor(rng() * 4), 5, 1, pal.patchHi)
    rect(ctx, x + 4 + Math.floor(rng() * 6), y + 10 + Math.floor(rng() * 3), 4, 1, pal.patchHi)
    if (v === 0) {
      ellipse(ctx, x + 10, y + 5, 2, 1, pal.patchDetail)
      rect(ctx, x + 10, y + 5, 1, 1, '#f088b0')
    }
    return
  }
  if (theme === 'autumn') {
    // Mud with leaf-stained puddles.
    ellipse(ctx, x + 6 + v * 2, y + 8, 4, 2, '#1a130c')
    rect(ctx, x + 4 + v * 2, y + 7, 3, 1, pal.patchHi)
    for (let i = 0; i < 3; i++) rect(ctx, x + Math.floor(rng() * 14), y + Math.floor(rng() * 14), 2, 1, pal.patchDetail)
    return
  }
  // Winter: ice sheet with cracks and glints.
  line(ctx, x + 1, y + 4 + v, x + 8, y + 9, pal.patchDetail, 1)
  line(ctx, x + 8, y + 9, x + 14, y + 7 + v, pal.patchHi, 1)
  rect(ctx, x + 3, y + 2, 2, 1, pal.patchDetail)
  rect(ctx, x + 10, y + 12, 3, 1, pal.patchDetail)
}

function fringe(ctx: Ctx, x: number, y: number, side: 0 | 1 | 2 | 3, rng: Rng, pal: SeasonPal) {
  for (let i = 0; i < LT; i++) {
    if (rng() < 0.45) continue
    const depth = 1 + Math.floor(rng() * 3)
    const color = pick(rng, pal.fringe)
    if (side === 0) rect(ctx, x + i, y, 1, depth, color)
    else if (side === 1) rect(ctx, x + LT - depth, y + i, depth, 1, color)
    else if (side === 2) rect(ctx, x + i, y + LT - depth, 1, depth, color)
    else rect(ctx, x, y + i, depth, 1, color)
  }
}

function drawDecor(ctx: Ctx, d: Decor, theme: SeasonTheme, pal: SeasonPal) {
  const x = Math.round(d.x / 2)
  const y = Math.round(d.y / 2)
  const rng = createRng(Math.floor(d.x * 7 + d.y * 13))
  switch (theme) {
    case 'spring':
      if (d.kind === 'flowers') {
        const col = ['#f088b0', '#f4f0e0', '#ffd25a', '#a8d8ff'][d.variant % 4]
        for (let i = 0; i < 2 + (d.variant % 2); i++) {
          const fx = x + i * 3 - 3 + Math.floor(rng() * 2)
          const fy = y + Math.floor(rng() * 3)
          rect(ctx, fx, fy + 1, 1, 2, pal.leaf[1])
          rect(ctx, fx, fy, 1, 1, col)
          rect(ctx, fx - 1, fy, 1, 1, col)
          rect(ctx, fx + 1, fy, 1, 1, col)
          rect(ctx, fx, fy - 1, 1, 1, col)
        }
      } else if (d.kind === 'tuft') {
        for (let i = -2; i <= 2; i += 2) rect(ctx, x + i, y - 1, 1, 3, pal.leaf[2])
      } else if (d.kind === 'leaves') {
        for (let i = 0; i < 3; i++) rect(ctx, x + Math.floor(rng() * 6) - 3, y + Math.floor(rng() * 4) - 2, 2, 1, '#f4a0c0')
      } else if (d.kind === 'moss') {
        ellipse(ctx, x, y, 4, 2, pal.leaf[1])
        for (let i = 0; i < 4; i++) rect(ctx, x + Math.floor(rng() * 7) - 3, y + Math.floor(rng() * 3) - 1, 1, 1, pal.leaf[3])
      }
      break
    case 'summer':
      if (d.kind === 'tuft') {
        for (let i = -2; i <= 2; i += 2) rect(ctx, x + i, y - 1 - (i === 0 ? 1 : 0), 1, 3, '#b89440')
      } else if (d.kind === 'moss') {
        line(ctx, x - 3, y, x + 1, y + 2, '#3a2a14', 1)
        line(ctx, x + 1, y + 2, x + 4, y, '#3a2a14', 1)
      } else if (d.kind === 'bones') {
        rect(ctx, x - 3, y, 6, 1, '#e0d4b0')
        rect(ctx, x - 4, y - 1, 2, 3, '#e0d4b0')
        rect(ctx, x + 2, y - 1, 2, 3, '#e0d4b0')
      }
      break
    case 'autumn':
      if (d.kind === 'leaves') {
        for (let i = 0; i < 4; i++) rect(ctx, x + Math.floor(rng() * 8) - 4, y + Math.floor(rng() * 5) - 2, 2, 2, pick(rng, ['#d8701e', '#a02a22', '#f2b052', '#7a3a1e']))
      } else if (d.kind === 'tuft') {
        for (let i = -2; i <= 2; i += 2) rect(ctx, x + i, y - 1, 1, 3, '#8a6a30')
      } else if (d.kind === 'puddle') {
        ellipse(ctx, x, y, 4, 2, '#1a130c')
        rect(ctx, x - 2, y - 1, 3, 1, '#6a5a46')
      } else if (d.kind === 'bones') {
        rect(ctx, x - 3, y, 6, 1, '#cfc9b8')
        rect(ctx, x - 4, y - 1, 2, 3, '#cfc9b8')
      }
      break
    case 'winter':
      if (d.kind === 'tuft') {
        for (let i = -2; i <= 2; i += 2) rect(ctx, x + i, y, 1, 1, '#f4faff')
        rect(ctx, x, y - 1, 1, 1, '#c8e0f4')
      } else if (d.kind === 'puddle') {
        ellipse(ctx, x, y, 4, 2, '#8fc8e8')
        rect(ctx, x - 2, y - 1, 3, 1, '#e8fbff')
      } else if (d.kind === 'moss') {
        rect(ctx, x, y - 2, 1, 4, '#c8f0ff')
        rect(ctx, x - 2, y, 5, 1, '#c8f0ff')
      } else if (d.kind === 'bones') {
        rect(ctx, x - 3, y, 6, 1, '#d8e4f0')
        rect(ctx, x - 4, y - 1, 2, 3, '#d8e4f0')
      }
      break
  }
}

/** Paints a seasonal map's whole ground layer in logical pixels. */
export function drawSeasonGround(ctx: Ctx, map: RiftMap, theme: SeasonTheme) {
  const pal = SEASON_PALETTES[theme]
  const { width, height, tiles, ground } = map
  const rng = createRng(map.seed ^ 0x77aa33)
  const kindAt = (tx: number, ty: number) => (tx < 0 || ty < 0 || tx >= width || ty >= height ? -1 : tiles[ty * width + tx])
  for (let ty = 0; ty < height; ty++)
    for (let tx = 0; tx < width; tx++) {
      const i = ty * width + tx
      const x = tx * LT
      const y = ty * LT
      const kind = tiles[i]
      if (kind === 0) baseTile(ctx, x, y, ground[i], theme, pal)
      else if (kind === 1) pathTile(ctx, x, y, ground[i] % 3, theme, pal)
      else if (kind === 2) plazaTile(ctx, x, y, ground[i] % 3, pal)
      else patchTile(ctx, x, y, ground[i] % 3, theme, pal)
    }
  const dirs: [number, number, 0 | 1 | 2 | 3][] = [[0, -1, 0], [1, 0, 1], [0, 1, 2], [-1, 0, 3]]
  for (let ty = 0; ty < height; ty++)
    for (let tx = 0; tx < width; tx++) {
      const kind = tiles[ty * width + tx]
      if (kind === 0 || kind === 2) continue
      for (const [dx, dy, side] of dirs) if (kindAt(tx + dx, ty + dy) === 0) fringe(ctx, tx * LT, ty * LT, side, rng, pal)
    }
  for (const d of map.decor) drawDecor(ctx, d, theme, pal)

  const w = width * LT
  const h = height * LT
  const band = LT * 5
  const shade = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, 'rgba(3,5,10,0.78)')
    g.addColorStop(1, 'rgba(3,5,10,0)')
    ctx.fillStyle = g
    ctx.fillRect(rx, ry, rw, rh)
  }
  shade(0, 0, band, 0, 0, 0, band, h)
  shade(w, 0, w - band, 0, w - band, 0, band, h)
  shade(0, 0, 0, band, 0, 0, w, band)
  shade(0, h, 0, h - band, 0, h - band, w, band)
}
