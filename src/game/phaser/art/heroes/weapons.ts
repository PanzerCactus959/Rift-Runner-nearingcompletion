import { disc, line, rect, type Ctx } from '../draw'
import type { ArmPose, Look, Palette, Pose, View, WeaponStyle } from './types'

type Seg = [number, number, number, number]
interface Hands {
  m: Seg
  o?: Seg
}
type Table = Partial<Record<ArmPose, Hands>>

const sword: Record<View, Table> = {
  front: {
    rest: { m: [20, 17, 20, 8] }, raised: { m: [19, 8, 18, -2] }, swing: { m: [19, 14, 21, 23] }, low: { m: [19, 17, 23, 24] },
    cast: { m: [19, 9, 19, -1] },
  },
  back: {
    rest: { m: [4, 17, 4, 8] }, raised: { m: [5, 8, 6, -2] }, swing: { m: [5, 11, 10, 1] }, low: { m: [5, 13, 1, 6] },
    cast: { m: [5, 9, 5, -1] },
  },
  side: {
    rest: { m: [18, 16, 22, 7] }, raised: { m: [15, 8, 10, -2] }, swing: { m: [19, 12, 24, 13] }, low: { m: [19, 16, 24, 22] },
    cast: { m: [16, 9, 12, -1] },
  },
}
const mace: Record<View, Table> = {
  front: {
    rest: { m: [20, 17, 20, 9] }, raised: { m: [19, 8, 18, 0] }, swing: { m: [19, 13, 21, 22] }, low: { m: [19, 17, 23, 23] },
    guard: { m: [20, 17, 20, 9] },
  },
  back: {
    rest: { m: [4, 17, 4, 9] }, raised: { m: [5, 8, 6, 0] }, swing: { m: [5, 12, 9, 2] }, low: { m: [5, 14, 1, 7] },
    guard: { m: [4, 17, 4, 9] },
  },
  side: {
    rest: { m: [18, 16, 22, 8] }, raised: { m: [15, 8, 10, 0] }, swing: { m: [19, 12, 22, 14] }, low: { m: [19, 16, 23, 22] },
    guard: { m: [18, 16, 22, 8] },
  },
}
const daggers: Record<View, Table> = {
  front: {
    rest: { m: [19, 16, 19, 11], o: [5, 16, 5, 11] },
    raised: { m: [19, 10, 21, 5], o: [5, 12, 4, 7] },
    swing: { m: [17, 14, 19, 21], o: [7, 14, 5, 20] },
    low: { m: [19, 17, 22, 22], o: [5, 17, 2, 21] },
    cast: { m: [20, 12, 23, 8], o: [4, 12, 1, 8] },
  },
  back: {
    rest: { m: [5, 16, 5, 11], o: [19, 16, 19, 11] },
    raised: { m: [5, 10, 3, 5], o: [19, 12, 20, 7] },
    swing: { m: [7, 12, 9, 5], o: [17, 12, 15, 5] },
    low: { m: [5, 15, 2, 9], o: [19, 15, 22, 9] },
    cast: { m: [4, 12, 1, 8], o: [20, 12, 23, 8] },
  },
  side: {
    rest: { m: [18, 16, 21, 12], o: [10, 16, 8, 12] },
    raised: { m: [16, 10, 14, 5], o: [11, 12, 9, 7] },
    swing: { m: [19, 13, 25, 14], o: [12, 15, 18, 16] },
    low: { m: [19, 16, 24, 21], o: [11, 16, 16, 20] },
    cast: { m: [19, 13, 24, 13], o: [12, 13, 19, 13] },
  },
}
const staff: Record<View, Table> = {
  front: {
    rest: { m: [20, 16, 20, 0] }, raised: { m: [19, 9, 19, -2] }, swing: { m: [18, 12, 22, 2] }, low: { m: [20, 18, 20, 3] },
    cast: { m: [19, 8, 19, -2] },
  },
  back: {
    rest: { m: [4, 16, 4, 0] }, raised: { m: [5, 9, 5, -2] }, swing: { m: [6, 12, 2, 2] }, low: { m: [4, 18, 4, 3] },
    cast: { m: [5, 8, 5, -2] },
  },
  side: {
    rest: { m: [17, 16, 17, 0] }, raised: { m: [16, 9, 14, -2] }, swing: { m: [19, 12, 22, 5] }, low: { m: [17, 18, 17, 3] },
    cast: { m: [16, 8, 15, -2] },
  },
}
// For bows: m = [handX, handY, topX, topY] (the bow is symmetric about the hand), o = string hand.
const bow: Record<View, Table> = {
  front: {
    rest: { m: [4, 12, 4, 4] }, raised: { m: [3, 12, 3, 3] }, draw: { m: [3, 12, 2, 3], o: [11, 12, 0, 0] },
    release: { m: [3, 12, 2, 3] }, swing: { m: [3, 12, 2, 3] }, low: { m: [4, 12, 4, 4] }, cast: { m: [3, 9, 2, 0], o: [10, 10, 0, 0] },
  },
  back: {
    rest: { m: [20, 12, 20, 4] }, raised: { m: [21, 12, 21, 3] }, draw: { m: [21, 12, 22, 3], o: [13, 12, 0, 0] },
    release: { m: [21, 12, 22, 3] }, swing: { m: [21, 12, 22, 3] }, low: { m: [20, 12, 20, 4] }, cast: { m: [21, 9, 22, 0], o: [14, 10, 0, 0] },
  },
  side: {
    rest: { m: [20, 12, 20, 4] }, raised: { m: [21, 12, 21, 3] }, draw: { m: [21, 12, 22, 3], o: [13, 12, 0, 0] },
    release: { m: [21, 12, 22, 3] }, swing: { m: [21, 12, 22, 3] }, low: { m: [20, 12, 20, 4] }, cast: { m: [21, 9, 22, 0], o: [13, 10, 0, 0] },
  },
}

