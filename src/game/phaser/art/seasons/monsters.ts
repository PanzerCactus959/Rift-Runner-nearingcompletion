import { disc, ellipse, line, rect, type Ctx } from '../draw'
import type { MobArt } from '../monsters'

/** Frame state shared by every template: idle 0-1, walk 2-5, attack 6-8. */
function state(k: number) {
  const walk = k >= 2 && k <= 5 ? k - 2 : -1
  const atk = k >= 6 ? k - 6 : -1
  const bob = k < 2 ? k : walk >= 0 ? [1, 0, 1, 0][walk] : 0
  return { walk, atk, bob }
}
type Ramp = readonly [string, string, string, string]

// ================================================================ Spring

function slime(c: Ctx, o: number, k: number) {
  const s = state(k)
  const h = s.atk === 0 ? 9 : s.atk === 1 ? 15 : s.atk === 2 ? 8 : s.walk >= 0 ? [10, 13, 10, 13][s.walk] : 11 + s.bob
  const lift = s.atk === 1 ? 5 : 0
  const rx = 8 + Math.round((12 - h) / 2)
  const cy = 26 - h / 2 - lift
  const g: Ramp = ['#1d5a34', '#34a050', '#6ad27a', '#c8f8c8']
  ellipse(c, o + 12, cy, rx, h / 2, g[0])
  ellipse(c, o + 12, cy - 0.5, rx - 1, h / 2 - 1, g[1])
  ellipse(c, o + 10, cy - h / 4, Math.max(2, rx - 4), Math.max(1, h / 4), g[2])
  rect(c, o + 8, Math.round(cy - h / 3), 2, 1, g[3])
  const ey = Math.round(cy - 1)
  rect(c, o + 8, ey, 2, 3, '#0b2a18')
  rect(c, o + 14, ey, 2, 3, '#0b2a18')
  rect(c, o + 8, ey, 1, 1, '#ffffff')
  rect(c, o + 14, ey, 1, 1, '#ffffff')
  rect(c, o + 11, ey + 4, 3, 1, '#0b2a18')
  // Sprout and bubbles
  rect(c, o + 12, Math.round(cy - h / 2 - 2), 1, 3, '#2f7a40')
  disc(c, o + 14, Math.round(cy - h / 2 - 2), 2, '#6ad27a')
  rect(c, o + 6, Math.round(cy + 2), 1, 1, g[3])
  rect(c, o + 17, Math.round(cy + 1), 1, 1, g[3])
}

