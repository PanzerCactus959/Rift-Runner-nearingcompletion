import type { Hunter } from '../types'

export const MAX_LEVEL = 30

/** XP required to advance from `level` to `level + 1`. */
export function xpForNextLevel(level: number): number {
  return Math.round(40 * Math.pow(level, 1.5))
}

export interface XpResult {
  hunter: Hunter
  levelsGained: number
}

export function applyXp(hunter: Hunter, gained: number): XpResult {
  let { level, xp } = hunter
  let levelsGained = 0
  xp += gained
  while (level < MAX_LEVEL && xp >= xpForNextLevel(level)) {
    xp -= xpForNextLevel(level)
    level += 1
    levelsGained += 1
  }
  if (level >= MAX_LEVEL) xp = 0
  return { hunter: { ...hunter, level, xp }, levelsGained }
}
