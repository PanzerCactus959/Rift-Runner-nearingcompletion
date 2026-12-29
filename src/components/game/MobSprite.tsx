import { useEffect, useRef } from 'react'
import { getMonster } from '@/game/data/monsters'
import { MOB_ART, MOB_FRAMES, drawMobSheet, type MobArt } from '@/game/phaser/art/monsters'
import { SEASON_MOB_ART } from '@/game/phaser/art/seasons/monsters'

const sheets = new Map<string, HTMLCanvasElement>()
const ALL: MobArt[] = [...MOB_ART, ...SEASON_MOB_ART]

export function mobArtFor(monsterId: string): MobArt {
  const key = getMonster(monsterId).spriteKey
  const art = ALL.find((a) => a.key === key)
  if (!art) throw new Error(`No art for ${monsterId}`)
  return art
}

/** A monster's sheet, drawn once with the same code Phaser uses. */
export function mobSheet(art: MobArt): HTMLCanvasElement {
  const hit = sheets.get(art.key)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = art.cellW * MOB_FRAMES
  canvas.height = art.cellH
  const ctx = canvas.getContext('2d')
  if (ctx) drawMobSheet(ctx, art)
  sheets.set(art.key, canvas)
  return canvas
}

/** A monster's idle animation. Pixel art, drawn at an integer scale so every pixel stays square. */
export function MobSprite({ monsterId, scale = 3, className }: { monsterId: string; scale?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const art = mobArtFor(monsterId)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const sheet = mobSheet(art)
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const cursor = { frame: 0 }
    const draw = () => {
      ctx.imageSmoothingEnabled = false
      ctx.clearRect(0, 0, art.cellW, art.cellH)
      ctx.drawImage(sheet, cursor.frame * art.cellW, 0, art.cellW, art.cellH, 0, 0, art.cellW, art.cellH)
    }
    draw()
    if (reduced) return
    const id = window.setInterval(() => {
      cursor.frame = (cursor.frame + 1) % 2
      draw()
    }, 420)
    return () => window.clearInterval(id)
  }, [art])
  return (
    <canvas
      ref={ref}
      width={art.cellW}
      height={art.cellH}
      role="img"
      aria-label={getMonster(monsterId).name}
      className={className}
      style={{ width: art.cellW * scale, height: art.cellH * scale, imageRendering: 'pixelated' }}
    />
  )
}