function quadruped(c: Ctx, o: number, k: number, p: { fur: Ramp; belly: string; eye: string; accent: Ramp; antlers: boolean; scale: number; floor: number }) {
  const s = state(k)
  const f = p.floor
  const bob = s.walk >= 0 ? s.bob : k < 2 ? k : 0
  const lunge = s.atk === 1 ? 4 : s.atk === 2 ? 2 : s.atk === 0 ? -2 : 0
  const jaw = s.atk === 1 ? 3 : s.atk === 2 ? 1 : 0
  const legL = p.antlers ? 10 : 7
  const by = f - legL - 5 + bob + (s.atk === 0 ? 1 : 0)
  const bx = 18
  const legs: [number, number, boolean][] = [[bx - 6, 0, true], [bx - 3, 2, false], [bx + 5, 2, true], [bx + 8, 0, false]]
  legs.forEach(([x, ph, far], i) => {
    const swing = s.walk >= 0 ? Math.round(Math.sin(((s.walk + ph) * Math.PI) / 2) * 3) : 0
    const lift = s.walk >= 0 && Math.cos(((s.walk + ph) * Math.PI) / 2) > 0.6 ? 1 : 0
    const front = i >= 2
    line(c, o + x + (front ? lunge : 0), by + 5, o + x + swing + (front ? lunge : 0), f - 1 - lift, far ? p.fur[0] : p.fur[1], 2)
    rect(c, o + x + swing - 1 + (front ? lunge : 0), f - 1 - lift, 3, 1, p.fur[0])
  })
  ellipse(c, o + bx, by + 2, 11, 5, p.fur[1])
  ellipse(c, o + bx - 1, by, 10, 4, p.fur[2])
  ellipse(c, o + bx - 3, by - 1, 6, 2, p.fur[3])
  rect(c, o + bx - 7, by + 4, 14, 1, p.belly)
  // Neck and head
  const hx = bx + 11 + lunge
  const hy = by - (p.antlers ? 5 : 1)
  line(c, o + bx + 6, by, o + hx, hy + 1, p.fur[1], 5)
  ellipse(c, o + hx + 2, hy + 1, 5, 4, p.fur[2])
  rect(c, o + hx + 5, hy + 1, 5, 3, p.fur[1])
  rect(c, o + hx + 9, hy + 1, 2, 2, '#14161f')
  rect(c, o + hx + 5, hy + 4, 5, 1 + jaw, jaw ? '#7e2d2b' : p.fur[0])
  if (jaw) rect(c, o + hx + 6, hy + 4, 1, 2, '#f0ece0')
  rect(c, o + hx + 2, hy - 1, 2, 2, p.eye)
  rect(c, o + hx, hy - 4, 2, 4, p.fur[0])
  rect(c, o + hx + 3, hy - 4, 2, 3, p.fur[0])
  // Tail
  line(c, o + bx - 10, by + 1, o + bx - 15, by - 3 - (k % 2), p.fur[1], 2)
  if (p.antlers) {
    // Rotten antlers with a wreath of leaves.
    const a = p.accent
    for (const dx of [0, 4]) {
      line(c, o + hx + dx, hy - 4, o + hx + dx - 2 + dx, hy - 13, a[1], 2)
      line(c, o + hx + dx - 1, hy - 9, o + hx + dx - 5, hy - 12, a[1], 1)
      line(c, o + hx + dx, hy - 11, o + hx + dx + 3, hy - 15, a[2], 1)
    }
    for (const [x, y] of [[hx - 2, hy - 9], [hx + 5, hy - 12], [hx + 2, hy - 14]] as const) rect(c, o + x, y, 2, 1, '#d8701e')
    rect(c, o + bx + 2, by - 5, 3, 2, a[2])
  } else {
    // Thorns and briar flowers along the spine.
    const a = p.accent
    for (let i = 0; i < 5; i++) {
      const x = bx - 8 + i * 4
      rect(c, o + x, by - 5 + (i % 2), 1, 3, a[1])
      rect(c, o + x - 1, by - 4 + (i % 2), 3, 1, a[2])
    }
    rect(c, o + bx - 1, by - 6, 2, 2, '#f088b0')
    rect(c, o + hx - 2, hy - 2, 2, 2, '#f088b0')
  }
}

function sprite(c: Ctx, o: number, k: number) {
  const s = state(k)
  const hover = 6 + (s.walk >= 0 ? s.bob * 2 : k) - (s.atk === 1 ? 2 : 0)
  const cy = 18 - hover
  const flap = (k + (s.walk >= 0 ? s.walk : 0)) % 2
  const wing: Ramp = ['#a8307a', '#e060a8', '#ff9ad0', '#ffe0f0']
  for (const dir of [-1, 1]) {
    ellipse(c, o + 12 + dir * 7, cy - 2 - flap * 2, 5, 4 + flap, wing[1])
    ellipse(c, o + 12 + dir * 7, cy - 3 - flap * 2, 3, 2 + flap, wing[3])
    ellipse(c, o + 12 + dir * 5, cy + 3, 3, 2, wing[2])
  }
  // Body and flower hat
  rect(c, o + 10, cy + 1, 5, 6, '#4a9a50')
  rect(c, o + 10, cy + 1, 1, 6, '#7ad28a')
  ellipse(c, o + 12, cy - 2, 4, 4, '#f8d8b8')
  rect(c, o + 10, cy - 2, 1, 2, '#3a2a1a')
  rect(c, o + 14, cy - 2, 1, 2, '#3a2a1a')
  for (const [x, y] of [[12, -9], [9, -7], [15, -7], [10, -5], [14, -5]] as const) disc(c, o + x, cy + y + 1, 2, '#ff9ad0')
  disc(c, o + 12, cy - 6, 1, '#ffd25a')
  rect(c, o + 11, cy + 7, 1, 3, '#4a9a50')
  rect(c, o + 13, cy + 7, 1, 3, '#4a9a50')
  const arms = s.atk >= 0 ? 4 : 0
  line(c, o + 9, cy + 2, o + 5, cy + 4 - arms, '#7ad28a', 2)
  line(c, o + 15, cy + 2, o + 19, cy + 4 - arms, '#7ad28a', 2)
  if (s.atk === 1) for (const [x, y] of [[20, cy - 2], [22, cy + 1], [21, cy + 4]] as const) rect(c, o + x, y, 2, 2, '#ffe0a0')
  // Glow motes
  rect(c, o + 3, cy - 6 + (k % 3), 1, 1, '#ffe0f0')
  rect(c, o + 22, cy - 4 - (k % 2), 1, 1, '#ffe0f0')
}