const TABLES: Record<WeaponStyle, Record<View, Table>> = { sword, mace, daggers, staff, bow }

/** Hand and tip positions for the pose, falling back to the resting pose. */
export function handsFor(weapon: WeaponStyle, view: View, arm: ArmPose): Hands {
  const t = TABLES[weapon][view]
  const rest = t.rest as Hands
  return t[arm] ?? rest
}

function bladeOf(ctx: Ctx, seg: Seg, ox: number, by: number, pal: Palette, longBlade: boolean) {
  const [hx, hy, tx, ty] = seg
  const x0 = ox + hx
  const y0 = by + hy
  const x1 = ox + tx
  const y1 = by + ty
  line(ctx, x0, y0, x1, y1, pal.bladeLo, longBlade ? 2 : 1)
  line(ctx, x0, y0, x1, y1, pal.blade, 1)
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  const gx = x0 + (dx / len) * 1
  const gy = y0 + (dy / len) * 1
  line(ctx, gx + nx * (longBlade ? 2 : 1), gy + ny * (longBlade ? 2 : 1), gx - nx * (longBlade ? 2 : 1), gy - ny * (longBlade ? 2 : 1), pal.trim, 1)
  rect(ctx, x0 - (dx / len) * 2 - 0.5, y0 - (dy / len) * 2, 1, 1, pal.trimLo)
  rect(ctx, x0 - 0.5, y0 - 0.5, 2, 2, pal.metalLo)
}

function staffOf(ctx: Ctx, seg: Seg, ox: number, by: number, pal: Palette, big: boolean) {
  const [hx, hy, tx, ty] = seg
  const x0 = ox + hx
  const y0 = by + hy + 4
  const x1 = ox + tx
  const y1 = by + ty
  line(ctx, x0, y0, x1, y1, pal.bladeLo, 2)
  line(ctx, x0, y0, x1, y1, pal.blade, 1)
  rect(ctx, x1 - 1, y1 + 1, 3, 1, pal.trim)
  disc(ctx, x1, y1 - 1, big ? 3 : 2, pal.accent)
  rect(ctx, x1 - 1, y1 - 2, 1, 1, pal.accentHi)
  rect(ctx, x0 - 0.5, y0 - 0.5, 2, 2, pal.metalLo)
  rect(ctx, ox + hx - 1, by + hy, 3, 2, pal.skin)
}

