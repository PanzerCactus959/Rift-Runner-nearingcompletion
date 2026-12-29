import type { Vec2 } from '../types'

/**
 * Grid pathfinding for monsters. Pure TypeScript so it can be tested without Phaser.
 *
 * The grid is the map's `solid` tile array (trees, rocks, walls, pillars, props).
 * Paths are planned with A* over 8 directions, never cut corners, avoid hugging
 * obstacles, and are smoothed so monsters walk in straight lines where the way is clear.
 */

export interface NavGrid {
  solid: boolean[]
  width: number
  height: number
  /** Tile size in px. */
  tile: number
}

const nearSolidCache = new WeakMap<boolean[], Uint8Array>()

export function isSolid(grid: NavGrid, tx: number, ty: number, extra?: ReadonlyMap<number, number>): boolean {
  if (tx < 0 || ty < 0 || tx >= grid.width || ty >= grid.height) return true
  const i = ty * grid.width + tx
  return grid.solid[i] === true || (extra?.has(i) ?? false)
}

/** 1 for walkable tiles that touch a solid tile, so paths prefer open ground. */
function nearSolid(grid: NavGrid): Uint8Array {
  let cached = nearSolidCache.get(grid.solid)
  if (cached) return cached
  cached = new Uint8Array(grid.width * grid.height)
  for (let ty = 0; ty < grid.height; ty++) {
    for (let tx = 0; tx < grid.width; tx++) {
      if (grid.solid[ty * grid.width + tx]) continue
      for (let dy = -1; dy <= 1 && !cached[ty * grid.width + tx]; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if ((dx || dy) && isSolid(grid, tx + dx, ty + dy)) {
            cached[ty * grid.width + tx] = 1
            break
          }
        }
      }
    }
  }
  nearSolidCache.set(grid.solid, cached)
  return cached
}

export const tileCenter = (grid: NavGrid, tx: number, ty: number): Vec2 => ({
  x: tx * grid.tile + grid.tile / 2,
  y: ty * grid.tile + grid.tile / 2,
})

export const tileIndexAt = (grid: NavGrid, x: number, y: number) =>
  Math.floor(y / grid.tile) * grid.width + Math.floor(x / grid.tile)

/** Nearest walkable tile to (tx, ty), searching outward. */
function nearestFree(grid: NavGrid, tx: number, ty: number, extra?: ReadonlyMap<number, number>, maxRadius = 4): [number, number] | null {
  if (!isSolid(grid, tx, ty, extra)) return [tx, ty]
  for (let r = 1; r <= maxRadius; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue
        if (!isSolid(grid, tx + dx, ty + dy, extra)) return [tx + dx, ty + dy]
      }
    }
  }
  return null
}

/** True when a body of the given half width can walk the straight segment without touching a solid tile. */
export function corridorClear(grid: NavGrid, a: Vec2, b: Vec2, halfWidth: number, extra?: ReadonlyMap<number, number>): boolean {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy)
  if (len < 1) return true
  const nx = -dy / len
  const ny = dx / len
  const steps = Math.max(1, Math.ceil(len / (grid.tile / 3)))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    for (const off of halfWidth > 0 ? [-halfWidth, 0, halfWidth] : [0]) {
      const x = a.x + dx * t + nx * off
      const y = a.y + dy * t + ny * off
      if (isSolid(grid, Math.floor(x / grid.tile), Math.floor(y / grid.tile), extra)) return false
    }
  }
  return true
}

interface HeapNode {
  idx: number
  f: number
}

