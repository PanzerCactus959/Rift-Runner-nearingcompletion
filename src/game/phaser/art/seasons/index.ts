import type { SeasonTheme } from '../../../types'
import type { ObjectArt } from '../objects'
import { terrainArt } from './objects'
import { seasonProps } from './props'

export const SEASON_THEMES: readonly SeasonTheme[] = ['spring', 'summer', 'autumn', 'winter']

/** Every seasonal world sprite: terrain (trees, bushes, rocks) and landmark props for all four seasons. */
export const SEASON_OBJECT_ART: ObjectArt[] = SEASON_THEMES.flatMap((t) => [...terrainArt(t), ...seasonProps(t)])

/** Texture key of a seasonal object. Variants wrap so any map variant has art. */
export function seasonKey(theme: SeasonTheme, kind: 'tree' | 'bush' | 'rock' | 'prop', variant: number | string): string {
  const count = { tree: 3, bush: 2, rock: 2, prop: 1 }[kind]
  const v = typeof variant === 'number' ? variant % count : variant
  return `${theme}-${kind}-${v}`
}
