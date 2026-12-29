import type { RiftDef, SeasonTheme, Vec2 } from '../types'
import type { Arena } from './boss'
import { createRng, pickWeighted, type Rng } from './rng'
import { TILE } from './tile'
import { generateSeasonMap } from './seasonMap'

export { TILE }

/** grass | forest path | ruin floor | boss arena floor | bog */
export type TileKind = 0 | 1 | 2 | 3 | 4

export interface Placed extends Vec2 {
  variant: number
}
export type RuinKind = 'wall' | 'wall-broken' | 'pillar' | 'rubble' | 'grave'
export interface RuinPiece extends Placed {
  kind: RuinKind
}
export type PropKind =
  | 'stump'
  | 'log'
  | 'mushrooms'
  | 'brazier'
  | 'obelisk'
  | 'well'
  | 'statue'
  | 'standing-stone'
  | 'campfire'
  | 'tent'
  /** Seasonal landmarks (solid) and a decorative glowing prop, drawn from the map's own art set. */
  | 'feature-a'
  | 'feature-b'
  | 'feature-c'
  | 'feature-d'
export interface Prop extends Placed {
  kind: PropKind
}
export type DecorKind = 'leaves' | 'flowers' | 'moss' | 'bones' | 'puddle' | 'tuft'
export interface Decor extends Placed {
  kind: DecorKind
}
export interface GroundLoot extends Vec2 {
  itemId: string
  qty: number
  /** Chests sit inside ruins and camps; plain bags lie in the open. */
  chest: boolean
}
export interface MonsterSpawn extends Vec2 {
  monsterId: string
}
export type ZoneKind = 'glade' | 'grove' | 'bog' | 'camp' | 'ruins' | 'arena' | 'approach' | 'wild'
export interface Zone extends Vec2 {
  id: string
  name: string
  kind: ZoneKind
  r: number
}
export interface Landmark extends Vec2 {
  id: string
  name: string
  kind: 'well' | 'statue' | 'standing-stone' | 'camp' | 'arena' | 'ruins' | 'feature'
}
export interface SpawnZone extends Vec2 {
  id: string
  r: number
  count: number
  table: { monsterId: string; weight: number }[]
}

export interface RiftMap {
  seed: number
  riftId: string
  /** Size in tiles. */
  width: number
  height: number
  /** Size in pixels. */
  pixelWidth: number
  pixelHeight: number
  playerStart: Vec2
  extraction: Vec2
  /** Row-major tile kind. */
  tiles: TileKind[]
  /** Row-major grass art variant 0..5. */
  ground: number[]
  /** Row-major: true where a solid object (tree, wall, pillar...) blocks movement and sight. */
  solid: boolean[]
  trees: Placed[]
  bushes: Placed[]
  rocks: Placed[]
  ruins: RuinPiece[]
  props: Prop[]
  decor: Decor[]
  groundLoot: GroundLoot[]
  zones: Zone[]
  landmarks: Landmark[]
  spawnZones: SpawnZone[]
  monsters: MonsterSpawn[]
  /** Boss arena. Null for Rifts without a boss. */
  boss: { monsterId: string; x: number; y: number; arena: Arena } | null
  /** Set on seasonal maps only. Forest maps leave it out so their data is unchanged. */
  biome?: SeasonTheme
}

const toPx = (tile: number) => tile * TILE + TILE / 2
const dist = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y)

export function pickMonsterId(rift: RiftDef, rng: Rng): string {
  return pickWeighted(
    rng,
    rift.spawnTable.map((e) => ({ item: e.monsterId, weight: e.weight })),
  )
}

