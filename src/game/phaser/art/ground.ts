import type { Decor, RiftMap } from '../../systems/map'
import { TILE } from '../../systems/map'
import { createRng, disc, ellipse, line, rect, type Ctx, type Rng } from './draw'
import { drawSeasonGround } from './seasons/ground'

/** Logical pixels per tile. The game draws everything at 2x, so TILE (32) = 16 logical. */
export const LT = TILE / 2

const GRASS_BASE = ['#16261d', '#182a1f', '#142319', '#172920', '#15251c', '#192c21']
const PATH_BASE = ['#3a2f25', '#3d3227', '#372d23']

function drawGrass(ctx: Ctx, x: number, y: number, variant: number) {
  const rng = createRng(500 + variant * 131)
  rect(ctx, x, y, LT, LT, GRASS_BASE[variant % GRASS_BASE.length])
  const palette = ['#1d3326', '#102016', '#244030', '#122a1c', '#2a4a36']
  for (let i = 0; i < 16; i++) rect(ctx, x + Math.floor(rng() * 15), y + Math.floor(rng() * 15), 1 + Math.floor(rng() * 2), 1, palette[Math.floor(rng() * palette.length)])
  for (let i = 0; i < 2 + (variant % 3); i++) {
    const bx = x + 1 + Math.floor(rng() * 13)
    const by = y + 2 + Math.floor(rng() * 12)
    rect(ctx, bx, by - 2, 1, 3, '#2c5036')
    rect(ctx, bx + 1, by - 1, 1, 2, '#3a6845')
  }
}

function drawPathTile(ctx: Ctx, x: number, y: number, variant: number) {
  const rng = createRng(900 + variant * 71)
  rect(ctx, x, y, LT, LT, PATH_BASE[variant % PATH_BASE.length])
  for (let i = 0; i < 14; i++) {
    const roll = rng()
    rect(ctx, x + Math.floor(rng() * 15), y + Math.floor(rng() * 15), roll < 0.5 ? 2 : 1, 1, roll < 0.6 ? '#2a2119' : '#4e4034')
  }
  for (let i = 0; i < 2; i++) {
    const px = x + 1 + Math.floor(rng() * 12)
    const py = y + 1 + Math.floor(rng() * 12)
    rect(ctx, px, py + 1, 3, 1, '#241b14')
    rect(ctx, px, py, 3, 2, '#5f5040')
    rect(ctx, px, py, 2, 1, '#7a6a56')
  }
}

function drawRuinFloor(ctx: Ctx, x: number, y: number, variant: number) {
  const rng = createRng(1300 + variant * 53)
  rect(ctx, x, y, LT, LT, '#2b3244')
  rect(ctx, x, y + 7, LT, 1, '#1a2030')
  rect(ctx, x + (variant % 2 ? 5 : 10), y, 1, 8, '#1a2030')
  rect(ctx, x + (variant % 2 ? 11 : 4), y + 8, 1, 8, '#1a2030')
  rect(ctx, x, y, LT, 1, '#3a4258')
  rect(ctx, x, y + 8, LT, 1, '#363e54')
  for (let i = 0; i < 8; i++) rect(ctx, x + Math.floor(rng() * 15), y + Math.floor(rng() * 15), 1, 1, rng() < 0.5 ? '#232a3b' : '#3d465c')
  if (rng() < 0.55) line(ctx, x + 2 + Math.floor(rng() * 8), y + 1, x + 4 + Math.floor(rng() * 8), y + 7 + Math.floor(rng() * 6), '#161b28')
  if (rng() < 0.5) {
    const mx = x + Math.floor(rng() * 11)
    const my = y + Math.floor(rng() * 11)
    rect(ctx, mx, my, 4, 2, '#2f4a35')
    rect(ctx, mx + 1, my - 1, 2, 1, '#3d6347')
  }
}

