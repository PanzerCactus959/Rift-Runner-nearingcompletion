/**
 * Generator for the four seasonal maps. Forgotten Forest has its own generator (`map.ts`); this one never
 * touches it. Same output shape, so the scene, navigation and minimap work unchanged.
 */
import { SEASON_BY_ID, type SeasonMapDef } from '../data/seasons'
import type { RiftDef, Vec2 } from '../types'
import type { Decor, DecorKind, GroundLoot, Landmark, MonsterSpawn, Placed, Prop, RiftMap, SpawnZone, TileKind, Zone } from './map'
import { createRng, pickWeighted } from './rng'
import { TILE } from './tile'

const DECOR_MIX: Record<string, [DecorKind, number][]> = {
  spring: [['flowers', 6], ['tuft', 3], ['leaves', 1], ['moss', 1]],
  summer: [['tuft', 3], ['moss', 3], ['bones', 1]],
  autumn: [['leaves', 7], ['bones', 1], ['puddle', 1], ['tuft', 1]],
  winter: [['tuft', 4], ['puddle', 2], ['bones', 1], ['moss', 1]],
}

const CACHE_LOOT = [
  { itemId: 'healing-draught', qty: 2, weight: 3 },
  { itemId: 'greater-draught', qty: 1, weight: 1 },
]

export function generateSeasonMap(rift: RiftDef, seed: number): RiftMap {
  const def = SEASON_BY_ID.get(rift.id)
  if (!def) throw new Error(`No seasonal map definition for ${rift.id}`)
  return build(def, seed)
}

