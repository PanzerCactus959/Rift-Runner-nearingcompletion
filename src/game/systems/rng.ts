/**
 * Small seeded RNG (mulberry32) so Rift maps and loot rolls are reproducible
 * in tests. This is gameplay randomness only, never used for anything onchain.
 */
export type Rng = () => number

export function createRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function randomSeed(): number {
  return Math.floor(Math.random() * 0xffffffff)
}

export function randInt(rng: Rng, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min
}

export function pickWeighted<T>(rng: Rng, entries: { item: T; weight: number }[]): T {
  const total = entries.reduce((sum, e) => sum + e.weight, 0)
  let roll = rng() * total
  for (const entry of entries) {
    roll -= entry.weight
    if (roll <= 0) return entry.item
  }
  return entries[entries.length - 1].item
}
