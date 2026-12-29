/**
 * Tiny pixel-drawing toolkit. Everything draws onto a plain 2D canvas context so
 * the same art code runs inside Phaser (canvas textures) and in offline previews.
 * All coordinates are logical pixels; the game scales finished sprites 2x.
 */
import { createRng, type Rng } from '../../systems/rng'

export type Ctx = CanvasRenderingContext2D

export const OUTLINE = '#080b13'

export function rect(ctx: Ctx, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

export function disc(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ctx.fillStyle = color
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      if (x * x + y * y <= r * r + r * 0.6) ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1)
    }
  }
}

export function ellipse(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      if ((x * x) / (rx * rx + 0.5) + (y * y) / (ry * ry + 0.5) <= 1) {
        ctx.fillRect(Math.round(cx + x), Math.round(cy + y), 1, 1)
      }
    }
  }
}

/** Bresenham line; `thick` draws a square brush. */
export function line(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, thick = 1) {
  ctx.fillStyle = color
  let x = Math.round(x0)
  let y = Math.round(y0)
  const ex = Math.round(x1)
  const ey = Math.round(y1)
  const dx = Math.abs(ex - x)
  const dy = -Math.abs(ey - y)
  const sx = x < ex ? 1 : -1
  const sy = y < ey ? 1 : -1
  let err = dx + dy
  for (let i = 0; i < 400; i++) {
    ctx.fillRect(x, y, thick, thick)
    if (x === ex && y === ey) break
    const e2 = 2 * err
    if (e2 >= dy) {
      err += dy
      x += sx
    }
    if (e2 <= dx) {
      err += dx
      y += sy
    }
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Adds a 1px dark outline around every opaque pixel inside the given cell. */
export function outline(ctx: Ctx, x: number, y: number, w: number, h: number, color = OUTLINE) {
  const img = ctx.getImageData(x, y, w, h)
  const src = new Uint8ClampedArray(img.data)
  const [r, g, b] = hexToRgb(color)
  const alpha = (px: number, py: number) => (px < 0 || py < 0 || px >= w || py >= h ? 0 : src[(py * w + px) * 4 + 3])
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      if (alpha(px, py) > 0) continue
      if (alpha(px - 1, py) > 200 || alpha(px + 1, py) > 200 || alpha(px, py - 1) > 200 || alpha(px, py + 1) > 200) {
        const i = (py * w + px) * 4
        img.data[i] = r
        img.data[i + 1] = g
        img.data[i + 2] = b
        img.data[i + 3] = 255
      }
    }
  }
  ctx.putImageData(img, x, y)
}

/**
 * Replaces pixels matching any `targets` colour with random picks from
 * `palette`. Gives flat shapes (canopies, rocks, stone) a hand-painted texture.
 */
export function speckle(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  rng: Rng,
  targets: string[],
  palette: string[],
  density: number,
) {
  const img = ctx.getImageData(x, y, w, h)
  const hit = targets.map(hexToRgb)
  const pal = palette.map(hexToRgb)
  for (let i = 0; i < img.data.length; i += 4) {
    if (img.data[i + 3] < 200) continue
    const match = hit.some(([r, g, b]) => img.data[i] === r && img.data[i + 1] === g && img.data[i + 2] === b)
    if (!match || rng() > density) continue
    const [r, g, b] = pal[Math.floor(rng() * pal.length)]
    img.data[i] = r
    img.data[i + 1] = g
    img.data[i + 2] = b
  }
  ctx.putImageData(img, x, y)
}

export { createRng }
export type { Rng }
