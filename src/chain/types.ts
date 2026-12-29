/**
 * Arc integration contracts for Rift Runners.
 *
 * Phase 1 defines the shape only. No contract is deployed, nothing here sends a
 * transaction, and the game never reads wallet or NFT state to gate play.
 * Phase 2+ replaces `unavailableArcServices` with real implementations that
 * satisfy these interfaces.
 */
import type { HunterClassId } from '@/game/types'

export type Address = `0x${string}`

/** Raw USDC amount in the token's own decimals (see `@/onchain-money`). */
export type UsdcRaw = bigint

export type ServiceState = 'not-configured' | 'ready'

export interface ServiceStatus {
  state: ServiceState
  /** Human readable explanation shown in the UI when not ready. */
  detail: string
}

export interface OwnedHunter {
  tokenId: bigint
  classId: HunterClassId
  level: number
}

/** Future Hunter NFT collection. Ownership is never required for dev play. */
export interface HunterNftService {
  status(): ServiceStatus
  getOwnedHunters(owner: Address): Promise<OwnedHunter[]>
}

export interface PresaleTier {
  id: string
  label: string
  priceUsdc: UsdcRaw
  /** Packs that can ever be sold in this tier. */
  allocation: number
  sold: number
  remaining: number
  hunterNftsPerPack: number
}

export interface PresaleTotals {
  packsAllocated: number
  packsSold: number
  packsRemaining: number
  /** Hunter NFTs the presale allocates in total. */
  presaleNftAllocation: number
  hunterNftLifetimeCap: number
  /** Monotonic lifetime mint counter. Burns never decrease it. */
  totalLifetimeMinted: number
  /** Lifetime capacity that is neither allocated nor minted. */
  unallocatedNftCapacity: number
  /** Owner approval and sales switch. Both stay false until the owner approves. */
  approved: boolean
  salesEnabled: boolean
}

export interface PresaleStatus extends ServiceStatus {
  tiers: PresaleTier[]
  totals: PresaleTotals
}

/** Future presale. `purchase` must only ever be called from an explicit user action. */
export interface PresaleService {
  status(): PresaleStatus
  purchase(tierId: string, quantity: number): Promise<{ txHash: `0x${string}` }>
}

export interface RunReceipt {
  riftId: string
  outcome: 'extracted' | 'dead'
  /** Items kept after settlement. */
  items: { itemId: string; qty: number }[]
}

/** Future onchain settlement of extracted loot. */
export interface ExtractionSettlementService {
  status(): ServiceStatus
  settle(receipt: RunReceipt): Promise<{ txHash: `0x${string}` }>
}

export interface ArcServices {
  hunterNft: HunterNftService
  presale: PresaleService
  settlement: ExtractionSettlementService
}
