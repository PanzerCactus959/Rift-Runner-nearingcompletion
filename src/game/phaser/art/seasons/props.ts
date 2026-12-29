import { disc, ellipse, line, rect, type Ctx } from '../draw'
import type { ObjectArt } from '../objects'
import { SEASON_PALETTES } from './palettes'
import type { SeasonTheme } from '../../../types'

const art = (key: string, w: number, h: number, baseY: number, draw: ObjectArt['draw']): ObjectArt => ({ key, w, h, frames: 1, baseY, outline: true, draw })
const STONE = { lo: '#2e3a3a', mid: '#4c5e5a', hi: '#6e8680', lit: '#9fb8ac' }

// ---------------------------------------------------------------- Spring
function bloomArch(c: Ctx, o: number) {
  for (const x of [3, 25]) {
    rect(c, o + x, 14, 7, 26, STONE.mid)
    rect(c, o + x, 14, 2, 26, STONE.hi)
    rect(c, o + x + 5, 14, 2, 26, STONE.lo)
    rect(c, o + x - 1, 38, 9, 3, STONE.lo)
    rect(c, o + x - 1, 12, 9, 3, STONE.hi)
  }
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI * (i / 12)
    const x = 17 + Math.cos(Math.PI - a) * 12
    const y = 14 - Math.sin(a) * 10
    disc(c, o + x, y, 2, '#2f7a40')
    if (i % 2) disc(c, o + x, y - 1, 1, i % 4 === 1 ? '#f088b0' : '#f4f0e0')
  }
  for (const x of [5, 8, 27, 30]) line(c, o + x, 16, o + x, 24 + (x % 3) * 2, '#2f7a40', 1)
  for (const [x, y] of [[4, 30], [29, 26], [6, 36], [31, 34]] as const) disc(c, o + x, y, 1, '#f088b0')
}

function giantCap(c: Ctx, o: number) {
  rect(c, o + 11, 18, 8, 17, '#e8dcc0')
  rect(c, o + 11, 18, 2, 17, '#fff4d8')
  rect(c, o + 17, 18, 2, 17, '#b8a888')
  ellipse(c, o + 15, 34, 8, 2, '#b8a888')
  ellipse(c, o + 15, 14, 14, 10, '#8a2a4a')
  ellipse(c, o + 14, 12, 12, 8, '#c4507c')
  ellipse(c, o + 11, 9, 7, 4, '#f088b0')
  for (const [x, y, r] of [[8, 10, 2], [16, 7, 2], [21, 12, 2], [12, 14, 1], [24, 15, 1]] as const) disc(c, o + x, y, r, '#fff4f8')
  rect(c, o + 4, 20, 22, 2, '#5a1a30')
}

function springStone(c: Ctx, o: number) {
  rect(c, o + 3, 4, 10, 30, STONE.mid)
  rect(c, o + 3, 4, 3, 30, STONE.hi)
  rect(c, o + 11, 4, 2, 30, STONE.lo)
  rect(c, o + 4, 2, 8, 3, STONE.mid)
  rect(c, o + 6, 0, 4, 3, STONE.hi)
  for (const y of [9, 15, 21]) {
    rect(c, o + 7, y, 2, 4, '#7ae8c0')
    rect(c, o + 5, y + 1, 6, 1, '#7ae8c0')
  }
  for (const [x, y, col] of [[1, 31, '#f088b0'], [13, 30, '#ffd25a'], [3, 33, '#f4f0e0'], [11, 33, '#f088b0']] as const) {
    rect(c, o + x, y, 2, 2, col)
    rect(c, o + x, y + 2, 1, 2, '#2f7a40')
  }
}

function glowBlossom(c: Ctx, o: number) {
  rect(c, o + 6, 8, 2, 9, '#2f7a40')
  rect(c, o + 8, 12, 3, 1, '#2f7a40')
  disc(c, o + 7, 6, 4, '#3aa8c8')
  disc(c, o + 7, 6, 3, '#7ae8f0')
  disc(c, o + 6, 5, 1, '#ffffff')
  for (const [x, y] of [[2, 4], [12, 3], [3, 9]] as const) rect(c, o + x, y, 1, 1, '#a8f8ff')
}

// ---------------------------------------------------------------- Summer
function sunObelisk(c: Ctx, o: number) {
  const s = SEASON_PALETTES.summer.rock
  for (let y = 4; y < 36; y++) {
    const w = 8 + Math.floor((y - 4) / 10)
    rect(c, o + 7 - Math.floor(w / 2), y, w, 1, s[1])
    rect(c, o + 7 - Math.floor(w / 2), y, 2, 1, s[2])
    rect(c, o + 7 + Math.ceil(w / 2) - 2, y, 2, 1, s[0])
  }
  rect(c, o + 5, 2, 4, 3, s[2])
  rect(c, o + 6, 0, 2, 3, s[3])
  rect(c, o + 1, 35, 12, 3, s[0])
  disc(c, o + 7, 17, 3, '#ffd25a')
  disc(c, o + 7, 17, 2, '#fff0b0')
  for (const [dx, dy] of [[0, -5], [0, 5], [-5, 0], [5, 0], [-4, -4], [4, 4], [-4, 4], [4, -4]] as const) rect(c, o + 7 + dx, 17 + dy, 1, 1, '#ffb347')
}