// ================================================================ Summer

function beetle(c: Ctx, o: number, k: number) {
  const s = state(k)
  const bob = s.walk >= 0 ? s.bob : k < 2 ? k : 0
  const lunge = s.atk === 1 ? 4 : s.atk === 2 ? 2 : s.atk === 0 ? -2 : 0
  const sh: Ramp = ['#4a1a0e', '#8a3a1a', '#c4602a', '#f0a050']
  for (let i = 0; i < 3; i++) {
    const x = 9 + i * 6
    const swing = s.walk >= 0 ? Math.round(Math.sin(((s.walk + i) * Math.PI) / 2) * 2) : 0
    line(c, o + x, 17 + bob, o + x - 2 + swing, 22, '#2a0e08', 2)
    line(c, o + x + 3, 17 + bob, o + x + 5 + swing, 22, '#2a0e08', 2)
  }
  ellipse(c, o + 14, 14 + bob, 12, 8, sh[0])
  ellipse(c, o + 14, 13 + bob, 11, 7, sh[1])
  ellipse(c, o + 12, 11 + bob, 8, 4, sh[2])
  ellipse(c, o + 10, 10 + bob, 4, 2, sh[3])
  line(c, o + 14, 7 + bob, o + 14, 20 + bob, '#1a0a06', 1)
  // Glowing cracks in the shell
  for (const [x, y, x2, y2] of [[8, 13, 11, 16], [18, 11, 21, 15], [14, 9, 17, 12]] as const) line(c, o + x, y + bob, o + x2, y2 + bob, '#ff9a2a', 1)
  // Head with mandibles
  const hx = 25 + lunge
  ellipse(c, o + hx, 15 + bob, 4, 4, sh[1])
  rect(c, o + hx + 1, 13 + bob, 2, 2, '#ffd25a')
  const open = s.atk === 1 ? 3 : 1
  line(c, o + hx + 3, 17 + bob, o + hx + 7, 17 + bob - open, '#2a0e08', 2)
  line(c, o + hx + 3, 19 + bob, o + hx + 7, 19 + bob + open, '#2a0e08', 2)
  line(c, o + hx + 1, 11 + bob, o + hx + 6, 6 + bob, '#2a0e08', 1)
  if (s.atk === 1) for (const [x, y] of [[29, 11], [30, 15], [28, 8]] as const) rect(c, o + x, y, 1, 1, '#ff9a2a')
}