function drawArenaFloor(ctx: Ctx, x: number, y: number, variant: number) {
  const rng = createRng(1700 + variant * 41)
  rect(ctx, x, y, LT, LT, '#222836')
  rect(ctx, x, y + 7, LT, 1, '#141824')
  rect(ctx, x + (variant % 2 ? 6 : 11), y, 1, 8, '#141824')
  rect(ctx, x + (variant % 2 ? 12 : 3), y + 8, 1, 8, '#141824')
  rect(ctx, x, y, LT, 1, '#2e3548')
  for (let i = 0; i < 10; i++) rect(ctx, x + Math.floor(rng() * 15), y + Math.floor(rng() * 15), 1, 1, rng() < 0.5 ? '#1a1f2c' : '#303850')
  if (rng() < 0.6) {
    const sx = x + Math.floor(rng() * 12)
    const sy = y + Math.floor(rng() * 12)
    line(ctx, sx, sy, sx + 3 + Math.floor(rng() * 4), sy + 2 + Math.floor(rng() * 4), '#3a3a24', 1)
    rect(ctx, sx + 1, sy + 1, 2, 1, '#35603f')
  }
}

function drawBog(ctx: Ctx, x: number, y: number, variant: number) {
  const rng = createRng(2100 + variant * 29)
  rect(ctx, x, y, LT, LT, '#14211e')
  for (let i = 0; i < 5; i++) {
    const bx = x + Math.floor(rng() * 11)
    const by = y + Math.floor(rng() * 12)
    rect(ctx, bx, by, 4 + Math.floor(rng() * 4), 2 + Math.floor(rng() * 3), '#10303a')
    rect(ctx, bx + 1, by, 2, 1, '#1d4a55')
  }
  for (let i = 0; i < 6; i++) rect(ctx, x + Math.floor(rng() * 15), y + Math.floor(rng() * 15), 1, 1, rng() < 0.5 ? '#2a4a36' : '#0c1614')
  if (rng() < 0.4) rect(ctx, x + Math.floor(rng() * 13), y + Math.floor(rng() * 13), 2, 1, '#7fd7e8')
}

/** Faint rune circles etched into the arena floor. */
function drawArenaRunes(ctx: Ctx, map: RiftMap) {
  if (!map.boss) return
  const cx = map.boss.arena.x / 2
  const cy = map.boss.arena.y / 2
  const ringR = [26, 52, 78]
  ringR.forEach((r, ri) => {
    for (let a = 0; a < 360; a += ri === 1 ? 3 : 4) {
      const rad = (a * Math.PI) / 180
      rect(ctx, cx + Math.cos(rad) * r, cy + Math.sin(rad) * r, 1, 1, ri === 1 ? '#4a7a44' : '#2f4a35')
    }
  })
  for (let i = 0; i < 12; i++) {
    const rad = (i / 12) * Math.PI * 2
    const gx = cx + Math.cos(rad) * 65
    const gy = cy + Math.sin(rad) * 65
    rect(ctx, gx - 1, gy - 2, 3, 5, '#2f4a35')
    rect(ctx, gx, gy - 1, 1, 3, '#9ccf6a')
  }
  for (let i = 0; i < 8; i++) {
    const rad = (i / 8) * Math.PI * 2
    line(ctx, cx + Math.cos(rad) * 6, cy + Math.sin(rad) * 6, cx + Math.cos(rad) * 24, cy + Math.sin(rad) * 24, '#3a5a3a', 1)
  }
  rect(ctx, cx - 3, cy - 3, 6, 6, '#2f4a35')
  rect(ctx, cx - 1, cy - 1, 2, 2, '#9ccf6a')
}

