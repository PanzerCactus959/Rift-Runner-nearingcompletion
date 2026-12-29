import { useEffect, useRef } from 'react'
import type { RiftMap } from '@/game/systems/map'
import type { Vec2 } from '@/game/types'

interface Props {
  map: RiftMap
  playerPos?: Vec2 | null
  /** Internal canvas width in px. Height follows the map aspect ratio. */
  width?: number
  className?: string
}

/** 2D canvas render of the Rift layout from the map system. Used as the camp preview and the live minimap. */
export function MiniMap({ map, playerPos, width = 320, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const height = Math.round((width * map.pixelHeight) / map.pixelWidth)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const k = width / map.pixelWidth
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = '#0d1612'
    ctx.fillRect(0, 0, width, height)

    const tile = map.pixelWidth / map.width
    map.tiles.forEach((kind, i) => {
      if (kind === 0) return
      ctx.fillStyle = ['', '#4a3a2c', '#3a4258', '#2a3224', '#12303a'][kind]
      ctx.fillRect((i % map.width) * tile * k, Math.floor(i / map.width) * tile * k, tile * k + 0.5, tile * k + 0.5)
    })

    const dot = Math.max(2, 26 * k)
    ctx.fillStyle = '#1b3a2b'
    for (const t of map.trees) ctx.fillRect(t.x * k - dot / 2, t.y * k - dot / 2, dot, dot)

    if (map.boss) {
      ctx.strokeStyle = '#b4483f'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(map.boss.x * k, map.boss.y * k, map.boss.arena.r * k, 0, Math.PI * 2)
      ctx.stroke()
      ctx.fillStyle = '#b4483f'
      ctx.fillRect(map.boss.x * k - 2, map.boss.y * k - 2, 4, 4)
    }

    // Portal
    ctx.strokeStyle = '#7fd7e8'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(map.extraction.x * k, map.extraction.y * k, Math.max(5, 60 * k), 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#a8ecf7'
    ctx.fillRect(map.extraction.x * k - 2, map.extraction.y * k - 2, 4, 4)

    // Entry point
    ctx.fillStyle = '#8c97b0'
    ctx.fillRect(map.playerStart.x * k - 3, map.playerStart.y * k - 3, 6, 6)

    if (playerPos) {
      ctx.fillStyle = '#080b13'
      ctx.beginPath()
      ctx.arc(playerPos.x * k, playerPos.y * k, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e0c488'
      ctx.beginPath()
      ctx.arc(playerPos.x * k, playerPos.y * k, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [map, playerPos, width, height])

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={className}
      role="img"
      aria-label="Rift map: forest layout, entry point and extraction portal"
    />
  )
}