function wisp(c: Ctx, o: number, k: number) {
  const s = state(k)
  const wob = (k % 2) * 1
  const hover = 7 + (s.walk >= 0 ? s.bob * 2 : k) - (s.atk === 1 ? 3 : 0)
  const cy = 18 - hover
  const f: Ramp = ['#a8300e', '#e8601c', '#ffa83a', '#fff0b0']
  // Flame tongues
  for (const [dx, h] of [[-4, 5], [0, 8], [4, 5], [-2, 7], [2, 7]] as const) {
    ellipse(c, o + 12 + dx, cy - 6 - h / 2 + wob, 2, h / 2 + 1, f[1])
    ellipse(c, o + 12 + dx, cy - 5 - h / 2 + wob, 1, h / 2, f[2])
  }
  disc(c, o + 12, cy, 6 + (s.atk === 1 ? 1 : 0), f[0])
  disc(c, o + 12, cy, 5, f[1])
  disc(c, o + 12, cy + 1, 4, f[2])
  disc(c, o + 12, cy + 1, 2, f[3])
  rect(c, o + 9, cy - 1, 2, 3, '#3a0e04')
  rect(c, o + 14, cy - 1, 2, 3, '#3a0e04')
  rect(c, o + 9, cy - 1, 1, 1, '#ffffff')
  rect(c, o + 14, cy - 1, 1, 1, '#ffffff')
  rect(c, o + 11, cy + 3, 3, 1, '#3a0e04')
  for (const [x, y] of [[5, 6 + wob], [19, 8], [7, 2], [18, 12 - wob]] as const) rect(c, o + x, y, 1, 1, f[3])
  if (s.atk >= 0) disc(c, o + 20 + s.atk * 2, cy, 2 + s.atk, f[3])
}

function raider(c: Ctx, o: number, k: number) {
  const s = state(k)
  const lift = s.walk >= 0 ? [1, 0, 0, 0][s.walk] : 0
  const lift2 = s.walk >= 0 ? [0, 0, 1, 0][s.walk] : 0
  const bob = s.walk >= 0 ? s.bob : k < 2 ? k : 0
  const by = 4 + bob
  const cloth = '#e8dcb8'
  rect(c, o + 9, 22, 4, 8 - lift, '#7a4a22')
  rect(c, o + 15, 22, 4, 8 - lift2, '#7a4a22')
  rect(c, o + 8, 29 - lift, 5, 2, '#3a2412')
  rect(c, o + 15, 29 - lift2, 5, 2, '#3a2412')
  rect(c, o + 8, by + 10, 12, 12, '#a8402a')
  rect(c, o + 8, by + 10, 2, 12, '#d8603a')
  rect(c, o + 8, by + 19, 12, 2, '#5a2a14')
  rect(c, o + 13, by + 10, 2, 9, '#e8c070')
  // Head: turban, dark scarf, eyes
  rect(c, o + 9, by, 10, 7, '#c89a6a')
  rect(c, o + 9, by + 4, 10, 4, '#2a1e16')
  rect(c, o + 11, by + 2, 2, 2, '#ffffff')
  rect(c, o + 15, by + 2, 2, 2, '#ffffff')
  rect(c, o + 12, by + 3, 1, 1, '#080b13')
  rect(c, o + 16, by + 3, 1, 1, '#080b13')
  rect(c, o + 8, by - 3, 12, 4, cloth)
  rect(c, o + 8, by - 1, 12, 1, '#c4483f')
  rect(c, o + 11, by - 5, 6, 3, cloth)
  const raise = s.atk === 0 ? 8 : s.atk === 1 ? -4 : 2
  const blade = (x: number, side: 1 | -1) => {
    const ty = 12 + by - raise
    line(c, o + x, by + 12, o + x + side * 2, by + 15 - Math.round(raise / 2), '#c89a6a', 3)
    line(c, o + x + side * 2, by + 14 - raise, o + x + side * 7, ty - 6 - (s.atk === 1 ? -10 : 0), '#e0e8f4', 2)
    line(c, o + x + side * 7, ty - 6 - (s.atk === 1 ? -10 : 0), o + x + side * 8, ty - 9 - (s.atk === 1 ? -9 : 0), '#e0e8f4', 1)
  }
  blade(6, -1)
  blade(22, 1)
  rect(c, o + 3, by + 14, 3, 2, '#7a4a22')
  rect(c, o + 22, by + 14, 3, 2, '#7a4a22')
}

// ================================================================ Autumn