function drawDecor(ctx: Ctx, d: Decor) {
  const rng = createRng(Math.floor(d.x * 31 + d.y * 17 + d.variant))
  const x = Math.round(d.x / 2)
  const y = Math.round(d.y / 2)
  switch (d.kind) {
    case 'tuft':
      for (let i = -2; i <= 2; i++) rect(ctx, x + i, y - 3 + Math.abs(i), 1, 3 - Math.abs(i) + 1, i % 2 ? '#2f5538' : '#3e6e49')
      break
    case 'leaves':
      for (let i = 0; i < 4; i++) rect(ctx, x + Math.floor(rng() * 8) - 4, y + Math.floor(rng() * 6) - 3, 2, 1, ['#6b4a2a', '#8a5a2b', '#5a3a22', '#7a6a2a'][Math.floor(rng() * 4)])
      break
    case 'flowers':
      for (let i = 0; i < 2 + d.variant; i++) {
        const fx = x + Math.floor(rng() * 8) - 4
        const fy = y + Math.floor(rng() * 6) - 3
        rect(ctx, fx, fy + 1, 1, 2, '#2f5538')
        rect(ctx, fx, fy, 1, 1, ['#c9d7ee', '#d9a1c8', '#e0c488'][(d.variant + i) % 3])
      }
      break
    case 'moss':
      ellipse(ctx, x, y, 5 + d.variant, 3, '#1f3a28')
      ellipse(ctx, x - 1, y - 1, 3, 2, '#2a4a34')
      break
    case 'puddle':
      ellipse(ctx, x, y, 6, 3, '#15233a')
      ellipse(ctx, x - 1, y - 1, 4, 1, '#1d3350')
      rect(ctx, x - 3, y - 1, 2, 1, '#4a6e92')
      break
    case 'bones':
      rect(ctx, x - 3, y, 6, 1, '#cfc9b8')
      rect(ctx, x - 4, y - 1, 1, 3, '#cfc9b8')
      rect(ctx, x + 3, y - 1, 1, 3, '#cfc9b8')
      disc(ctx, x + 5, y + 2, 2, '#b8b2a0')
      rect(ctx, x + 4, y + 2, 1, 1, '#2a3144')
      break
  }
}

function fringe(ctx: Ctx, x: number, y: number, side: 0 | 1 | 2 | 3, rng: Rng) {
  const colors = [GRASS_BASE[0], '#1d3326', '#2a4a36', '#244030']
  for (let i = 0; i < LT; i++) {
    if (rng() < 0.45) continue
    const depth = 1 + Math.floor(rng() * 3)
    const color = colors[Math.floor(rng() * colors.length)]
    if (side === 0) rect(ctx, x + i, y, 1, depth, color)
    else if (side === 1) rect(ctx, x + LT - depth, y + i, depth, 1, color)
    else if (side === 2) rect(ctx, x + i, y + LT - depth, 1, depth, color)
    else rect(ctx, x, y + i, depth, 1, color)
  }
}

/** Paints the entire ground layer (grass, path, ruin floors, decals, fringes, edge shade) in logical px. */
export function drawGround(ctx: Ctx, map: RiftMap) {
  if (map.biome) return drawSeasonGround(ctx, map, map.biome)
  const { width, height, tiles, ground } = map
  const rng = createRng(map.seed ^ 0xabc123)
  const kindAt = (tx: number, ty: number) => (tx < 0 || ty < 0 || tx >= width || ty >= height ? -1 : tiles[ty * width + tx])

  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const i = ty * width + tx
      const x = tx * LT
      const y = ty * LT
      const kind = tiles[i]
      if (kind === 0) drawGrass(ctx, x, y, ground[i])
      else if (kind === 1) drawPathTile(ctx, x, y, ground[i] % 3)
      else if (kind === 2) drawRuinFloor(ctx, x, y, ground[i] % 3)
      else if (kind === 3) drawArenaFloor(ctx, x, y, ground[i] % 3)
      else drawBog(ctx, x, y, ground[i] % 3)
    }
  }
  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const kind = tiles[ty * width + tx]
      if (kind === 0) continue
      const x = tx * LT
      const y = ty * LT
      const dirs: [number, number, 0 | 1 | 2 | 3][] = [
        [0, -1, 0],
        [1, 0, 1],
        [0, 1, 2],
        [-1, 0, 3],
      ]
      for (const [dx, dy, side] of dirs) if (kindAt(tx + dx, ty + dy) === 0) fringe(ctx, x, y, side, rng)
    }
  }
  drawArenaRunes(ctx, map)
  for (const d of map.decor) drawDecor(ctx, d)

  // Shade the world edge so the boundary reads as deep forest.
  const w = width * LT
  const h = height * LT
  const band = LT * 5
  const shade = (x0: number, y0: number, x1: number, y1: number, rx: number, ry: number, rw: number, rh: number) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1)
    g.addColorStop(0, 'rgba(3,5,10,0.8)')
    g.addColorStop(1, 'rgba(3,5,10,0)')
    ctx.fillStyle = g
    ctx.fillRect(rx, ry, rw, rh)
  }
  shade(0, 0, band, 0, 0, 0, band, h)
  shade(w, 0, w - band, 0, w - band, 0, band, h)
  shade(0, 0, 0, band, 0, 0, w, band)
  shade(0, h, 0, h - band, 0, h - band, w, band)
}
