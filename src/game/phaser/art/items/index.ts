import type { Ctx } from '../draw'
import { ITEM_CELL, paintItem, type ItemPainter } from './kit'
import { GEAR_PAINTERS } from './gear'
import { MISC_PAINTERS } from './misc'
import { SEASONAL_PAINTERS } from './seasonal'
import { WEAPON_PAINTERS } from './weapons'

export { ITEM_CELL }

/** One painter per item id. Every item in the catalogue must appear here (enforced by tests). */
export const ITEM_PAINTERS: Record<string, ItemPainter> = {
  ...WEAPON_PAINTERS,
  ...GEAR_PAINTERS,
  ...MISC_PAINTERS,
  ...SEASONAL_PAINTERS,
}

export const ITEM_ART_IDS = Object.keys(ITEM_PAINTERS)

export function hasItemArt(itemId: string): boolean {
  return itemId in ITEM_PAINTERS
}

/** Draw one item into the 16x16 cell at `ox`. Used by React, Phaser and the previews. */
export function drawItem(ctx: Ctx, ox: number, itemId: string) {
  const painter = ITEM_PAINTERS[itemId]
  if (!painter) throw new Error(`No item art for ${itemId}`)
  paintItem(ctx, ox, painter)
}