function knight(c: Ctx, o: number, k: number) {
  const s = state(k)
  const lift = s.walk >= 0 ? [1, 0, 0, 0][s.walk] : 0
  const lift2 = s.walk >= 0 ? [0, 0, 1, 0][s.walk] : 0
  const bob = s.walk >= 0 ? s.bob : k < 2 ? k : 0
  const by = 5 + bob
  const a: Ramp = ['#1c1a26', '#34304a', '#58527a', '#8a84ae']
  rect(c, o + 9, 27, 5, 7 - lift, a[1])
  rect(c, o + 17, 27, 5, 7 - lift2, a[1])
  rect(c, o + 8, 33 - lift, 6, 2, a[0])
  rect(c, o + 17, 33 - lift2, 6, 2, a[0])
  rect(c, o + 7, by + 9, 18, 14, a[1])
  rect(c, o + 7, by + 9, 3, 14, a[2])
  rect(c, o + 22, by + 9, 3, 14, a[0])
  rect(c, o + 14, by + 10, 4, 12, '#7a2a1e')
  for (const y of [by + 24, by + 26]) rect(c, o + 11, y, 3, 2, '#7a2a1e')
  rect(c, o + 7, by + 21, 18, 2, '#c4601e')
  // Pauldrons
  for (const x of [2, 22]) {
    rect(c, o + x, by + 6, 8, 7, a[2])
    rect(c, o + x, by + 6, 8, 1, a[3])
    rect(c, o + x + 3, by + 3, 2, 3, a[3])
  }
  // Helm: empty visor with ember eyes
  rect(c, o + 10, by - 3, 12, 12, a[2])
  rect(c, o + 10, by - 3, 3, 12, a[3])
  rect(c, o + 19, by - 3, 3, 12, a[0])
  rect(c, o + 11, by + 2, 10, 3, '#0a0814')
  rect(c, o + 12, by + 3, 2, 1, '#ff8a2a')
  rect(c, o + 18, by + 3, 2, 1, '#ff8a2a')
  rect(c, o + 15, by - 6, 2, 4, '#c4601e')
  rect(c, o + 14, by - 5, 4, 1, '#d8701e')
  // Greatsword
  const raise = s.atk === 0 ? 1 : s.atk === 1 ? 2 : 0
  const hx = 27
  const hy = by + 16
  const tx = raise === 1 ? 24 : raise === 2 ? 30 : 28
  const ty = raise === 1 ? by - 8 : raise === 2 ? by + 30 : by - 2
  line(c, o + 25, by + 12, o + hx, hy, a[2], 3)
  line(c, o + hx, hy, o + tx, ty, '#a8a4c0', 3)
  line(c, o + hx, hy, o + tx, ty, '#e0def0', 1)
  rect(c, o + hx - 3, hy - 1, 7, 2, '#7a2a1e')
  rect(c, o + 3, by + 17, 4, 3, a[2])
}

function witch(c: Ctx, o: number, k: number) {
  const s = state(k)
  const bob = s.walk >= 0 ? s.bob : k < 2 ? k : 0
  const sway = s.walk >= 0 ? [-1, 0, 1, 0][s.walk] : 0
  const by = 8 + bob
  const r: Ramp = ['#1e1432', '#3a2a5a', '#5a468a', '#8a74c0']
  // Robe widening to the hem
  for (let y = 0; y < 18; y++) {
    const w = 8 + Math.floor(y * 0.7)
    rect(c, o + 14 - Math.floor(w / 2) + (y > 12 ? sway : 0), by + 10 + y, w, 1, r[1])
    rect(c, o + 14 - Math.floor(w / 2) + (y > 12 ? sway : 0), by + 10 + y, 2, 1, r[2])
  }
  rect(c, o + 9, by + 25, 12, 2, r[0])
  rect(c, o + 10, by + 26, 3, 3, '#3a2412')
  rect(c, o + 16, by + 26, 3, 3, '#3a2412')
  rect(c, o + 9, by + 15, 10, 2, '#6a8a2a')
  // Head: green face, hooked nose, wide hat
  rect(c, o + 10, by + 3, 9, 8, '#7aa04a')
  rect(c, o + 10, by + 3, 2, 8, '#a0c868')
  rect(c, o + 19, by + 6, 3, 3, '#7aa04a')
  rect(c, o + 12, by + 5, 2, 2, '#ffe060')
  rect(c, o + 16, by + 5, 2, 2, '#ffe060')
  rect(c, o + 13, by + 9, 4, 1, '#2a1a0a')
  rect(c, o + 5, by + 2, 20, 3, r[1])
  rect(c, o + 5, by + 2, 20, 1, r[2])
  rect(c, o + 9, by - 6, 11, 8, r[1])
  rect(c, o + 12, by - 11, 6, 6, r[1])
  rect(c, o + 15, by - 14, 3, 4, r[1])
  rect(c, o + 9, by, 11, 2, '#6a8a2a')
  // Staff and orb
  const raise = s.atk === 0 ? -2 : s.atk === 1 ? 2 : 0
  line(c, o + 23, by + 28, o + 23 + raise, by + 4, '#4a3424', 2)
  line(c, o + 20, by + 14, o + 23, by + 16, '#7aa04a', 3)
  disc(c, o + 23 + raise, by + 2, 3 + (s.atk === 1 ? 1 : 0), '#6a2aa0')
  disc(c, o + 23 + raise, by + 2, 2, '#c08aff')
  rect(c, o + 22 + raise, by + 1, 1, 1, '#ffffff')
  rect(c, o + 6, by + 15, 5, 2, '#7aa04a')
}

