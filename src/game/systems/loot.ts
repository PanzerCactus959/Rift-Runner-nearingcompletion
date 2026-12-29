import type { ItemStack, MonsterDef } from '../types'
import { randInt, type Rng } from './rng'

/** Rolls a monster's loot table. Each entry rolls independently. */
export function rollLoot(monster: MonsterDef, rng: Rng, luck = 0): ItemStack[] {
  const drops: ItemStack[] = []
  for (const entry of monster.loot) {
    if (rng() < Math.min(1, entry.chance * (1 + luck))) {
      drops.push({ itemId: entry.itemId, qty: randInt(rng, entry.min, entry.max) })
    }
  }
  return drops
}