function maceOf(ctx: Ctx, seg: Seg, ox: number, by: number, pal: Palette) {
  const [hx, hy, tx, ty] = seg
  const x0 = ox + hx
  const y0 = by + hy
  const x1 = ox + tx
  const y1 = by + ty
  line(ctx, x0, y0, x1, y1, pal.leather, 2)
  line(ctx, x0, y0, x1, y1, pal.bootHi, 1)
  disc(ctx, x1, y1, 2, pal.metal)
  rect(ctx, x1 - 1, y1 - 1, 1, 1, pal.metalHi)
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]] as const) rect(ctx, x1 + dx, y1 + dy, 1, 1, pal.metalLo)
  rect(ctx, x0 - 0.5, y0 - 0.5, 2, 2, pal.metalLo)
}

function bowOf(ctx: Ctx, seg: Seg, string: Seg | undefined, ox: number, by: number, pal: Palette, view: View) {
  const [hx, hy, tx, ty] = seg
  const topX = ox + tx
  const topY = by + ty
  const botX = ox + tx
  const botY = by + hy * 2 - ty
  // Bulge away from the string side.
  const bulge = view === 'back' ? 3 : view === 'front' && hx < 12 ? -3 : view === 'side' ? 3 : -3
  const cx = ox + hx + bulge
  const cy = by + hy
  const pts: [number, number][] = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    const x = (1 - t) * (1 - t) * topX + 2 * (1 - t) * t * cx + t * t * botX
    const y = (1 - t) * (1 - t) * topY + 2 * (1 - t) * t * cy + t * t * botY
    pts.push([x, y])
  }
  pts.forEach(([x, y]) => rect(ctx, x, y, 2, 1, pal.bladeLo))
  pts.forEach(([x, y]) => rect(ctx, x, y, 1, 1, pal.blade))
  const handX = ox + hx
  const handY = by + hy
  rect(ctx, handX - 1, handY - 1, 3, 3, pal.leather)
  const sx = string ? ox + string[0] : topX
  const sy = string ? by + string[1] : handY
  line(ctx, topX, topY, sx, sy, '#e6e1d3', 1)
  line(ctx, sx, sy, botX, botY, '#e6e1d3', 1)
  if (string) {
    // Nocked arrow.
    line(ctx, sx, sy, handX + (view === 'front' ? -1 : 2), handY, pal.metalHi, 1)
    rect(ctx, sx - 1, sy - 1, 2, 2, pal.skin)
  }
}

/** Draws the held weapon(s) for this pose. Returns the main hand position for the arm. */
export function drawWeapon(ctx: Ctx, ox: number, by: number, look: Look, p: Pose) {
  const h = handsFor(look.weapon, p.view, p.arm)
  const pal = look.pal
  switch (look.weapon) {
    case 'sword':
      bladeOf(ctx, h.m, ox, by, pal, true)
      break
    case 'daggers':
      bladeOf(ctx, h.m, ox, by, pal, false)
      if (h.o) bladeOf(ctx, h.o, ox, by, pal, false)
      break
    case 'staff':
      staffOf(ctx, h.m, ox, by, pal, p.arm === 'cast' || p.arm === 'raised')
      break
    case 'mace':
      maceOf(ctx, h.m, ox, by, pal)
      break
    case 'bow':
      bowOf(ctx, h.m, h.o, ox, by, pal, p.view)
      break
  }
}

/** Shield for the Guardian. `guard` lifts it in front of the body. */
export function drawShield(ctx: Ctx, ox: number, by: number, look: Look, p: Pose) {
  const pal = look.pal
  const guard = p.arm === 'guard'
  const lift = guard ? -1 : 0
  let x = 0
  let w = 7
  if (p.view === 'back') x = 17
  if (p.view === 'side') {
    x = guard ? 16 : 17
    w = 4
  }
  if (p.view === 'front' && guard) x = 3
  const y = by + 10 + lift
  rect(ctx, ox + x, y, w, 12, pal.armorLo)
  rect(ctx, ox + x + 1, y + 1, w - 2, 10, pal.armor)
  rect(ctx, ox + x + 1, y + 1, w - 2, 1, pal.armorHi)
  rect(ctx, ox + x, y, w, 1, pal.trim)
  rect(ctx, ox + x, y + 11, w, 1, pal.trimLo)
  if (w > 4) {
    rect(ctx, ox + x + 3, y + 3, 1, 6, pal.trim)
    rect(ctx, ox + x + 2, y + 5, 3, 1, pal.trim)
  } else {
    rect(ctx, ox + x + 1, y + 4, 2, 4, pal.trim)
  }
}