// ================================================================ Winter

function golem(c: Ctx, o: number, k: number) {
  const s = state(k)
  const bob = s.walk >= 0 ? s.bob : k < 2 ? k : 0
  const lift = s.walk >= 0 ? [2, 0, 0, 0][s.walk] : 0
  const lift2 = s.walk >= 0 ? [0, 0, 2, 0][s.walk] : 0
  const by = 6 + bob
  const i: Ramp = ['#2a5a7a', '#5a9ac0', '#9ad4f0', '#e8fbff']
  rect(c, o + 11, 31, 8, 11 - lift, i[0])
  rect(c, o + 25, 31, 8, 11 - lift2, i[0])
  rect(c, o + 9, 41 - lift, 11, 3, i[1])
  rect(c, o + 24, 41 - lift2, 11, 3, i[1])
  rect(c, o + 8, by + 9, 28, 20, i[1])
  rect(c, o + 8, by + 9, 6, 20, i[2])
  rect(c, o + 30, by + 9, 6, 20, i[0])
  rect(c, o + 10, by + 12, 8, 6, i[3])
  line(c, o + 20, by + 10, o + 24, by + 20, i[0], 1)
  line(c, o + 24, by + 20, o + 21, by + 28, i[0], 1)
  // Crystal shoulders
  for (const [x, h] of [[3, 10], [10, 7], [31, 9], [37, 11]] as const) {
    for (let y = 0; y < h; y++) rect(c, o + x + Math.floor((h - y) / 4), by + 6 - y + 2, 5 - Math.floor((h - y) / 3), 1, y > h - 3 ? i[3] : i[2])
  }
  // Head
  rect(c, o + 15, by - 1, 14, 11, i[2])
  rect(c, o + 15, by - 1, 4, 11, i[3])
  rect(c, o + 25, by - 1, 4, 11, i[1])
  rect(c, o + 17, by + 3, 4, 3, '#0e2a40')
  rect(c, o + 23, by + 3, 4, 3, '#0e2a40')
  rect(c, o + 18, by + 4, 2, 2, '#8ff0ff')
  rect(c, o + 24, by + 4, 2, 2, '#8ff0ff')
  for (const x of [17, 22, 27]) rect(c, o + x, by - 4, 2, 4, i[3])
  // Arms
  const slam = s.atk === 1 ? 8 : s.atk === 0 ? -12 : 0
  rect(c, o + 1, by + 11, 8, 6, i[1])
  rect(c, o + 35, by + 11, 8, 6, i[1])
  rect(c, o, by + 15 + slam, 9, 11, i[2])
  rect(c, o + 35, by + 15 + slam, 9, 11, i[2])
  rect(c, o, by + 15 + slam, 3, 11, i[3])
  rect(c, o + 35, by + 24 + slam, 9, 3, i[0])
}

