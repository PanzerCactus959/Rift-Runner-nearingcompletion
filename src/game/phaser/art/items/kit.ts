import { disc, ellipse, line, outline, rect, type Ctx } from '../draw'

/**
 * Shared toolkit for item sprites. Every item is drawn on a 16x16 logical cell
 * (art lives inside 1..14 so the 1 px outline always fits), lit from the top left,
 * with three-tone shading from one shared palette.
 */
export const ITEM_CELL = 18
/** Painters draw on a 16x16 art area; the cell adds a 1 px margin all round for the outline. */
export const ITEM_ART = 16

/** Dark to light: [shadow, base, light, highlight]. */
export type Ramp = readonly [string, string, string, string]

export const RAMPS = {
  steel: ['#3d4559', '#6b7690', '#9fabc4', '#dfe7f5'],
  iron: ['#232a3b', '#3f4a66', '#5d6a8a', '#8a97b6'],
  gold: ['#6e4f1c', '#a8802f', '#d9b45a', '#f6e3a6'],
  copper: ['#4e2616', '#8a4a2a', '#c47a45', '#ebb07c'],
  wood: ['#2a1c14', '#4a3326', '#6b4a36', '#9a7050'],
  leather: ['#34200f', '#5e3b24', '#86593a', '#b58257'],
  bone: ['#6b6552', '#a39b82', '#cfc9b8', '#f2ecdc'],
  red: ['#4a1419', '#8a2a2e', '#c4483f', '#f08a78'],
  green: ['#173222', '#2f5c3f', '#4f9060', '#8fd29a'],
  blue: ['#16264a', '#2f4a7a', '#4f7cac', '#9ccaf0'],
  violet: ['#241a45', '#4a3a7a', '#7a62b8', '#c0a8f0'],
  cyan: ['#164650', '#2a8a96', '#62d4de', '#dcfbff'],
  ember: ['#5a1a0e', '#b0381c', '#f2742c', '#ffd98a'],
  moss: ['#1c3a22', '#34663a', '#5aa04c', '#a6e08a'],
  rust: ['#3a1e12', '#6e3a20', '#a85e30', '#d89560'],
  cloth: ['#4a4030', '#7a6a50', '#a8946e', '#d8c8a0'],
} as const satisfies Record<string, Ramp>

export interface Pen {
  ctx: Ctx
  ox: number
  oy: number
}

export const dot = (p: Pen, x: number, y: number, c: string) => rect(p.ctx, p.ox + x, p.oy + y, 1, 1, c)
export const box = (p: Pen, x: number, y: number, w: number, h: number, c: string) => rect(p.ctx, p.ox + x, p.oy + y, w, h, c)
export const stroke = (p: Pen, x0: number, y0: number, x1: number, y1: number, c: string, t = 1) =>
  line(p.ctx, p.ox + x0, p.oy + y0, p.ox + x1, p.oy + y1, c, t)
export const blob = (p: Pen, cx: number, cy: number, rx: number, ry: number, c: string) =>
  ellipse(p.ctx, p.ox + cx, p.oy + cy, rx, ry, c)
export const ball = (p: Pen, cx: number, cy: number, r: number, c: string) => disc(p.ctx, p.ox + cx, p.oy + cy, r, c)

/** A shaded 2 px bar: light along the top-left edge, shadow along the bottom-right. */
export function bar(p: Pen, x0: number, y0: number, x1: number, y1: number, ramp: Ramp, thick = 2) {
  stroke(p, x0, y0, x1, y1, ramp[1], thick)
  stroke(p, x0, y0, x1, y1, ramp[3], 1)
  stroke(p, x0 + thick - 1, y0 + thick - 1, x1 + thick - 1, y1 + thick - 1, ramp[0], 1)
}

/** A gem: dark rim, base, and a highlight pixel. */
export function gem(p: Pen, x: number, y: number, ramp: Ramp, size = 2) {
  box(p, x, y, size, size, ramp[1])
  dot(p, x, y, ramp[3])
  dot(p, x + size - 1, y + size - 1, ramp[0])
}

export type ItemPainter = (p: Pen) => void

/** Draw one item into its 16x16 cell and add the shared outline. */
export function paintItem(ctx: Ctx, ox: number, painter: ItemPainter) {
  painter({ ctx, ox: ox + 1, oy: 1 })
  outline(ctx, ox, 0, ITEM_CELL, ITEM_CELL)
}

/** Fill row spans [y, from, to] with a shaded body: light top and left edge, shadow bottom and right edge. */
export function shape(p: Pen, spans: readonly (readonly [number, number, number])[], ramp: Ramp) {
  spans.forEach(([y, x0, x1], i) => {
    box(p, x0, y, x1 - x0 + 1, 1, ramp[1])
    dot(p, x0, y, ramp[2])
    dot(p, x1, y, ramp[0])
    if (i === 0) box(p, x0, y, x1 - x0 + 1, 1, ramp[2])
    if (i === spans.length - 1) box(p, x0, y, x1 - x0 + 1, 1, ramp[0])
  })
  const [y0, a0] = spans[0]
  dot(p, a0, y0, ramp[3])
}

/** Same spans shrunk by `n` pixels on every side, for borders and inlays. */
export function inset(spans: readonly (readonly [number, number, number])[], n: number): [number, number, number][] {
  return spans
    .slice(n, spans.length - n)
    .map(([y, x0, x1]) => [y, x0 + n, x1 - n] as [number, number, number])
    .filter(([, x0, x1]) => x1 >= x0)
}

/** Punch a transparent ellipse (for ring holes). */
export function hole(p: Pen, cx: number, cy: number, rx: number, ry: number) {
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) p.ctx.clearRect(p.ox + cx + x, p.oy + cy + y, 1, 1)
    }
  }
}