function ribcage(c: Ctx, o: number) {
  const b = ['#8a7a5a', '#d8cba4', '#f2ecd0']
  line(c, o + 3, 14, o + 32, 14, b[1], 3)
  line(c, o + 3, 13, o + 32, 13, b[2], 1)
  for (let i = 0; i < 6; i++) {
    const x = 6 + i * 5
    line(c, o + x, 14, o + x - 2, 21, b[1], 2)
    line(c, o + x - 2, 21, o + x + 1, 26, b[0], 2)
    line(c, o + x, 14, o + x - 2, 20, b[2], 1)
  }
  disc(c, o + 4, 14, 3, b[1])
  rect(c, o + 3, 13, 1, 1, '#080b13')
}

function sundial(c: Ctx, o: number) {
  const s = SEASON_PALETTES.summer.rock
  rect(c, o + 5, 16, 8, 8, s[0])
  rect(c, o + 5, 16, 2, 8, s[1])
  ellipse(c, o + 9, 14, 8, 4, s[1])
  ellipse(c, o + 9, 13, 7, 3, s[2])
  ellipse(c, o + 9, 13, 5, 2, s[1])
  line(c, o + 9, 13, o + 13, 5, s[3], 2)
  for (const x of [3, 6, 9, 12, 15]) rect(c, o + x, 12 + (x % 3), 1, 1, s[0])
}

function lavaVent(c: Ctx, o: number) {
  ellipse(c, o + 10, 10, 9, 4, '#2a1e18')
  ellipse(c, o + 10, 9, 8, 3, '#4a3428')
  ellipse(c, o + 10, 8, 4, 2, '#ff7a2a')
  ellipse(c, o + 10, 8, 2, 1, '#ffd27a')
  for (const [x, y] of [[4, 5], [15, 4], [10, 2]] as const) rect(c, o + x, y, 1, 1, '#ff9a4a')
}

// ---------------------------------------------------------------- Autumn
function scarecrow(c: Ctx, o: number) {
  rect(c, o + 9, 10, 3, 24, '#4a3424')
  rect(c, o + 2, 15, 17, 3, '#4a3424')
  rect(c, o + 6, 14, 9, 12, '#8a7040')
  rect(c, o + 6, 14, 2, 12, '#b89a58')
  rect(c, o + 6, 22, 9, 2, '#5a3a1e')
  for (const [x, y] of [[1, 17], [18, 17], [5, 26], [14, 26]] as const) rect(c, o + x, y, 2, 3, '#d8b84a')
  disc(c, o + 10, 9, 4, '#c4601e')
  rect(c, o + 8, 8, 1, 2, '#ffd25a')
  rect(c, o + 11, 8, 1, 2, '#ffd25a')
  rect(c, o + 8, 11, 4, 1, '#3a1a0e')
  rect(c, o + 5, 4, 11, 2, '#2a2236')
  rect(c, o + 7, 0, 7, 5, '#2a2236')
  rect(c, o + 7, 3, 7, 1, '#7a4a22')
}

function haystack(c: Ctx, o: number) {
  ellipse(c, o + 15, 17, 13, 7, '#8a6a30')
  ellipse(c, o + 15, 14, 12, 9, '#c4a040')
  ellipse(c, o + 13, 11, 8, 6, '#e0c060')
  ellipse(c, o + 12, 8, 4, 3, '#f4dc8a')
  for (const y of [10, 15, 19]) rect(c, o + 5, y, 20, 1, '#8a6a30')
  for (let i = 0; i < 8; i++) rect(c, o + 5 + i * 3, 8 + ((i * 5) % 9), 2, 1, '#f4dc8a')
}

function tiltedGraves(c: Ctx, o: number) {
  const s = SEASON_PALETTES.autumn.rock
  for (const [x, tilt, h] of [[3, -1, 14], [10, 1, 17], [17, 0, 12]] as const) {
    rect(c, o + x, 20 - h, 6, h, s[1])
    rect(c, o + x + 1, 18 - h, 4, 2, s[1])
    rect(c, o + x, 20 - h, 2, h, s[2])
    rect(c, o + x + 4, 20 - h, 2, h, s[0])
    rect(c, o + x + 2 + tilt, 22 - h, 2, 4, s[0])
  }
  rect(c, o + 1, 19, 22, 2, '#2a3a22')
  for (const x of [4, 12, 19]) rect(c, o + x, 18, 1, 2, '#c4601e')
}