class MinHeap {
  private items: HeapNode[] = []
  get size() {
    return this.items.length
  }
  push(node: HeapNode) {
    const a = this.items
    a.push(node)
    let i = a.length - 1
    while (i > 0) {
      const p = (i - 1) >> 1
      if (a[p].f <= a[i].f) break
      ;[a[p], a[i]] = [a[i], a[p]]
      i = p
    }
  }
  pop(): HeapNode | undefined {
    const a = this.items
    if (a.length === 0) return undefined
    const top = a[0]
    const last = a.pop()
    if (a.length > 0 && last) {
      a[0] = last
      let i = 0
      for (;;) {
        const l = i * 2 + 1
        const r = l + 1
        let m = i
        if (l < a.length && a[l].f < a[m].f) m = l
        if (r < a.length && a[r].f < a[m].f) m = r
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top
  }
}

export interface PathOptions {
  /** Tiles to treat as blocked for now (tile index -> expiry), used for stuck recovery. */
  extraBlocked?: ReadonlyMap<number, number>
  /** Safety cap on A* expansions. */
  maxNodes?: number
}

const SQRT2 = Math.SQRT2
const DIRS: [number, number, number][] = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, SQRT2], [1, -1, SQRT2], [-1, 1, SQRT2], [-1, -1, SQRT2],
]

/**
 * A* from `from` to `to` in world px. Returns waypoints (tile centres, ending at `to`
 * when its tile is walkable), or null when there is no route.
 */
export function findPath(grid: NavGrid, from: Vec2, to: Vec2, opts: PathOptions = {}): Vec2[] | null {
  const extra = opts.extraBlocked
  const s = nearestFree(grid, Math.floor(from.x / grid.tile), Math.floor(from.y / grid.tile), extra)
  const g = nearestFree(grid, Math.floor(to.x / grid.tile), Math.floor(to.y / grid.tile), extra)
  if (!s || !g) return null
  const { width, height } = grid
  const start = s[1] * width + s[0]
  const goal = g[1] * width + g[0]
  if (start === goal) return [{ x: to.x, y: to.y }]

  const near = nearSolid(grid)
  const gScore = new Float32Array(width * height).fill(Infinity)
  const came = new Int32Array(width * height).fill(-1)
  const closed = new Uint8Array(width * height)
  const heap = new MinHeap()
  const octile = (i: number) => {
    const dx = Math.abs((i % width) - g[0])
    const dy = Math.abs(Math.floor(i / width) - g[1])
    return Math.max(dx, dy) + (SQRT2 - 1) * Math.min(dx, dy)
  }
  gScore[start] = 0
  heap.push({ idx: start, f: octile(start) })
  const maxNodes = opts.maxNodes ?? 3500
  let expanded = 0
  let found = false

  while (heap.size > 0 && expanded < maxNodes) {
    const cur = heap.pop()
    if (!cur) break
    if (closed[cur.idx]) continue
    closed[cur.idx] = 1
    expanded++
    if (cur.idx === goal) {
      found = true
      break
    }
    const cx = cur.idx % width
    const cy = Math.floor(cur.idx / width)
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx
      const ny = cy + dy
      if (isSolid(grid, nx, ny, extra)) continue
      // No corner cutting: both orthogonal neighbours of a diagonal step must be open.
      if (dx !== 0 && dy !== 0 && (isSolid(grid, cx + dx, cy, extra) || isSolid(grid, cx, cy + dy, extra))) continue
      const ni = ny * width + nx
      if (closed[ni]) continue
      const tentative = gScore[cur.idx] + cost + (near[ni] ? 1.5 : 0)
      if (tentative < gScore[ni]) {
        gScore[ni] = tentative
        came[ni] = cur.idx
        heap.push({ idx: ni, f: tentative + octile(ni) })
      }
    }
  }
  if (!found) return null

  const tiles: number[] = []
  for (let i = goal; i !== start && i !== -1; i = came[i]) tiles.push(i)
  tiles.reverse()
  const path = tiles.map((i) => tileCenter(grid, i % width, Math.floor(i / width)))
  if (path.length > 0 && !isSolid(grid, Math.floor(to.x / grid.tile), Math.floor(to.y / grid.tile), extra)) {
    path[path.length - 1] = { x: to.x, y: to.y }
  }
  return path
}

