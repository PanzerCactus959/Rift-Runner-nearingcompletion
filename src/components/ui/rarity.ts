import type { Rarity } from '@/game/types'

/** One colour per rarity, matching the Tailwind `rarity` palette. */
export const RARITY_HEX: Record<Rarity, string> = {
  common: '#9aa3b5',
  uncommon: '#6f9a64',
  rare: '#5b8bb8',
  epic: '#9477c4',
  legendary: '#d99a3f',
}

export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
}

export const RARITY_TEXT: Record<Rarity, string> = {
  common: 'text-rarity-common',
  uncommon: 'text-rarity-uncommon',
  rare: 'text-rarity-rare',
  epic: 'text-rarity-epic',
  legendary: 'text-rarity-legendary',
}
