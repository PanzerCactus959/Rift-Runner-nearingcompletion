import { useEffect, useRef } from 'react'
import { drawHeroSheet } from '@/game/phaser/art/heroes/sheet'
import {
  HERO_CELL, HERO_FRAME_COUNT, STATE_FPS, STATE_FRAMES, STATE_LOOPS, heroFrameIndex,
  type HeroFacing, type HeroState,
} from '@/game/phaser/art/heroes/types'
import type { HunterClassId } from '@/game/types'
import { cn } from '@/lib/cn'

const sheets = new Map<HunterClassId, HTMLCanvasElement>()

/** The class sheet, drawn once per class with the same code Phaser uses. */
export function heroSheet(classId: HunterClassId): HTMLCanvasElement {
  const hit = sheets.get(classId)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = HERO_CELL * HERO_FRAME_COUNT
  canvas.height = HERO_CELL
  const ctx = canvas.getContext('2d')
  if (ctx) drawHeroSheet(ctx, classId)
  sheets.set(classId, canvas)
  return canvas
}

interface Crop {
  x: number
  y: number
  w: number
  h: number
}

interface CanvasProps {
  classId: HunterClassId
  state?: HeroState
  facing?: HeroFacing
  /** Part of the 32x32 cell to show. Default: the whole cell. */
  crop?: Crop
  /** On-screen width in px. Use whole multiples of the crop width for crisp pixels. */
  width: number
  className?: string
  /** Play non-looping states again after a short pause. Default true. */
  replay?: boolean
  label?: string
}

const FULL: Crop = { x: 0, y: 0, w: HERO_CELL, h: HERO_CELL }
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function SpriteCanvas({ classId, state = 'idle', facing = 'down', crop = FULL, width, className, replay = true, label }: CanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.imageSmoothingEnabled = false
    const sheet = heroSheet(classId)
    const frames = STATE_FRAMES[state]
    const loops = STATE_LOOPS[state]
    const still = reducedMotion()
    const draw = (k: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(sheet, heroFrameIndex(facing, state, k) * HERO_CELL + crop.x, crop.y, crop.w, crop.h, 0, 0, crop.w, crop.h)
    }
    draw(still ? (state === 'death' ? frames - 1 : 0) : 0)
    if (still) return
    const frameMs = 1000 / STATE_FPS[state]
    const holdMs = 700
    const cycle = loops ? frames * frameMs : frames * frameMs + holdMs
    const start = performance.now()
    const run = { handle: 0, last: -1 }
    const tick = (now: number) => {
      const t = now - start
      let k: number
      if (loops) k = Math.floor(t / frameMs) % frames
      else if (replay) k = Math.min(frames - 1, Math.floor((t % cycle) / frameMs))
      else k = Math.min(frames - 1, Math.floor(t / frameMs))
      if (k !== run.last) {
        run.last = k
        draw(k)
      }
      run.handle = requestAnimationFrame(tick)
    }
    run.handle = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(run.handle)
  }, [classId, state, facing, crop.x, crop.y, crop.w, crop.h, replay])

  return (
    <canvas
      ref={ref}
      width={crop.w}
      height={crop.h}
      role="img"
      aria-label={label ?? `${classId} ${state} animation`}
      className={cn('pixelated shrink-0', className)}
      style={{ width, height: (width * crop.h) / crop.w }}
    />
  )
}

/** A hero's animated pixel art at any state and facing. `scale` multiplies the 32 px cell. */
export function HeroSprite({
  classId, state, facing, scale = 4, className, replay, label,
}: { classId: HunterClassId; state?: HeroState; facing?: HeroFacing; scale?: number; className?: string; replay?: boolean; label?: string }) {
  return <SpriteCanvas classId={classId} state={state} facing={facing} width={HERO_CELL * scale} className={className} replay={replay} label={label} />
}

const PORTRAIT_CROP: Crop = { x: 4, y: 3, w: 24, h: 24 }

/** Framed bust of a hero: the idle animation cropped to head and shoulders on a class-tinted backdrop. */
export function HeroPortrait({ classId, accent, size = 96, name }: { classId: HunterClassId; accent: string; size?: number; name: string }) {
  return (
    <div
      className="relative shrink-0 overflow-hidden rounded-md border border-gold/25"
      style={{ width: size, height: size, background: `radial-gradient(circle at 50% 38%, ${accent}33 0%, #0c111d 72%)` }}
    >
      <SpriteCanvas classId={classId} state="idle" facing="down" crop={PORTRAIT_CROP} width={size} label={`${name} portrait`} />
    </div>
  )
}