type LootTable = { item: { itemId: string; qty: number }; weight: number }[]
const RUIN_LOOT: LootTable = [
  { item: { itemId: 'healing-draught', qty: 2 }, weight: 4 },
  { item: { itemId: 'rift-moss', qty: 2 }, weight: 2 },
  { item: { itemId: 'rift-shard', qty: 1 }, weight: 1 },
  { item: { itemId: 'iron-cap', qty: 1 }, weight: 1 },
  { item: { itemId: 'padded-jerkin', qty: 1 }, weight: 1 },
  { item: { itemId: 'wardens-helm', qty: 1 }, weight: 1 },
  { item: { itemId: 'bone-charm', qty: 1 }, weight: 1 },
]
const OPEN_LOOT: LootTable = [
  { item: { itemId: 'rift-moss', qty: 1 }, weight: 4 },
  { item: { itemId: 'goblin-scrap', qty: 2 }, weight: 4 },
  { item: { itemId: 'wolf-fang', qty: 1 }, weight: 3 },
  { item: { itemId: 'healing-draught', qty: 1 }, weight: 2 },
]

/**
 * Deterministic Forgotten Forest layout: a western glade, a northern pine grove, a
 * southern bog, a goblin camp, three courtyards, a walled boss arena at the heart
 * and an eastern portal approach, joined by winding forest paths.
 */
