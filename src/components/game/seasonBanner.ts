import { getMonster } from '@/game/data/monsters'
import { getRift } from '@/game/data/rifts'
import { SEASON_BY_ID } from '@/game/data/seasons'
import { LT, drawGround } from '@/game/phaser/art/ground'
import { OBJECT_ART, drawObjectSheet, type ObjectArt } from '@/game/phaser/art/objects'
import { SEASON_OBJECT_ART, seasonKey } from '@/game/phaser/art/seasons'
import { generateRiftMap } from '@/game/systems/map'
import { mobArtFor, mobSheet } from './MobSprite'

const BANNER_W = 192
const BANNER_H = 96
const cache = new Map<string, string>()
const sheets = new Map<string, HTMLCanvasElement>()
const BY_KEY = new Map<string, ObjectArt>([...OBJECT_ART, ...SEASON_OBJECT_ART].map((a) => [a.key, a]))

function objectSheet(art: ObjectArt): HTMLCanvasElement {
  const hit = sheets.get(art.key)
  if (hit) return hit
  const c = document.createElement('canvas')
  c.width = art.w * art.frames
  c.height = art.h
  const ctx = c.getContext('2d')
  if (ctx) drawObjectSheet(ctx, art)
  sheets.set(art.key, c)
  return c
}

/**
 * Pixel-art banner for a seasonal map: a real slice of the generated world (ground, trees, props) with the
 * map's own monsters in front. Same art code as the game, drawn once per map.
 */
export function seasonBannerUrl(mapId: string): string {
  const hit = cache.get(mapId)
  if (hit) return hit
  const def = SEASON_BY_ID.get(mapId)
  if (!def) return ''
  const map = generateRiftMap(getRift(mapId), 11)
  const ground = document.createElement('canvas')
  ground.width = map.width * LT
  ground.height = map.height * LT
  const gctx = ground.getContext('2d')
  if (!gctx) return ''
  drawGround(gctx, map)

  const out = document.createElement('canvas')
  out.width = BANNER_W
  out.height = BANNER_H
  const ctx = out.getContext('2d')
  if (!ctx) return ''
  ctx.imageSmoothingEnabled = false
  const x0 = Math.round(map.width * LT * 0.5 - BANNER_W / 2)
  const y0 = Math.round(map.height * LT * 0.42 - BANNER_H / 2)
  ctx.drawImage(ground, x0, y0, BANNER_W, BANNER_H, 0, 0, BANNER_W, BANNER_H)

  const items: { y: number; draw: () => void }[] = []
  const put = (key: string, wx: number, wy: number) => {
    const art = BY_KEY.get(key)
    if (!art) return
    const px = wx / 2 - x0
    const py = wy / 2 - y0
    if (px < -40 || px > BANNER_W + 40 || py < -10 || py > BANNER_H + 60) return
    items.push({ y: py, draw: () => ctx.drawImage(objectSheet(art), 0, 0, art.w, art.h, Math.round(px - art.w / 2), Math.round(py - art.baseY), art.w, art.h) })
  }
  for (const t of map.trees) put(seasonKey(def.theme, 'tree', t.variant), t.x, t.y + 8)
  for (const b of map.bushes) put(seasonKey(def.theme, 'bush', b.variant), b.x, b.y)
  for (const r of map.rocks) put(seasonKey(def.theme, 'rock', r.variant), r.x, r.y)
  for (const p of map.props) put(`${def.theme}-prop-${p.kind.slice(-1)}`, p.x, p.y + 14)
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw())

  // Foreground: the map's three monsters.
  def.monsters.forEach((id, i) => {
    const art = mobArtFor(id)
    const x = 36 + i * 60 - art.cellW / 2
    const y = BANNER_H - 6 - art.cellH * art.anchorY
    ctx.drawImage(mobSheet(art), 0, 0, art.cellW, art.cellH, Math.round(x), Math.round(y), art.cellW, art.cellH)
  })
  void getMonster
  const url = out.toDataURL('image/png')
  cache.set(mapId, url)
  return url
}
