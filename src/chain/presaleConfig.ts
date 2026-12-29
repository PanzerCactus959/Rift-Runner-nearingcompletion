/**
 * Rift Runners Presale: FINAL SUPPLY ALLOCATION (owner supplied).
 *
 * Exactly 600 Packs across five tiers, no expansion. Every Pack holds a fixed number
 * of Hunter NFTs; the Hunter NFT lifetime hard cap is 5,000.
 *
 * Changing any number in this file changes what players are told they can buy. A
 * test pins the final table so an edit cannot slip through unnoticed: update that
 * test only with the owner's written approval.
 *
 * `approved` and `salesEnabled` stay false until the owner explicitly approves. No
 * UI path sets them. Nothing here talks to a wallet, a chain or a payment service.
 */
import { parseUsdc } from '@/onchain-money'

export type PresaleTierId = 'starter' | 'adventurer' | 'elite' | 'champion' | 'founder'

export interface PresaleTierConfig {
  readonly id: PresaleTierId
  readonly label: string
  /** Packs that can ever be sold in this tier. */
  readonly allocation: number
  /** Price per Pack in USDC base units (see `@/onchain-money`). */
  readonly priceUsdc: bigint
  readonly hunterNftsPerPack: number
}

export interface PresaleConfig {
  /** Lifetime Pack cap across all tiers. Never expands. */
  readonly maxPacksLifetime: number
  /** Lifetime Hunter NFT hard cap. Burning never restores capacity. */
  readonly hunterNftLifetimeCap: number
  /** Owner has approved this configuration for sale. */
  readonly approved: boolean
  /** Sales are open. Requires `approved`. */
  readonly salesEnabled: boolean
  /** Permanent Hero Gacha is account-bound and never mints or consumes NFT supply. */
  readonly gachaConsumesNftSupply: false
  readonly tiers: readonly PresaleTierConfig[]
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    for (const v of Object.values(value as Record<string, unknown>)) deepFreeze(v)
  }
  return value
}

export const PRESALE_CONFIG: PresaleConfig = deepFreeze({
  maxPacksLifetime: 600,
  hunterNftLifetimeCap: 5000,
  approved: false,
  salesEnabled: false,
  gachaConsumesNftSupply: false as const,
  tiers: [
    { id: 'starter', label: 'Starter', allocation: 240, priceUsdc: parseUsdc('5'), hunterNftsPerPack: 1 },
    { id: 'adventurer', label: 'Adventurer', allocation: 150, priceUsdc: parseUsdc('10'), hunterNftsPerPack: 2 },
    { id: 'elite', label: 'Elite', allocation: 100, priceUsdc: parseUsdc('20'), hunterNftsPerPack: 3 },
    { id: 'champion', label: 'Champion', allocation: 70, priceUsdc: parseUsdc('40'), hunterNftsPerPack: 5 },
    { id: 'founder', label: 'Founder', allocation: 40, priceUsdc: parseUsdc('80'), hunterNftsPerPack: 10 },
  ] as const,
})
