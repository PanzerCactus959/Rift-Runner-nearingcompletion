import { STARTER_EQUIPMENT } from './items'
import type { HunterClassId, Rarity } from '../types'

/**
 * Everything that tunes Hero rarity, Squad Power and squad rules lives here and nowhere else.
 * `systems/power.ts` is the only code that turns these numbers into power.
 */
export const POWER_CONFIG = {
  /**
   * A reference hit used to value defense: the Hollow Revenant's attack, the common heavy hit
   * in Forgotten Forest.
   */
  refHit: 20,
  /** Damage multiplier of a critical hit. Kept equal to PLAYER_COMBAT (a test enforces it). */
  critMultiplier: 1.75,
  /**
   * Support Aura: the share of each support Hero's attack, health and defense granted to the lead
   * during an expedition. Squad Power is the power of the lead with this aura applied, so the number
   * describes exactly what the lead fights with.
   */
  supportWeight: 0.25,
  /** XP split after an expedition: the lead gets all of it, other active Heroes this share. */
  xpShare: { lead: 1, support: 0.5 },
  /** Multiplier on a Hero's class base plus level growth for attack, health, defense and stamina. */
  rarityMultiplier: { common: 1, uncommon: 1.06, rare: 1.12, epic: 1.2, legendary: 1.3 } satisfies Record<Rarity, number>,
  /** A squad may hold only one Hero of each class. */
  uniqueClassPerSquad: true,
  /** The reference Hero that scores exactly `baselinePower`. */
  baseline: {
    classId: 'warrior' as HunterClassId,
    level: 1,
    rarity: 'common' as Rarity,
    equipment: STARTER_EQUIPMENT,
  },
  baselinePower: 100,
}
