import type { HunterClassId, Rarity } from '../types'

/** The Hero every new profile starts with. */
export const STARTER_HERO_ID = 'hero-warrior-starter'
export const STARTER_HERO_CLASS: HunterClassId = 'warrior'

/**
 * Extra Heroes a brand-new profile starts with. EMPTY on purpose: only the Warrior is owned
 * at the start. Add entries here to test squads without using the Dev panel; they are never
 * added to an existing save.
 */
export const TEST_DEFAULT_HEROES: { classId: HunterClassId; rarity: Rarity }[] = []