function dots(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, n: number, color: string, from = 0, to = 1, size = 1) {
  for (let i = 0; i < n; i++) {
    const t = from + ((to - from) * i) / n
    const a = t * Math.PI * 2
    rect(ctx, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, size, size, color)
  }
}

/** Skill effects drawn on top of the body: class coloured and kept inside the cell. */
export function drawSkillFx(ctx: Ctx, ox: number, by: number, look: Look, p: Pose) {
  const k = p.fx
  if (k < 0) return
  const pal = look.pal
  const cx = ox + 12
  const cy = by + 12
  switch (look.id) {
    case 'warrior': {
      if (k === 1) dots(ctx, cx, cy + 1, 11, 9, 14, pal.trim, 0.55, 1.05)
      if (k === 2) {
        dots(ctx, cx, cy + 1, 11, 9, 22, pal.accentHi, 0, 1, 2)
        dots(ctx, cx, cy + 1, 8, 6, 14, pal.metalHi, 0.1, 0.9)
      }
      if (k === 3) dots(ctx, cx, cy + 1, 12, 10, 10, pal.trim, 0.1, 0.9)
      break
    }
    case 'assassin': {
      const dir = p.view === 'side' ? [-1, 0] : p.view === 'front' ? [0, -1] : [0, 1]
      if (k >= 1) {
        for (let i = 0; i < 4; i++) {
          const off = 5 + i * 2 + k
          rect(ctx, cx + dir[0] * off - (dir[0] === 0 ? 5 - i * 3 : 0), cy + dir[1] * off + (dir[0] !== 0 ? i * 3 - 4 : 0), dir[0] === 0 ? 1 : 3, dir[0] === 0 ? 3 : 1, pal.accent)
        }
      }
      dots(ctx, cx, by + 19, 9, 3, 10, pal.trimLo, 0, 1)
      if (k >= 2) dots(ctx, cx, cy, 10, 11, 8, pal.accentHi, 0.05, 0.6)
      break
    }
    case 'mage': {
      if (k === 0) dots(ctx, ox + (p.view === 'back' ? 5 : 19), by - 2, 3, 3, 6, pal.accentHi, 0, 1)
      if (k >= 1) {
        dots(ctx, cx, by + 19, 11, 3, 18 + k * 2, pal.accent, 0, 1, k === 2 ? 2 : 1)
        dots(ctx, cx, by + 19, 7, 2, 10, pal.accentHi, 0, 1)
      }
      if (k >= 2) {
        for (const x of [-9, -5, 5, 9]) rect(ctx, cx + x, by + 18 - 3 - k * 2 - Math.abs(x % 3), 1, 3 + k, pal.accentHi)
      }
      if (k === 3) dots(ctx, cx, cy, 12, 10, 12, pal.accent, 0, 1, 2)
      break
    }
    case 'ranger': {
      if (k >= 1) {
        const fan = [-3, 0, 3]
        fan.forEach((f, i) => {
          const d = Math.min(6, Math.round(k * 1.5) + i)
          if (p.view === 'side') line(ctx, cx + 4 + d, cy + f * 2, cx + 7 + d, cy + f * 2, pal.metalHi, 1)
          else if (p.view === 'front') line(ctx, cx + f * 3, cy + 6 + d, cx + f * 3, cy + 9 + d, pal.metalHi, 1)
          else line(ctx, cx + f * 3, cy - 6 - d, cx + f * 3, cy - 9 - d, pal.metalHi, 1)
        })
      }
      dots(ctx, cx, cy, 11, 10, 6 + k * 2, pal.accent, 0, 1)
      break
    }
    case 'guardian': {
      const r = 9 + (k === 2 ? 1 : 0)
      dots(ctx, cx, cy + 1, r + 1, r, 18 + k * 2, pal.accent, 0, 1, k === 1 ? 1 : 2)
      if (k >= 2) dots(ctx, cx, cy + 1, r - 3, r - 3, 12, pal.accentHi, 0, 1)
      if (k === 3) rect(ctx, cx - 1, by + 4, 3, 1, pal.accentHi)
      break
    }
  }
}
