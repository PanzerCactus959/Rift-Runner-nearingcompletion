import type { HunterClass, HunterClassId } from '../types'

export const HUNTER_CLASSES: HunterClass[] = [
  {
    id: 'warrior',
    name: 'Warrior',
    role: 'Frontline bruiser',
    description:
      'Armoured veteran of the border wars. Trades speed for staying power and punishes anything that gets close.',
    signature: 'Heavy melee arc that hits every enemy in front of the blade.',
    status: 'playable',
    baseStats: { maxHp: 120, maxStamina: 100, attack: 14, defense: 5, speed: 150, critChance: 0.08 },
    growth: { maxHp: 14, maxStamina: 4, attack: 2, defense: 1 },
    accent: '#c9a45c',
    weaponTypes: ['sword', 'axe'],
    offhand: true,
  },
  {
    id: 'assassin',
    name: 'Assassin',
    role: 'Burst skirmisher',
    description: 'Fast and fragile. Slips between packs, strikes weak points and leaves before the Rift reacts.',
    signature: 'High critical chance and a long, cheap dash.',
    status: 'placeholder',
    baseStats: { maxHp: 85, maxStamina: 130, attack: 12, defense: 2, speed: 180, critChance: 0.22 },
    growth: { maxHp: 9, maxStamina: 6, attack: 2, defense: 0 },
    accent: '#9477c4',
    weaponTypes: ['dagger'],
    offhand: false,
  },
  {
    id: 'mage',
    name: 'Mage',
    role: 'Ranged caster',
    description: 'Draws power from the Rift itself. Devastating at range, helpless when cornered.',
    signature: 'Rift bolts that pierce lines of enemies.',
    status: 'placeholder',
    baseStats: { maxHp: 75, maxStamina: 110, attack: 18, defense: 1, speed: 145, critChance: 0.1 },
    growth: { maxHp: 8, maxStamina: 5, attack: 3, defense: 0 },
    accent: '#5b8bb8',
    weaponTypes: ['staff'],
    offhand: false,
  },
  {
    id: 'ranger',
    name: 'Ranger',
    role: 'Mobile marksman',
    description: 'Scout of the deep forest. Reads the terrain, kites predators and finds the safest path to extraction.',
    signature: 'Long-range arrows and a wide view of the Rift.',
    status: 'placeholder',
    baseStats: { maxHp: 95, maxStamina: 120, attack: 13, defense: 3, speed: 165, critChance: 0.14 },
    growth: { maxHp: 10, maxStamina: 5, attack: 2, defense: 1 },
    accent: '#6f9a64',
    weaponTypes: ['bow'],
    offhand: false,
  },
  {
    id: 'guardian',
    name: 'Guardian',
    role: 'Fortress support',
    description: 'Shield-bearer who holds the line and keeps the party alive long enough to extract.',
    signature: 'Raised shield absorbs damage while standing ground.',
    status: 'placeholder',
    baseStats: { maxHp: 150, maxStamina: 90, attack: 9, defense: 8, speed: 135, critChance: 0.04 },
    growth: { maxHp: 18, maxStamina: 3, attack: 1, defense: 2 },
    accent: '#8c97b0',
    weaponTypes: ['sword', 'axe'],
    offhand: true,
  },
]

export const DEFAULT_HUNTER_ID: HunterClassId = 'warrior'

export function getHunterClass(id: HunterClassId): HunterClass {
  const found = HUNTER_CLASSES.find((c) => c.id === id)
  if (!found) throw new Error(`Unknown hunter class: ${id}`)
  return found
}