/** String-pulling: drops waypoints that a body of `halfWidth` can walk past in a straight line. */
export function smoothPath(grid: NavGrid, from: Vec2, path: Vec2[], halfWidth: number, extra?: ReadonlyMap<number, number>): Vec2[] {
  if (path.length <= 1) return path
  const out: Vec2[] = []
  let anchor = from
  let i = 0
  while (i < path.length) {
    let far = i
    for (let j = path.length - 1; j > i; j--) {
      if (corridorClear(grid, anchor, path[j], halfWidth, extra)) {
        far = j
        break
      }
    }
    out.push(path[far])
    anchor = path[far]
    i = far + 1
  }
  return out
}

// ---------------------------------------------------------------- Stuck detection and steering

/** Reports "stuck" when a body that wants to move has barely moved for a whole window. */
export class StuckDetector {
  private anchor: Vec2 | null = null
  private anchorTime = 0
  constructor(
    private readonly windowMs = 650,
    private readonly minMove = 7,
  ) {}

  update(time: number, x: number, y: number, wantsToMove: boolean): boolean {
    if (!wantsToMove) {
      this.anchor = null
      return false
    }
    if (!this.anchor || Math.hypot(x - this.anchor.x, y - this.anchor.y) >= this.minMove) {
      this.anchor = { x, y }
      this.anchorTime = time
      return false
    }
    if (time - this.anchorTime >= this.windowMs) {
      this.anchor = { x, y }
      this.anchorTime = time
      return true
    }
    return false
  }

  reset() {
    this.anchor = null
  }
}

/** Soft push away from nearby bodies so monsters do not stack on the exact same spot. */
export function separationVector(self: Vec2, others: Vec2[], radius = 36): Vec2 {
  let sx = 0
  let sy = 0
  for (const o of others) {
    const dx = self.x - o.x
    const dy = self.y - o.y
    const d = Math.hypot(dx, dy)
    if (d >= radius) continue
    if (d < 0.5) {
      // Exactly stacked: push in a direction derived from position so the pair separates deterministically.
      const a = ((Math.round(self.x * 7 + self.y * 13) % 360) * Math.PI) / 180
      sx += Math.cos(a)
      sy += Math.sin(a)
      continue
    }
    const w = (radius - d) / radius
    sx += (dx / d) * w
    sy += (dy / d) * w
  }
  const len = Math.hypot(sx, sy)
  return len > 1 ? { x: sx / len, y: sy / len } : { x: sx, y: sy }
}

export interface SteerResult {
  vx: number
  vy: number
  mode: 'direct' | 'path' | 'sidestep' | 'none'
  replanned: boolean
}

export interface NavOptions {
  repathMs: number
  waypointRadius: number
  /** Half width of the body in px, used to keep a clear corridor. */
  halfWidth: number
  maxNodes: number
  blockMs: number
}

const DEFAULT_NAV: NavOptions = { repathMs: 450, waypointRadius: 14, halfWidth: 12, maxNodes: 3500, blockMs: 8000 }

/**
 * Steers one monster toward a target. Walks straight when the corridor is clear,
 * follows a smoothed A* path otherwise, replans on a timer when the target has
 * moved, and breaks out of snags by blocking the tile it is pressed against and
 * side-stepping.
 */
export class NavAgent {
  path: Vec2[] = []
  plans = 0
  stuckEvents = 0
  private goalTile = -1
  private nextRepathAt = 0
  private readonly blocked = new Map<number, number>()
  private readonly stuck: StuckDetector
  private sidestepUntil = 0
  private sidestepSign = 1
  private lastStuckAt = -Infinity
  private stuckStreak = 0
  private readonly opts: NavOptions

  constructor(
    private readonly grid: NavGrid,
    private readonly id = 0,
    opts: Partial<NavOptions> = {},
  ) {
    this.opts = { ...DEFAULT_NAV, ...opts }
    this.stuck = new StuckDetector()
  }