export function generateRiftMap(rift: RiftDef, seed: number): RiftMap {
  if (rift.theme) return generateSeasonMap(rift, seed)
  const rng = createRng(seed)
  const { width, height } = rift
  const idx = (tx: number, ty: number) => ty * width + tx
  const inBounds = (tx: number, ty: number) => tx >= 0 && ty >= 0 && tx < width && ty < height
  const jit = (n: number) => Math.round((rng() - 0.5) * 2 * n)

  const tiles: TileKind[] = new Array<TileKind>(width * height).fill(0)
  const ground = Array.from({ length: width * height }, () => Math.floor(rng() * 6))
  const reserved = new Set<number>()
  const solid = new Set<number>()

  const startTile = { x: 4, y: Math.floor(height / 2) }
  const portalTile = { x: width - 6, y: 9 + Math.floor(rng() * (height - 18)) }
  const playerStart: Vec2 = { x: toPx(startTile.x), y: toPx(startTile.y) }
  const extraction: Vec2 = { x: toPx(portalTile.x), y: toPx(portalTile.y) }

  const setKind = (tx: number, ty: number, kind: TileKind, reserve = true) => {
    if (!inBounds(tx, ty)) return
    tiles[idx(tx, ty)] = kind
    if (reserve) reserved.add(idx(tx, ty))
  }

  /** Winding trail between two tiles, two tiles wide. */
  const mainPath: Vec2[] = []
  const carve = (a: Vec2, b: Vec2, record = false) => {
    const len = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.y - a.y)))
    const nx = -(b.y - a.y) / len
    const ny = (b.x - a.x) / len
    const amp = Math.min(3, len / 6)
    const phase = rng() * Math.PI * 2
    for (let i = 0; i <= len; i++) {
      const t = i / len
      const off = Math.sin(t * Math.PI * 2.4 + phase) * amp * Math.sin(t * Math.PI)
      const x = Math.round(a.x + (b.x - a.x) * t + nx * off)
      const y = Math.round(a.y + (b.y - a.y) * t + ny * off)
      for (const [dx, dy] of [[0, 0], [0, 1], [1, 0]]) {
        if (inBounds(x + dx, y + dy) && tiles[idx(x + dx, y + dy)] !== 3) setKind(x + dx, y + dy, 1)
      }
      if (record) mainPath.push({ x, y })
    }
  }
  const nearestMain = (p: Vec2): Vec2 =>
    mainPath.reduce((best, m) => (Math.hypot(m.x - p.x, m.y - p.y) < Math.hypot(best.x - p.x, best.y - p.y) ? m : best), mainPath[0])

  // --- Boss arena at the heart of the forest.
  const arenaTile = { x: Math.floor(width / 2), y: Math.floor(height / 2) }
  const arenaTilesR = 8
  const arena: Arena = { x: toPx(arenaTile.x), y: toPx(arenaTile.y), r: (arenaTilesR - 0.8) * TILE }
  const arenaGaps = [0, Math.PI / 2, Math.PI, -Math.PI / 2]

  // --- Main trail: entry -> west arena gate -> east arena gate -> portal.
  carve(startTile, { x: arenaTile.x - arenaTilesR - 1, y: arenaTile.y }, true)
  carve({ x: arenaTile.x + arenaTilesR + 1, y: arenaTile.y }, portalTile, true)

  const ruins: RuinPiece[] = []
  const props: Prop[] = []
  const groundLoot: GroundLoot[] = []
  const guardians: Vec2[] = []
  const zones: Zone[] = []
  const landmarks: Landmark[] = []

  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const dx = tx - arenaTile.x
      const dy = ty - arenaTile.y
      const d = Math.hypot(dx, dy)
      if (d <= arenaTilesR + 3) reserved.add(idx(tx, ty))
      if (d <= arenaTilesR - 0.6) {
        setKind(tx, ty, 3)
      } else if (d <= arenaTilesR + 0.9 && d > arenaTilesR - 0.6) {
        const angle = Math.atan2(dy, dx)
        const gate = arenaGaps.some((g) => Math.abs(Math.atan2(Math.sin(angle - g), Math.cos(angle - g))) < 0.2)
        if (gate) {
          setKind(tx, ty, 3)
          continue
        }
        const slot = Math.round(((angle + Math.PI) / (Math.PI * 2)) * 36)
        const piece: Placed = { x: toPx(tx), y: toPx(ty), variant: Math.floor(rng() * 3) }
        const roll = rng()
        if (slot % 4 === 0) ruins.push({ ...piece, variant: roll < 0.3 ? 1 : 0, kind: 'pillar' })
        else if (roll < 0.5) ruins.push({ ...piece, kind: 'wall' })
        else if (roll < 0.8) ruins.push({ ...piece, kind: 'wall-broken' })
        else {
          ruins.push({ ...piece, kind: 'rubble' })
          continue
        }
        solid.add(idx(tx, ty))
        tiles[idx(tx, ty)] = 3
      }
    }
  }
  for (const [dx, dy] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
    props.push({ x: toPx(arenaTile.x + dx), y: toPx(arenaTile.y + dy), variant: 0, kind: 'brazier' })
  }
  zones.push({ id: 'arena', name: 'The Hollow Heart', kind: 'arena', x: arena.x, y: arena.y, r: arenaTilesR * TILE })
  landmarks.push({ id: 'arena', name: 'The Hollow Heart', kind: 'arena', x: arena.x, y: arena.y })

  // --- Plazas: dirt clearing at the entry, stone plaza around the portal.
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      if (dx * dx + dy * dy <= 10) setKind(portalTile.x + dx, portalTile.y + dy, 2)
      if (dx * dx + dy * dy <= 7) setKind(startTile.x + dx, startTile.y + dy, 1)
    }
  }

  // --- Named areas.
  const gladeC = { x: 11, y: startTile.y }
  const groveC = { x: 30 + jit(2), y: 9 + jit(1) }
  const bogC = { x: 32 + jit(2), y: height - 10 + jit(1) }
  const campC = { x: 12 + jit(1), y: height - 9 + jit(1) }
  zones.push(
    { id: 'glade', name: 'Whispering Glade', kind: 'glade', x: toPx(gladeC.x), y: toPx(gladeC.y), r: 9 * TILE },
    { id: 'grove', name: 'Moonlit Grove', kind: 'grove', x: toPx(groveC.x), y: toPx(groveC.y), r: 9 * TILE },
    { id: 'bog', name: 'Sunken Bog', kind: 'bog', x: toPx(bogC.x), y: toPx(bogC.y), r: 9 * TILE },
    { id: 'camp', name: 'Goblin Camp', kind: 'camp', x: toPx(campC.x), y: toPx(campC.y), r: 5 * TILE },
    { id: 'approach', name: 'Portal Approach', kind: 'approach', x: extraction.x, y: extraction.y, r: 8 * TILE },
  )
  const zoneAt = (x: number, y: number) => zones.find((z) => z.id !== 'arena' && Math.hypot(z.x - x, z.y - y) <= z.r)

  // Bog: muddy water tiles in an irregular blob.
  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      if (tiles[idx(tx, ty)] !== 0 || reserved.has(idx(tx, ty))) continue
      const d = Math.hypot(tx - bogC.x, ty - bogC.y)
      if (d < 7 && d < 3 + rng() * 5) tiles[idx(tx, ty)] = 4
    }
  }

  // --- Courtyards, each with a chest and a revenant guardian.
  const siteCentres = [
    { x: 14 + jit(2), y: 9 + jit(1), name: 'Mossbound Courtyard' },
    { x: width - 16 + jit(2), y: 11 + jit(1), name: 'Ashen Courtyard' },
    { x: width - 17 + jit(2), y: height - 11 + jit(1), name: 'Drowned Courtyard' },
  ]
  for (const site of siteCentres) {
    const halfW = 3
    const halfH = 2
    const perimeter: { tx: number; ty: number; corner: boolean }[] = []
    for (let dy = -halfH - 1; dy <= halfH + 1; dy++) {
      for (let dx = -halfW - 1; dx <= halfW + 1; dx++) {
        const edgeX = Math.abs(dx) === halfW + 1
        const edgeY = Math.abs(dy) === halfH + 1
        const tx = site.x + dx
        const ty = site.y + dy
        if (!inBounds(tx, ty)) continue
        if (edgeX || edgeY) perimeter.push({ tx, ty, corner: edgeX && edgeY })
        else setKind(tx, ty, 2)
      }
    }
    const sides = perimeter.filter((p) => !p.corner)
    const gaps = new Set<number>()
    while (gaps.size < 2) gaps.add(Math.floor(rng() * sides.length))
    const gapTiles = new Set(Array.from(gaps).map((g) => idx(sides[g].tx, sides[g].ty)))
    for (const p of perimeter) {
      const i = idx(p.tx, p.ty)
      reserved.add(i)
      if (tiles[i] === 1) continue
      const piece: Placed = { x: toPx(p.tx), y: toPx(p.ty), variant: Math.floor(rng() * 3) }
      if (p.corner) {
        ruins.push({ ...piece, kind: 'pillar' })
        solid.add(i)
      } else if (gapTiles.has(i)) {
        if (rng() < 0.5) ruins.push({ ...piece, kind: 'rubble' })
      } else {
        const roll = rng()
        if (roll < 0.5) {
          ruins.push({ ...piece, kind: 'wall' })
          solid.add(i)
        } else if (roll < 0.85) {
          ruins.push({ ...piece, kind: 'wall-broken' })
          solid.add(i)
        } else ruins.push({ ...piece, kind: 'rubble' })
      }
    }
    const centre: Vec2 = { x: toPx(site.x), y: toPx(site.y) }
    groundLoot.push({ ...centre, ...pickWeighted(rng, RUIN_LOOT), chest: true })
    ruins.push({ x: toPx(site.x - 2), y: toPx(site.y + 1), variant: Math.floor(rng() * 2), kind: 'grave' })
    ruins.push({ x: toPx(site.x + 2), y: toPx(site.y - 1), variant: Math.floor(rng() * 2), kind: 'grave' })
    props.push({ x: toPx(site.x - halfW), y: toPx(site.y - halfH), variant: 0, kind: 'brazier' })
    props.push({ x: toPx(site.x + halfW), y: toPx(site.y + halfH), variant: 0, kind: 'brazier' })
    guardians.push({ x: toPx(site.x + 1), y: toPx(site.y) })
    zones.push({ id: `ruins-${zones.length}`, name: site.name, kind: 'ruins', x: centre.x, y: centre.y, r: 5 * TILE })
    landmarks.push({ id: `ruins-${landmarks.length}`, name: site.name, kind: 'ruins', ...centre })
    carve(nearestMain(site), { x: site.x, y: site.y + (nearestMain(site).y < site.y ? -halfH - 1 : halfH + 1) })
  }

  // --- Goblin camp: campfire, tents, chest.
  setKind(campC.x, campC.y, 1)
  for (let dy = -3; dy <= 3; dy++) {
    for (let dx = -3; dx <= 3; dx++) if (dx * dx + dy * dy <= 8) setKind(campC.x + dx, campC.y + dy, 1)
  }
  props.push({ x: toPx(campC.x), y: toPx(campC.y), variant: 0, kind: 'campfire' })
  for (const [dx, dy] of [[-3, -2], [3, -2], [0, 3]]) {
    props.push({ x: toPx(campC.x + dx), y: toPx(campC.y + dy), variant: 0, kind: 'tent' })
    solid.add(idx(campC.x + dx, campC.y + dy))
  }
  groundLoot.push({ x: toPx(campC.x + 2), y: toPx(campC.y + 1), ...pickWeighted(rng, RUIN_LOOT), chest: true })
  landmarks.push({ id: 'camp', name: 'Goblin Camp', kind: 'camp', x: toPx(campC.x), y: toPx(campC.y) })
  carve(nearestMain(campC), { x: campC.x, y: campC.y - 3 })

  // --- Landmarks: well, fallen knight, circle of standing stones.
  const wellT = { x: 17 + jit(1), y: startTile.y - 7 + jit(1) }
  const statueT = { x: bogC.x - 8, y: bogC.y - 4 + jit(1) }
  const stonesT = groveC
  for (const t of [wellT, statueT]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) reserved.add(idx(t.x + dx, t.y + dy))
  props.push({ x: toPx(wellT.x), y: toPx(wellT.y), variant: 0, kind: 'well' })
  props.push({ x: toPx(statueT.x), y: toPx(statueT.y), variant: 0, kind: 'statue' })
  solid.add(idx(wellT.x, wellT.y))
  solid.add(idx(statueT.x, statueT.y))
  landmarks.push({ id: 'well', name: 'The Old Well', kind: 'well', x: toPx(wellT.x), y: toPx(wellT.y) })
  landmarks.push({ id: 'statue', name: 'The Fallen Knight', kind: 'statue', x: toPx(statueT.x), y: toPx(statueT.y) })
  landmarks.push({ id: 'stones', name: 'Circle of Whispers', kind: 'standing-stone', x: toPx(stonesT.x), y: toPx(stonesT.y) })
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) reserved.add(idx(stonesT.x + dx, stonesT.y + dy))
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    const sx = Math.round(stonesT.x + Math.cos(a) * 3)
    const sy = Math.round(stonesT.y + Math.sin(a) * 2.4)
    props.push({ x: toPx(sx), y: toPx(sy), variant: i % 2, kind: 'standing-stone' })
    solid.add(idx(sx, sy))
  }
  for (const w of [wellT, statueT]) carve(nearestMain(w), { x: w.x, y: w.y + 2 })
  carve(nearestMain(stonesT), { x: stonesT.x, y: stonesT.y + 3 })

  // --- Portal fittings: obelisks and braziers.
  props.push({ x: toPx(startTile.x + 2), y: toPx(startTile.y - 3), variant: 0, kind: 'brazier' })
  props.push({ x: toPx(startTile.x + 2), y: toPx(startTile.y + 4), variant: 0, kind: 'brazier' })
  for (const [dx, dy] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) {
    props.push({ x: toPx(portalTile.x + dx), y: toPx(portalTile.y + dy), variant: 0, kind: 'obelisk' })
    solid.add(idx(portalTile.x + dx, portalTile.y + dy))
  }

  // --- Forest cover. Tree style follows the area: dead trees in the bog, pines in the grove.
  const trees: Placed[] = []
  const bushes: Placed[] = []
  const rocks: Placed[] = []
  const freeTile = (tx: number, ty: number) => inBounds(tx, ty) && !reserved.has(idx(tx, ty)) && !solid.has(idx(tx, ty))
  const jitter = () => (rng() - 0.5) * 14
  const treeVariantAt = (x: number, y: number) => {
    const zone = zoneAt(x, y)
    if (zone?.kind === 'bog') return rng() < 0.65 ? 2 : Math.floor(rng() * 2)
    if (zone?.kind === 'grove') return rng() < 0.7 ? 1 : 0
    return [0, 0, 1, 2, 3, 3][Math.floor(rng() * 6)]
  }

  for (let ty = 0; ty < height; ty++) {
    for (let tx = 0; tx < width; tx++) {
      const edge = Math.min(tx, ty, width - 1 - tx, height - 1 - ty)
      if (edge > 2 || reserved.has(idx(tx, ty))) continue
      if (rng() > (edge === 0 ? 1 : edge === 1 ? 0.8 : 0.3)) continue
      trees.push({ x: toPx(tx) + jitter(), y: toPx(ty) + jitter() * 0.6, variant: [0, 1, 3, 1, 3, 2][Math.floor(rng() * 6)] })
      solid.add(idx(tx, ty))
    }
  }
  const groveCount = Math.floor((width * height) / 50)
  for (let g = 0; g < groveCount; g++) {
    const cx = 4 + Math.floor(rng() * (width - 8))
    const cy = 4 + Math.floor(rng() * (height - 8))
    const size = 2 + Math.floor(rng() * 5)
    for (let i = 0; i < size; i++) {
      const tx = cx + Math.floor(rng() * 5) - 2
      const ty = cy + Math.floor(rng() * 5) - 2
      const p = { x: toPx(tx), y: toPx(ty) }
      if (!freeTile(tx, ty) || dist(p, playerStart) < TILE * 6 || dist(p, extraction) < TILE * 6) continue
      trees.push({ x: p.x + jitter(), y: p.y + jitter() * 0.6, variant: treeVariantAt(p.x, p.y) })
      solid.add(idx(tx, ty))
    }
  }
  const scatter = (count: number, place: (tx: number, ty: number) => void) => {
    for (let i = 0; i < count; i++) {
      const tx = 3 + Math.floor(rng() * (width - 6))
      const ty = 3 + Math.floor(rng() * (height - 6))
      if (freeTile(tx, ty)) place(tx, ty)
    }
  }
  scatter(Math.floor((width * height) / 14), (tx, ty) =>
    bushes.push({ x: toPx(tx) + jitter(), y: toPx(ty) + jitter(), variant: zoneAt(toPx(tx), toPx(ty))?.kind === 'bog' ? 2 : Math.floor(rng() * 2) }),
  )
  scatter(Math.floor((width * height) / 40), (tx, ty) => {
    const roll = rng()
    rocks.push({ x: toPx(tx) + jitter(), y: toPx(ty) + jitter(), variant: roll < 0.5 ? 0 : roll < 0.85 ? 1 : 2 })
    solid.add(idx(tx, ty))
  })
  scatter(Math.floor((width * height) / 120), (tx, ty) => props.push({ x: toPx(tx), y: toPx(ty), variant: 0, kind: 'stump' }))
  scatter(Math.floor((width * height) / 160), (tx, ty) => {
    props.push({ x: toPx(tx), y: toPx(ty), variant: Math.floor(rng() * 2), kind: 'log' })
    solid.add(idx(tx, ty))
  })
  scatter(Math.floor((width * height) / 90), (tx, ty) =>
    props.push({ x: toPx(tx) + jitter(), y: toPx(ty) + jitter(), variant: Math.floor(rng() * 2), kind: 'mushrooms' }),
  )

  // --- Ground decals, themed by area.
  const decor: Decor[] = []
  const defaultKinds: DecorKind[] = ['tuft', 'tuft', 'tuft', 'leaves', 'flowers', 'moss', 'moss', 'puddle', 'bones']
  const kindsFor = (zone?: Zone): DecorKind[] =>
    zone?.kind === 'bog'
      ? ['puddle', 'puddle', 'moss', 'moss', 'tuft', 'bones']
      : zone?.kind === 'grove'
        ? ['flowers', 'flowers', 'tuft', 'tuft', 'leaves']
        : defaultKinds
  for (let i = 0; i < Math.floor((width * height) / 3); i++) {
    const tx = 1 + Math.floor(rng() * (width - 2))
    const ty = 1 + Math.floor(rng() * (height - 2))
    const x = tx * TILE + rng() * TILE
    const y = ty * TILE + rng() * TILE
    if (tiles[idx(tx, ty)] === 3) continue
    const options = kindsFor(zoneAt(x, y))
    const kind = options[Math.floor(rng() * options.length)]
    if (tiles[idx(tx, ty)] !== 0 && tiles[idx(tx, ty)] !== 4 && (kind === 'flowers' || kind === 'moss' || kind === 'puddle')) continue
    if (kind === 'bones' && rng() < 0.7) continue
    decor.push({ x, y, variant: Math.floor(rng() * 3), kind })
  }

  // --- Loose loot lying in the open.
  for (let placed = 0, tries = 0; placed < 9 && tries < 300; tries++) {
    const tx = 8 + Math.floor(rng() * (width - 16))
    const ty = 5 + Math.floor(rng() * (height - 10))
    const p = { x: toPx(tx), y: toPx(ty) }
    if (!freeTile(tx, ty) || dist(p, playerStart) < TILE * 8) continue
    groundLoot.push({ ...p, ...pickWeighted(rng, OPEN_LOOT), chest: false })
    placed++
  }

  // --- Monster spawn zones.
  const wolves = [{ monsterId: 'dire-wolf', weight: 1 }]
  const goblins = [{ monsterId: 'rift-goblin', weight: 1 }]
  const spawnZones: SpawnZone[] = [
    { id: 'grove-pack', ...pt(groveC), r: 6 * TILE, count: 6, table: wolves },
    { id: 'bog-lurkers', ...pt(bogC), r: 6 * TILE, count: 6, table: [{ monsterId: 'rift-goblin', weight: 3 }, { monsterId: 'dire-wolf', weight: 1 }] },
    { id: 'goblin-camp', ...pt(campC), r: 4 * TILE, count: 5, table: goblins },
    { id: 'wolf-den', x: toPx(20), y: toPx(startTile.y + 12), r: 4 * TILE, count: 3, table: wolves },
    { id: 'heart-patrol-n', x: arena.x, y: arena.y - (arenaTilesR + 6) * TILE, r: 2 * TILE, count: 1, table: [{ monsterId: 'hollow-revenant', weight: 1 }] },
    { id: 'heart-patrol-s', x: arena.x, y: arena.y + (arenaTilesR + 6) * TILE, r: 2 * TILE, count: 1, table: [{ monsterId: 'hollow-revenant', weight: 1 }] },
    { id: 'portal-watch', x: extraction.x - 6 * TILE, y: extraction.y, r: 4 * TILE, count: 4, table: [{ monsterId: 'rift-goblin', weight: 2 }, { monsterId: 'dire-wolf', weight: 1 }] },
  ]
  function pt(t: Vec2): Vec2 {
    return { x: toPx(t.x), y: toPx(t.y) }
  }

  const monsters: MonsterSpawn[] = guardians.map((g) => ({ monsterId: 'hollow-revenant', ...g }))
  for (const zone of spawnZones) {
    let placed = 0
    for (let tries = 0; tries < zone.count * 40 && placed < zone.count; tries++) {
      const angle = rng() * Math.PI * 2
      const radius = Math.sqrt(rng()) * zone.r
      const x = zone.x + Math.cos(angle) * radius
      const y = zone.y + Math.sin(angle) * radius
      const tx = Math.floor(x / TILE)
      const ty = Math.floor(y / TILE)
      if (!inBounds(tx, ty) || solid.has(idx(tx, ty)) || reserved.has(idx(tx, ty)) && tiles[idx(tx, ty)] === 3) continue
      if (dist({ x, y }, playerStart) < TILE * 11 || dist({ x, y }, extraction) < TILE * 7) continue
      if (Math.hypot(x - arena.x, y - arena.y) < (arenaTilesR + 1) * TILE) continue
      monsters.push({ monsterId: pickWeighted(rng, zone.table.map((e) => ({ item: e.monsterId, weight: e.weight }))), x, y })
      placed++
    }
  }

  const solidGrid = Array.from({ length: width * height }, (_, i) => solid.has(i))
  const boss = rift.bossId ? { monsterId: rift.bossId, x: arena.x, y: arena.y, arena } : null

  return {
    seed,
    riftId: rift.id,
    width,
    height,
    pixelWidth: width * TILE,
    pixelHeight: height * TILE,
    playerStart,
    extraction,
    tiles,
    ground,
    solid: solidGrid,
    trees,
    bushes,
    rocks,
    ruins,
    props,
    decor,
    groundLoot,
    zones,
    landmarks,
    spawnZones,
    monsters,
    boss,
  }
}