function pumpkinLantern(c: Ctx, o: number) {
  disc(c, o + 7, 8, 5, '#c4601e')
  disc(c, o + 6, 7, 3, '#e8902e')
  rect(c, o + 7, 2, 1, 2, '#3a5a22')
  rect(c, o + 4, 6, 2, 2, '#ffd25a')
  rect(c, o + 8, 6, 2, 2, '#ffd25a')
  rect(c, o + 5, 10, 5, 1, '#ffd25a')
}

// ---------------------------------------------------------------- Winter
function crystalSpire(c: Ctx, o: number) {
  const k = ['#164650', '#2a8a96', '#62d4de', '#dcfbff']
  const shard = (x: number, w: number, top: number, bottom: number) => {
    for (let y = top; y < bottom; y++) {
      const half = Math.max(1, Math.round((w / 2) * Math.min(1, (y - top + 3) / 8)))
      rect(c, o + x - half, y, half * 2, 1, k[1])
      rect(c, o + x - half, y, Math.max(1, Math.floor(half * 0.8)), 1, k[2])
      rect(c, o + x + half - 1, y, 1, 1, k[0])
    }
    rect(c, o + x, top + 3, 1, Math.floor((bottom - top) * 0.6), k[3])
  }
  shard(10, 8, 2, 40)
  shard(4, 5, 16, 40)
  shard(16, 6, 20, 40)
  rect(c, o + 2, 38, 16, 3, '#6a82a2')
}

function frozenShrine(c: Ctx, o: number) {
  const s = SEASON_PALETTES.winter.plaza
  rect(c, o + 3, 14, 24, 18, s.base)
  rect(c, o + 3, 14, 24, 2, s.hi)
  rect(c, o + 2, 10, 26, 5, '#e8f4ff')
  rect(c, o + 6, 6, 18, 5, '#e8f4ff')
  rect(c, o + 10, 3, 10, 4, '#ffffff')
  rect(c, o + 11, 19, 8, 13, '#0e1a2a')
  rect(c, o + 12, 20, 6, 11, '#2a8a96')
  rect(c, o + 14, 22, 2, 7, '#dcfbff')
  for (const x of [5, 9, 20, 24]) rect(c, o + x, 16, 1, 3 + (x % 3), '#c8f0ff')
}

function frozenKnight(c: Ctx, o: number) {
  rect(c, o + 3, 4, 12, 28, '#9ad8f0')
  rect(c, o + 3, 4, 3, 28, '#dcfbff')
  rect(c, o + 12, 4, 3, 28, '#4a8aa8')
  rect(c, o + 6, 8, 6, 7, '#5d6a8a')
  rect(c, o + 5, 15, 8, 10, '#3f4a66')
  rect(c, o + 6, 26, 2, 5, '#3f4a66')
  rect(c, o + 10, 26, 2, 5, '#3f4a66')
  rect(c, o + 7, 10, 4, 2, '#0e1a2a')
  rect(c, o + 8, 0, 2, 5, '#9ad8f0')
  rect(c, o + 1, 30, 16, 3, '#6a82a2')
}

function iceLantern(c: Ctx, o: number) {
  rect(c, o + 5, 8, 2, 12, '#4a4038')
  disc(c, o + 6, 5, 4, '#2a8a96')
  disc(c, o + 6, 5, 3, '#8ff0ff')
  rect(c, o + 5, 3, 1, 3, '#ffffff')
  rect(c, o + 3, 19, 6, 1, '#4a4038')
}

const PROPS: Record<SeasonTheme, ObjectArt[]> = {
  spring: [
    art('spring-prop-a', 34, 42, 40, bloomArch),
    art('spring-prop-b', 30, 36, 34, giantCap),
    art('spring-prop-c', 16, 36, 34, springStone),
    art('spring-prop-d', 14, 18, 16, glowBlossom),
  ],
  summer: [
    art('summer-prop-a', 14, 40, 37, sunObelisk),
    art('summer-prop-b', 36, 28, 26, ribcage),
    art('summer-prop-c', 18, 26, 23, sundial),
    art('summer-prop-d', 20, 14, 12, lavaVent),
  ],
  autumn: [
    art('autumn-prop-a', 20, 36, 33, scarecrow),
    art('autumn-prop-b', 30, 26, 22, haystack),
    art('autumn-prop-c', 24, 24, 21, tiltedGraves),
    art('autumn-prop-d', 14, 14, 12, pumpkinLantern),
  ],
  winter: [
    art('winter-prop-a', 20, 42, 40, crystalSpire),
    art('winter-prop-b', 30, 34, 32, frozenShrine),
    art('winter-prop-c', 18, 36, 33, frozenKnight),
    art('winter-prop-d', 12, 22, 20, iceLantern),
  ],
}

export const seasonProps = (theme: SeasonTheme): ObjectArt[] => PROPS[theme]
