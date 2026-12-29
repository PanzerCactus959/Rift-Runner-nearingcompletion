import { getItem } from '../data/items'
import type { Equipment, ItemSlot, ItemStack } from '../types'

/** Field Inventory: what you carry inside a Rift. Lost on death. */
export const BACKPACK_SLOTS = 16
/** Secure Inventory: what extraction banks. */
export const STASH_SLOTS = 80

export interface AddResult {
  items: ItemStack[]
  /** Quantity that did not fit. */
  overflow: number
}

/** Pure: returns a new list. Stackables merge; non-stackables take one slot each. */
export function addItem(items: ItemStack[], itemId: string, qty: number, maxSlots: number): AddResult {
  const def = getItem(itemId)
  const next = items.map((s) => ({ ...s }))
  let remaining = qty

  if (def.stackable) {
    const existing = next.find((s) => s.itemId === itemId)
    if (existing) {
      existing.qty += remaining
      return { items: next, overflow: 0 }
    }
    if (next.length < maxSlots) {
      next.push({ itemId, qty: remaining })
      return { items: next, overflow: 0 }
    }
    return { items: next, overflow: remaining }
  }

  while (remaining > 0 && next.length < maxSlots) {
    next.push({ itemId, qty: 1 })
    remaining -= 1
  }
  return { items: next, overflow: remaining }
}

export function removeItem(items: ItemStack[], itemId: string, qty = 1): ItemStack[] {
  const next: ItemStack[] = []
  let toRemove = qty
  for (const stack of items) {
    if (stack.itemId === itemId && toRemove > 0) {
      const take = Math.min(stack.qty, toRemove)
      toRemove -= take
      if (stack.qty - take > 0) next.push({ ...stack, qty: stack.qty - take })
    } else {
      next.push({ ...stack })
    }
  }
  return next
}

export function countItem(items: ItemStack[], itemId: string): number {
  return items.filter((s) => s.itemId === itemId).reduce((sum, s) => sum + s.qty, 0)
}

/** Merge a whole list into another, respecting capacity. Returns what did not fit. */
export function mergeInto(target: ItemStack[], incoming: ItemStack[], maxSlots: number) {
  let items = target
  const overflow: ItemStack[] = []
  for (const stack of incoming) {
    const res = addItem(items, stack.itemId, stack.qty, maxSlots)
    items = res.items
    if (res.overflow > 0) overflow.push({ itemId: stack.itemId, qty: res.overflow })
  }
  return { items, overflow }
}

export interface TransferPlan {
  /** Inventory after the transfer. */
  items: ItemStack[]
  /** What actually moved. */
  transferred: ItemStack[]
  /** What did not fit. Must be kept somewhere safe, never discarded. */
  overflow: ItemStack[]
}

/** Checks capacity before moving items: nothing is dropped, anything that does not fit is reported. */
export function planTransfer(target: ItemStack[], incoming: ItemStack[], maxSlots: number): TransferPlan {
  let items = target
  const transferred: ItemStack[] = []
  const overflow: ItemStack[] = []
  for (const stack of incoming) {
    const res = addItem(items, stack.itemId, stack.qty, maxSlots)
    items = res.items
    const moved = stack.qty - res.overflow
    if (moved > 0) transferred.push({ itemId: stack.itemId, qty: moved })
    if (res.overflow > 0) overflow.push({ itemId: stack.itemId, qty: res.overflow })
  }
  return { items, transferred, overflow }
}

export interface EquipResult {
  stash: ItemStack[]
  equipment: Equipment
}

/** Moves an item from the stash into its slot; any previous item goes back to the stash. */
export function equipItem(stash: ItemStack[], equipment: Equipment, itemId: string): EquipResult | null {
  const def = getItem(itemId)
  if (def.kind !== 'equipment' || !def.slot) return null
  if (!stash.some((s) => s.itemId === itemId)) return null

  let nextStash = removeItem(stash, itemId, 1)
  const previous = equipment[def.slot]
  if (previous) {
    const res = addItem(nextStash, previous, 1, STASH_SLOTS)
    if (res.overflow > 0) return null
    nextStash = res.items
  }
  return { stash: nextStash, equipment: { ...equipment, [def.slot]: itemId } }
}

export function unequipSlot(stash: ItemStack[], equipment: Equipment, slot: ItemSlot): EquipResult | null {
  const itemId = equipment[slot]
  if (!itemId) return null
  const res = addItem(stash, itemId, 1, STASH_SLOTS)
  if (res.overflow > 0) return null
  const nextEquipment = { ...equipment }
  delete nextEquipment[slot]
  return { stash: res.items, equipment: nextEquipment }
}

export function totalValue(items: ItemStack[]): number {
  return items.reduce((sum, s) => sum + getItem(s.itemId).value * s.qty, 0)
}