  reset() {
    this.path = []
    this.goalTile = -1
    this.nextRepathAt = 0
    this.stuck.reset()
  }

  /** @param budget shared counter that caps how many A* searches run in one frame. */
  steer(time: number, pos: Vec2, target: Vec2, speed: number, budget?: { left: number }): SteerResult {
    for (const [tile, expiry] of this.blocked) if (expiry <= time) this.blocked.delete(tile)
    const extra = this.blocked.size > 0 ? this.blocked : undefined

    const toward = (p: Vec2, mode: SteerResult['mode'], replanned = false): SteerResult => {
      const dx = p.x - pos.x
      const dy = p.y - pos.y
      const d = Math.hypot(dx, dy)
      return d < 0.5 ? { vx: 0, vy: 0, mode, replanned } : { vx: (dx / d) * speed, vy: (dy / d) * speed, mode, replanned }
    }

    // Stuck recovery: block the tiles being pushed into (a wider strip each time it repeats),
    // replan around them, and slide sideways briefly.
    if (this.stuck.update(time, pos.x, pos.y, speed > 0)) {
      this.stuckEvents++
      this.stuckStreak = time - this.lastStuckAt < 4500 ? Math.min(4, this.stuckStreak + 1) : 1
      this.lastStuckAt = time
      const dir = this.path[0] ?? target
      const dx = dir.x - pos.x
      const dy = dir.y - pos.y
      const d = Math.hypot(dx, dy) || 1
      const goal = tileIndexAt(this.grid, target.x, target.y)
      for (let k = -this.stuckStreak; k <= this.stuckStreak; k++) {
        const bx = pos.x + (dx / d) * this.grid.tile * 0.9 + (-dy / d) * k * this.grid.tile
        const by = pos.y + (dy / d) * this.grid.tile * 0.9 + (dx / d) * k * this.grid.tile
        const tile = tileIndexAt(this.grid, bx, by)
        if (tile !== goal) this.blocked.set(tile, time + this.opts.blockMs)
      }
      this.path = []
      this.nextRepathAt = 0
      this.sidestepSign = -this.sidestepSign
      this.sidestepUntil = time + 320 + 120 * this.stuckStreak
    }
    if (time < this.sidestepUntil) {
      const dx = target.x - pos.x
      const dy = target.y - pos.y
      const d = Math.hypot(dx, dy) || 1
      return { vx: ((-dy / d) * this.sidestepSign) * speed, vy: ((dx / d) * this.sidestepSign) * speed, mode: 'sidestep', replanned: false }
    }

    if (corridorClear(this.grid, pos, target, this.opts.halfWidth, extra)) {
      this.path = []
      this.goalTile = -1
      return toward(target, 'direct')
    }

    const goalTile = tileIndexAt(this.grid, target.x, target.y)
    const wantsPlan =
      this.path.length === 0 || (time >= this.nextRepathAt && goalTile !== this.goalTile) || time >= this.nextRepathAt + 4000
    let replanned = false
    if (wantsPlan && (!budget || budget.left > 0 || this.path.length === 0)) {
      if (budget) budget.left--
      const raw = findPath(this.grid, pos, target, { extraBlocked: extra, maxNodes: this.opts.maxNodes })
      this.plans++
      replanned = true
      this.goalTile = goalTile
      this.nextRepathAt = time + this.opts.repathMs + (this.id % 5) * 60
      if (raw) this.path = smoothPath(this.grid, pos, raw, this.opts.halfWidth, extra)
      else {
        this.path = []
        this.nextRepathAt = time + 1200
        return toward(target, 'none', true)
      }
    }

    while (this.path.length > 0 && Math.hypot(this.path[0].x - pos.x, this.path[0].y - pos.y) < this.opts.waypointRadius) this.path.shift()
    if (this.path.length === 0) return toward(target, 'direct', replanned)
    return toward(this.path[0], 'path', replanned)
  }
}
