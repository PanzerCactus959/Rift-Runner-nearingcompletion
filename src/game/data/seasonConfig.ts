/**
 * Seasonal map progression. Everything that decides whether a map is open, and how hard it is meant to be,
 * is here. Change a number here and the Seasonal World page, the Rift picker and the tests follow.
 *
 * Unlocking uses three independent gates so that no single stat (such as a rare Hero's high power) skips progress:
 *   1. the lead Hero's LEVEL (rarity does not change level),
 *   2. Squad Power (derived from the real combat stats),
 *   3. completing the previous map (an extraction from it).
 * Boss completion gates are supported but empty until the seasonal bosses exist (a later stage).
 */
export interface SeasonProgressionRule {
  mapId: string
  /** Level the lead Hero must have reached. */
  minLeadLevel: number
  /** Maps that must have been completed (extracted from at least once). */
  requiresCompleted: string[]
  /** Maps whose boss must have been defeated. Empty until bosses exist. */
  requiresBossDefeated: string[]
  /** Level the map is balanced for (shown as a recommendation, not a gate). */
  recommendedLevel: number
}

export const SEASON_PROGRESSION = {
  /** The unlock Squad Power is this share of the derived recommended power. */
  powerGateShare: 0.8,
  rules: [
    { mapId: 'blooming-wilds', minLeadLevel: 1, requiresCompleted: [], requiresBossDefeated: [], recommendedLevel: 3 },
    { mapId: 'sunscorched-expanse', minLeadLevel: 6, requiresCompleted: ['blooming-wilds'], requiresBossDefeated: [], recommendedLevel: 8 },
    { mapId: 'hollow-harvest', minLeadLevel: 11, requiresCompleted: ['sunscorched-expanse'], requiresBossDefeated: [], recommendedLevel: 14 },
    { mapId: 'frostbound-reach', minLeadLevel: 18, requiresCompleted: ['hollow-harvest'], requiresBossDefeated: [], recommendedLevel: 24 },
  ] satisfies SeasonProgressionRule[],
} as const