function build(def: SeasonMapDef, seed: number): RiftMap {
  const rng = createRng(seed ^ 0x51ed270b)
  const { width, height } = def
  const idx = (x: number, y: number) => y * width + x
  const inBounds = (x: number, y: number) => x >= 1 && y >= 1 && x < width - 1 && y < height - 1
  const toPx = (t: number) => t * TILE + TILE / 2
  const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y)

  const tiles: TileKind[] = Array.from({ length: width * height }, () => 0)
  const ground = tiles.map(() => Math.floor(rng() * 6))
  const solid: boolean[] = Array.from({ length: width * height }, () => false)
  const reserved = new Set<number>()

  const startTile = { x: 3, y: Math.floor(height / 2) }
  const portalTile = { x: width - 5, y: Math.round(7 + rng() * (height - 14)) }

  // ---- paths
  const pathPoints: Vec2[] = []
  const setPath = (x: number, y: number) => {
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]] as const) {
      const tx = x + dx
      const ty = y + dy
      if (!inBounds(tx, ty)) continue
      tiles[idx(tx, ty)] = 1
      reserved.add(idx(tx, ty))
    }
    pathPoints.push({ x, y })
  }
  const carve = (a: Vec2, b: Vec2) => {
    const len = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y))
    const steps = Math.ceil(len * 1.6)
    const phase = rng() * Math.PI * 2
    const nx = -(b.y - a.y) / len
    const ny = (b.x - a.x) / len
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const off = Math.sin(t * Math.PI * 2.5 + phase) * 2.2 * Math.sin(t * Math.PI)
      setPath(Math.round(a.x + (b.x - a.x) * t + nx * off), Math.round(a.y + (b.y - a.y) * t + ny * off))
    }
  }
  const mid = { x: Math.round(width * 0.5), y: Math.round(height * 0.5 + (rng() - 0.5) * 6) }
  carve(startTile, mid)
  carve(mid, portalTile)
  const mainPath = [...pathPoints]
  const zoneTiles = def.zones.map((z) => ({ z, c: { x: Math.round(z.fx * width), y: Math.round(z.fy * height) } }))
  for (const { c } of zoneTiles) {
    const nearest = mainPath.reduce((best, p) => (dist(p, c) < dist(best, c) ? p : best), mainPath[0])
    carve(c, nearest)
  }

  // ---- plazas, reserved clearings and feature terrain
  const disc = (c: Vec2, r: number, fn: (x: number, y: number, d: number) => void) => {
    for (let y = Math.floor(c.y - r); y <= Math.ceil(c.y + r); y++)
      for (let x = Math.floor(c.x - r); x <= Math.ceil(c.x + r); x++) {
        const d = Math.hypot(x - c.x, y - c.y)
        if (inBounds(x, y) && d <= r) fn(x, y, d)
      }
  }
  disc(portalTile, 3, (x, y) => {
    tiles[idx(x, y)] = 2
    reserved.add(idx(x, y))
  })
  disc(startTile, 2.4, (x, y) => {
    tiles[idx(x, y)] = 2
    reserved.add(idx(x, y))
  })
  disc(portalTile, 6, (x, y) => reserved.add(idx(x, y)))
  disc(startTile, 6, (x, y) => reserved.add(idx(x, y)))
  for (const { z, c } of zoneTiles) {
    if (!z.patch) continue
    disc(c, z.r * 0.6, (x, y, d) => {
      if (tiles[idx(x, y)] === 0 && d <= z.r * (0.34 + 0.26 * rng())) tiles[idx(x, y)] = 4
    })
  }

  // ---- landmarks (solid) and glowing props
  const props: Prop[] = []
  const landmarks: Landmark[] = []
  const groundLoot: GroundLoot[] = []
  for (const l of def.landmarks) {
    const t = { x: Math.round(l.fx * width) + Math.round((rng() - 0.5) * 2), y: Math.round(l.fy * height) + Math.round((rng() - 0.5) * 2) }
    if (!inBounds(t.x, t.y)) continue
    props.push({ x: toPx(t.x), y: toPx(t.y), kind: l.prop, variant: 0 })
    solid[idx(t.x, t.y)] = true
    disc(t, 2.2, (x, y) => reserved.add(idx(x, y)))
    landmarks.push({ id: l.id, name: l.name, kind: 'feature', x: toPx(t.x), y: toPx(t.y) })
    groundLoot.push({ x: toPx(t.x) + 34, y: toPx(t.y) + 26, itemId: pickWeighted(rng, CACHE_LOOT.map((c) => ({ item: c.itemId, weight: c.weight }))), qty: 1, chest: true })
  }
  const free = (x: number, y: number) => inBounds(x, y) && !reserved.has(idx(x, y)) && !solid[idx(x, y)] && tiles[idx(x, y)] !== 1
  const glowCount = Math.max(8, Math.round((width * height) / 150))
  for (let i = 0, placed = 0; placed < glowCount && i < glowCount * 6; i++) {
    const x = 3 + Math.floor(rng() * (width - 6))
    const y = 3 + Math.floor(rng() * (height - 6))
    if (!free(x, y)) continue
    props.push({ x: toPx(x) + Math.round((rng() - 0.5) * 12), y: toPx(y) + Math.round((rng() - 0.5) * 12), kind: 'feature-d', variant: 0 })
    reserved.add(idx(x, y))
    placed++
  }

  // ---- trees, bushes and rocks
  const trees: Placed[] = []
  const bushes: Placed[] = []
  const rocks: Placed[] = []
  const addTree = (x: number, y: number) => {
    trees.push({ x: toPx(x) + Math.round((rng() - 0.5) * 8), y: toPx(y) + Math.round((rng() - 0.5) * 8), variant: Math.floor(rng() * 3) })
    solid[idx(x, y)] = true
  }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const edge = Math.min(x, y, width - 1 - x, height - 1 - y)
      if (edge > 2) continue
      const p = edge === 0 ? 1 : edge === 1 ? 0.65 : 0.25
      if (!solid[idx(x, y)] && rng() < p) addTree(x, y)
    }
  const groves = Math.round(((width * height) / 60) * def.treeDensity)
  for (let g = 0; g < groves; g++) {
    const cx = 4 + Math.floor(rng() * (width - 8))
    const cy = 4 + Math.floor(rng() * (height - 8))
    const n = 2 + Math.floor(rng() * 4)
    for (let k = 0; k < n; k++) {
      const x = cx + Math.round((rng() - 0.5) * 4)
      const y = cy + Math.round((rng() - 0.5) * 4)
      if (free(x, y)) addTree(x, y)
    }
  }
  const singles = Math.round(((width * height) / 45) * def.treeDensity)
  for (let i = 0; i < singles; i++) {
    const x = 3 + Math.floor(rng() * (width - 6))
    const y = 3 + Math.floor(rng() * (height - 6))
    if (free(x, y)) addTree(x, y)
  }
  const bushCount = Math.round((width * height) / 16)
  for (let i = 0; i < bushCount; i++) {
    const x = 2 + Math.floor(rng() * (width - 4))
    const y = 2 + Math.floor(rng() * (height - 4))
    if (!inBounds(x, y) || solid[idx(x, y)] || tiles[idx(x, y)] === 1 || tiles[idx(x, y)] === 2) continue
    bushes.push({ x: toPx(x) + Math.round((rng() - 0.5) * 14), y: toPx(y) + Math.round((rng() - 0.5) * 14), variant: Math.floor(rng() * 2) })
  }
  const rockCount = Math.round((width * height) / 50)
  for (let i = 0; i < rockCount; i++) {
    const x = 3 + Math.floor(rng() * (width - 6))
    const y = 3 + Math.floor(rng() * (height - 6))
    if (!free(x, y)) continue
    const variant = rng() < 0.4 ? 1 : 0
    rocks.push({ x: toPx(x), y: toPx(y), variant })
    solid[idx(x, y)] = true
  }

  // ---- ground decals
  const decor: Decor[] = []
  const mix = DECOR_MIX[def.theme].map(([kind, weight]) => ({ item: kind, weight }))
  const decorCount = Math.round((width * height) / 4)
  for (let i = 0; i < decorCount; i++) {
    const x = Math.floor(rng() * width)
    const y = Math.floor(rng() * height)
    if (tiles[idx(x, y)] === 2) continue
    decor.push({ x: x * TILE + Math.round(rng() * TILE), y: y * TILE + Math.round(rng() * TILE), kind: pickWeighted(rng, mix), variant: Math.floor(rng() * 4) })
  }

  // ---- monsters
  const playerStart = { x: toPx(startTile.x), y: toPx(startTile.y) }
  const extraction = { x: toPx(portalTile.x), y: toPx(portalTile.y) }
  const monsters: MonsterSpawn[] = []
  const spawnZones: SpawnZone[] = []
  const zones: Zone[] = []
  for (const { z, c } of zoneTiles) {
    zones.push({ id: z.id, name: z.name, kind: 'wild', x: toPx(c.x), y: toPx(c.y), r: z.r * TILE })
    if (!z.count || !z.table) continue
    spawnZones.push({ id: z.id, x: toPx(c.x), y: toPx(c.y), r: z.r * TILE, count: z.count, table: z.table })
    const choices = z.table.map((e) => ({ item: e.monsterId, weight: e.weight }))
    for (let n = 0, tries = 0; n < z.count && tries < z.count * 40; tries++) {
      const a = rng() * Math.PI * 2
      const d = Math.sqrt(rng()) * z.r * TILE
      const x = toPx(c.x) + Math.cos(a) * d
      const y = toPx(c.y) + Math.sin(a) * d
      const tx = Math.floor(x / TILE)
      const ty = Math.floor(y / TILE)
      if (!inBounds(tx, ty) || solid[idx(tx, ty)]) continue
      if (dist({ x, y }, playerStart) < TILE * 11 || dist({ x, y }, extraction) < TILE * 7) continue
      monsters.push({ monsterId: pickWeighted(rng, choices), x, y })
      n++
    }
  }

  // ---- loose materials on the ground
  const lootPool = [...def.materials.map((m) => ({ item: m, weight: 3 })), { item: 'healing-draught', weight: 2 }]
  for (let i = 0, placed = 0; placed < 8 && i < 200; i++) {
    const x = 5 + Math.floor(rng() * (width - 10))
    const y = 5 + Math.floor(rng() * (height - 10))
    if (!free(x, y) || dist({ x: toPx(x), y: toPx(y) }, playerStart) < TILE * 6) continue
    groundLoot.push({ x: toPx(x), y: toPx(y), itemId: pickWeighted(rng, lootPool), qty: 1, chest: false })
    placed++
  }

  return {
    seed,
    riftId: def.id,
    width,
    height,
    pixelWidth: width * TILE,
    pixelHeight: height * TILE,
    playerStart,
    extraction,
    tiles,
    ground,
    solid,
    trees,
    bushes,
    rocks,
    ruins: [],
    props,
    decor,
    groundLoot,
    zones,
    landmarks,
    spawnZones,
    monsters,
    boss: null,
    biome: def.theme,
  }
}
