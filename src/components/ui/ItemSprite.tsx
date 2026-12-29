import { drawItem, ITEM_CELL } from '@/game/phaser/art/items'
import { cn } from '@/lib/cn'

const cache = new Map<string, string>()

/** The item's pixel art as a PNG data URL. Drawn once per item with the same code Phaser uses. */
export function itemSpriteUrl(itemId: string): string {
  const hit = cache.get(itemId)
  if (hit) return hit
  const canvas = document.createElement('canvas')
  canvas.width = ITEM_CELL
  canvas.height = ITEM_CELL
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  drawItem(ctx, 0, itemId)
  const url = canvas.toDataURL('image/png')
  cache.set(itemId, url)
  return url
}

/**
 * An item's own artwork. `size` should be a multiple of 18 (36, 54, 72, 108) so every art pixel
 * stays a crisp square.
 */
export function ItemSprite({ itemId, size = 54, className }: { itemId: string; size?: number; className?: string }) {
  return (
    <img
      src={itemSpriteUrl(itemId)}
      width={size}
      height={size}
      alt=""
      draggable={false}
      className={cn('pixelated select-none', className)}
      style={{ width: size, height: size }}
    />
  )
}