function wraith(c: Ctx, o: number, k: number) {
  const s = state(k)
  const bobY = (s.walk >= 0 ? s.bob : k % 2) + (s.atk === 1 ? 1 : 0)
  const top = 7 - bobY
  const w: Ramp = ['#2a5a8a', '#5a9ad0', '#9ad4f0', '#e8fbff']
  // Tattered cloak
  for (let y = 0; y < 20; y++) {
    const half = Math.round(5 + y * 0.5 - (y > 15 ? (y - 15) * 0.6 : 0))
    const wob = Math.round(Math.sin((y + k * 2) / 3) * (y > 8 ? 1.5 : 0))
    rect(c, o + 16 - half + wob, top + 8 + y, half * 2, 1, y % 5 === 4 ? w[0] : w[1])
    rect(c, o + 16 - half + wob, top + 8 + y, 2, 1, w[2])
  }
  for (const x of [8, 12, 16, 20, 24]) rect(c, o + x, top + 26 + (x % 3), 2, 3 + (x % 2), w[0])
  // Hood and face
  ellipse(c, o + 16, top + 5, 7, 8, w[1])
  ellipse(c, o + 15, top + 4, 6, 7, w[2])
  ellipse(c, o + 16, top + 6, 4, 5, '#0a1a2a')
  rect(c, o + 13, top + 5, 2, 3, '#8ff0ff')
  rect(c, o + 18, top + 5, 2, 3, '#8ff0ff')
  if (s.atk === 1) rect(c, o + 14, top + 9, 5, 3, '#8ff0ff')
  // Icicle crown
  for (const [x, h] of [[11, 4], [14, 6], [17, 7], [20, 5], [23, 3]] as const) rect(c, o + x - 1, top - h + 1, 2, h, w[3])
  // Reaching arms
  const reach = s.atk >= 0 ? 4 + s.atk * 2 : 0
  line(c, o + 9, top + 14, o + 4 - reach, top + 18, w[2], 2)
  line(c, o + 23, top + 14, o + 28 + reach, top + 18, w[2], 2)
  if (s.atk >= 1) for (const [x, y] of [[29 + reach, top + 15], [30 + reach, top + 19]] as const) rect(c, o + x, y, 2, 2, w[3])
  for (const [x, y] of [[4, top + 8], [28, top + 10], [6, top + 20]] as const) rect(c, o + x, y, 1, 1, w[3])
}

function reaper(c: Ctx, o: number, k: number) {
  const s = state(k)
  const bob = s.walk >= 0 ? s.bob : k < 2 ? k : 0
  const sway = s.walk >= 0 ? [-1, 0, 1, 0][s.walk] : 0
  const by = 12 + bob
  const r: Ramp = ['#0e1426', '#1e2a4a', '#34487a', '#5a74b0']
  for (let y = 0; y < 30; y++) {
    const half = Math.round(5 + y * 0.32)
    rect(c, o + 16 - half + (y > 22 ? sway : 0), by + 9 + y, half * 2, 1, y % 6 === 5 ? r[0] : r[1])
    rect(c, o + 16 - half + (y > 22 ? sway : 0), by + 9 + y, 2, 1, r[2])
  }
  for (const x of [9, 13, 17, 21, 24]) rect(c, o + x, by + 38 + (x % 2), 2, 2, r[0])
  ellipse(c, o + 16, by + 5, 8, 9, r[1])
  ellipse(c, o + 15, by + 4, 7, 8, r[2])
  ellipse(c, o + 16, by + 6, 5, 6, '#050810')
  rect(c, o + 13, by + 4, 2, 3, '#ffffff')
  rect(c, o + 18, by + 4, 2, 3, '#ffffff')
  rect(c, o + 14, by + 4, 1, 2, '#8ff0ff')
  rect(c, o + 19, by + 4, 1, 2, '#8ff0ff')
  rect(c, o + 14, by + 9, 5, 1, '#e8e4d8')
  for (const x of [15, 17]) rect(c, o + x, by + 9, 1, 2, '#e8e4d8')
  // Scythe
  const raise = s.atk === 0 ? 1 : s.atk === 1 ? 2 : 0
  const hx = raise === 2 ? 26 : 27
  const top2 = raise === 1 ? by - 12 : raise === 2 ? by + 10 : by - 8
  const bot = raise === 2 ? by + 36 : by + 38
  line(c, o + 22, by + 16, o + hx, by + 20, r[2], 3)
  line(c, o + hx, top2, o + hx + (raise === 2 ? 3 : 0), bot, '#5a4a3a', 2)
  line(c, o + hx, top2, o + hx - 11, top2 + 4, '#dce8fa', 2)
  line(c, o + hx - 11, top2 + 4, o + hx - 14, top2 + 10, '#dce8fa', 1)
  line(c, o + hx, top2 - 1, o + hx - 10, top2 + 2, '#ffffff', 1)
  rect(c, o + 5, by + 18, 4, 3, r[2])
}

