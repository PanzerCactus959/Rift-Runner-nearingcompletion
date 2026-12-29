import { getItem } from '@/game/data/items'
import type { ItemSlot as EquipSlot } from '@/game/types'
import { cn } from '@/lib/cn'
import { useItemPreview, type PreviewContext } from './ItemPreview'
import { ItemSprite } from './ItemSprite'
import { RARITY_HEX } from './rarity'

export { RARITY_TEXT } from './rarity'

/**
 * Pixel layout of a slot (px). The quantity badge sits on the bottom-right corner and only
 * ever overlaps the transparent margin around the art (see scripts/test-items.ts).
 */
export const SLOT_LAYOUT = {
  slot: 68,
  sprite: 54,
  badgeHeight: 14,
  badgeOverhang: 5,
  /** Transparent border inside the 16x16 art cell, scaled to screen pixels (1 art px x 3). */
  artMargin: 3,
} as const

/** Shown, faded, in empty equipment slots so players know what goes where. */
const GHOST: Record<EquipSlot, string> = {
  weapon: 'rusted-longsword',
  offhand: 'oak-buckler',
  helm: 'iron-cap',
  armor: 'padded-jerkin',
  boots: 'worn-boots',
  trinket: 'silver-band',
}

interface Props {
  itemId?: string
  qty?: number
  selected?: boolean
  /** Equipment slot name; draws a faded silhouette when empty. */
  ghost?: EquipSlot
  label?: string
  /** Custom click handler. Without one, a slot with `context` opens the item preview. */
  onClick?: () => void
  /** Which actions the item preview should offer. Defaults to read-only `info`. */
  context?: PreviewContext
  className?: string
  /** Dim the slot, e.g. for items that were lost. */
  dim?: boolean
}

/** One inventory or equipment cell. Empty when `itemId` is undefined. */
export function ItemSlot({ itemId, qty, selected, ghost, label, onClick, context = 'info', className, dim }: Props) {
  const preview = useItemPreview()
  const handleClick = onClick ?? (itemId ? () => preview.open({ itemId, context, qty }) : undefined)
  const def = itemId ? getItem(itemId) : undefined
  const style = {
    width: SLOT_LAYOUT.slot,
    height: SLOT_LAYOUT.slot,
    '--rarity': def ? RARITY_HEX[def.rarity] : '#2a344d',
  } as React.CSSProperties
  const cls = cn(
    'item-slot relative inline-flex shrink-0 items-center justify-center',
    def ? 'item-slot-filled' : 'item-slot-empty',
    selected && 'ring-2 ring-gold ring-offset-2 ring-offset-night',
    dim && 'opacity-60',
    handleClick && def && 'cursor-pointer',
    className,
  )
  const body = (
    <>
      {def?.rarity === 'legendary' && <span className="item-shimmer-layer" aria-hidden />}
      {def ? (
        <ItemSprite itemId={def.id} size={SLOT_LAYOUT.sprite} className="item-art relative z-10" />
      ) : ghost ? (
        <ItemSprite itemId={GHOST[ghost]} size={SLOT_LAYOUT.sprite} className="opacity-[0.16] [filter:grayscale(1)_brightness(1.6)]" />
      ) : (
        label && <span className="label text-[9px] text-steel">{label}</span>
      )}
      {def && qty !== undefined && qty > 1 && (
        <span
          className="absolute z-20 flex min-w-[20px] items-center justify-center rounded-sm border border-void bg-void px-1 font-pixel text-[12px] leading-none tabular-nums text-bone shadow-[0_0_0_1px_var(--rarity)]"
          style={{
            height: SLOT_LAYOUT.badgeHeight,
            right: -SLOT_LAYOUT.badgeOverhang,
            bottom: -SLOT_LAYOUT.badgeOverhang,
          }}
          aria-label={`${qty} items`}
        >
          {qty}
        </span>
      )}
    </>
  )
  if (!def || !handleClick) {
    return (
      <div className={cls} style={style} data-rarity={def?.rarity} title={def?.name}>
        {body}
      </div>
    )
  }
  return (
    <button
      type="button"
      className={cls}
      style={style}
      data-rarity={def.rarity}
      title={def.name}
      aria-label={`${def.name}${qty && qty > 1 ? `, quantity ${qty}` : ''}. ${def.rarity}. Open details`}
      onClick={handleClick}
    >
      {body}
    </button>
  )
}