// ================================================================ Registry

const furSpring: Ramp = ['#2a4a2a', '#3f6a38', '#5a8e48', '#8ac068']
const furStag: Ramp = ['#3a2a1a', '#5a4026', '#7e5c36', '#a88050']

/**
 * Cells get a margin so outlines are never clipped: the art is drawn 1 px in and 2 px down inside a cell that is
 * 2 px wider and 4 px taller than the drawing area given here.
 */
const mk = (
  key: string,
  cellW: number,
  cellH: number,
  feet: number,
  body: MobArt['body'],
  draw: MobArt['draw'],
  /** Extra margin for sprites that draw above the cell top (t) or past its sides (s). */
  pad: { t?: number; s?: number } = {},
): MobArt => {
  const t = (pad.t ?? 0) + 2
  const sx = (pad.s ?? 0) + 1
  const cw = cellW + sx * 2
  const ch = cellH + t + 2
  return {
    key,
    cellW: cw,
    cellH: ch,
    anchorY: (feet + t) / ch,
    body: { ...body, ox: body.ox + sx, oy: body.oy + t },
    draw: (c, o, k) => {
      c.save()
      c.translate(sx, t)
      draw(c, o, k)
      c.restore()
    },
  }
}

export const SEASON_MOB_ART: MobArt[] = [
  mk('mob-forest-slime', 24, 28, 26, { w: 10, h: 5, ox: 7, oy: 21 }, slime),
  mk('mob-thorn-wolf', 40, 26, 24, { w: 18, h: 6, ox: 10, oy: 18 }, (c, o, k) => quadruped(c, o, k, { fur: furSpring, belly: '#a8c888', eye: '#ffe060', accent: ['#143a1c', '#2f7a40', '#6ad27a', '#c8f8c8'], antlers: false, scale: 1, floor: 24 }), { s: 4 }),
  mk('mob-bloom-sprite', 24, 28, 26, { w: 8, h: 5, ox: 8, oy: 21 }, sprite, { t: 6, s: 2 }),
  mk('mob-flame-beetle', 40, 26, 24, { w: 20, h: 6, ox: 10, oy: 18 }, beetle),
  mk('mob-sand-raider', 28, 32, 30, { w: 10, h: 5, ox: 9, oy: 25 }, raider, { s: 3 }),
  mk('mob-fire-wisp', 24, 28, 26, { w: 8, h: 5, ox: 8, oy: 21 }, wisp, { t: 11, s: 3 }),
  mk('mob-cursed-stag', 44, 38, 36, { w: 22, h: 7, ox: 11, oy: 29 }, (c, o, k) => quadruped(c, o, k, { fur: furStag, belly: '#a89068', eye: '#c08aff', accent: ['#241810', '#7a6a50', '#cfc9b8', '#f2ecdc'], antlers: true, scale: 1.25, floor: 34 })),
  mk('mob-hollow-knight', 32, 38, 36, { w: 12, h: 6, ox: 10, oy: 30 }, knight, { t: 4, s: 2 }),
  mk('mob-rot-witch', 28, 40, 38, { w: 10, h: 5, ox: 9, oy: 33 }, witch, { t: 9, s: 2 }),
  mk('mob-ice-golem', 44, 46, 44, { w: 22, h: 8, ox: 11, oy: 36 }, golem),
  mk('mob-frost-wraith', 32, 40, 38, { w: 10, h: 5, ox: 11, oy: 33 }, wraith, { s: 6 }),
  mk('mob-snow-reaper', 32, 56, 54, { w: 10, h: 5, ox: 11, oy: 49 }, reaper),
]
