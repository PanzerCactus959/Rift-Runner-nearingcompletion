/**
 * Presale supply accounting (pure, no I/O).
 *
 * This is the reference model the Presale contract must reproduce. It tracks sold
 * and remaining Packs per tier, the Hunter NFT lifetime counter, and every purchase.
 *
 * IMPORTANT: browser state is not tamper proof. These rules are only authoritative
 * once enforced by the contract (see docs/presale-contract-spec.md). Nothing here
 * accepts payment: the local ledger just does the counting.
 *
 * Invariants (all hold after every call, accepted or rejected):
 *  I1  sold[tier] <= allocation[tier]
 *  I2  sum(sold) <= maxPacksLifetime (600)
 *  I3  totalLifetimeMinted == sum(sold[tier] * hunterNftsPerPack[tier])   (presale mints only)
 *  I4  totalLifetimeMinted <= hunterNftLifetimeCap (5,000) and never decreases
 *  I5  a purchaseId is granted at most once
 *  I6  no function raises an allocation or the caps
 */
import { PRESALE_CONFIG, type PresaleConfig, type PresaleTierConfig, type PresaleTierId } from './presaleConfig'

export interface PurchaseRequest {
  /** Idempotency key. A repeat of the same id never grants twice. */
  purchaseId: string
  tierId: PresaleTierId
  quantity: number
}

export interface PurchaseRecord {
  purchaseId: string
  tierId: PresaleTierId
  quantity: number
  hunterNfts: number
  totalPriceUsdc: bigint
  at: number
  soldBefore: number
  soldAfter: number
  lifetimeMintedAfter: number
}

export interface PresaleState {
  sold: Record<PresaleTierId, number>
  /** Monotonic. Burns never decrease it. */
  totalLifetimeMinted: number
  totalBurned: number
  purchases: PurchaseRecord[]
}

export type PurchaseRejection =
  | 'invalid-request'
  | 'sales-not-open'
  | 'unknown-tier'
  | 'tier-sold-out'
  | 'exceeds-remaining'
  | 'pack-cap'
  | 'nft-cap'
  | 'purchase-id-reused'

export type PurchaseResult =
  | { ok: true; state: PresaleState; record: PurchaseRecord; duplicate: boolean }
  | { ok: false; reason: PurchaseRejection; message: string }

const REJECT = (reason: PurchaseRejection, message: string): PurchaseResult => ({ ok: false, reason, message })

export function createPresaleState(config: PresaleConfig = PRESALE_CONFIG): PresaleState {
  const sold = {} as Record<PresaleTierId, number>
  for (const t of config.tiers) sold[t.id] = 0
  return { sold, totalLifetimeMinted: 0, totalBurned: 0, purchases: [] }
}

export const totalPacksSold = (state: PresaleState): number => Object.values(state.sold).reduce((a, b) => a + b, 0)

export function tierRemaining(state: PresaleState, tier: PresaleTierConfig): number {
  return tier.allocation - (state.sold[tier.id] ?? 0)
}

/** Hunter NFTs the whole presale can ever allocate. */
export function presaleNftAllocation(config: PresaleConfig = PRESALE_CONFIG): number {
  return config.tiers.reduce((sum, t) => sum + t.allocation * t.hunterNftsPerPack, 0)
}

export function purchasePacks(
  state: PresaleState,
  req: PurchaseRequest,
  now: number,
  config: PresaleConfig = PRESALE_CONFIG,
): PurchaseResult {
  if (typeof req.purchaseId !== 'string' || req.purchaseId.length === 0) return REJECT('invalid-request', 'A purchase id is required.')
  if (!Number.isSafeInteger(req.quantity) || req.quantity < 1) return REJECT('invalid-request', 'Quantity must be a whole number of at least 1.')

  // Idempotency: the same id replays the original result and changes nothing.
  const previous = state.purchases.find((p) => p.purchaseId === req.purchaseId)
  if (previous) {
    if (previous.tierId === req.tierId && previous.quantity === req.quantity) return { ok: true, state, record: previous, duplicate: true }
    return REJECT('purchase-id-reused', 'That purchase id was already used for a different purchase.')
  }

  if (!config.approved || !config.salesEnabled) return REJECT('sales-not-open', 'The presale is not open. It needs explicit owner approval.')

  const tier = config.tiers.find((t) => t.id === req.tierId)
  if (!tier) return REJECT('unknown-tier', 'Unknown Pack tier.')

  const remaining = tierRemaining(state, tier)
  if (remaining <= 0) return REJECT('tier-sold-out', `${tier.label} is sold out.`)
  if (req.quantity > remaining) return REJECT('exceeds-remaining', `Only ${remaining} ${tier.label} Pack${remaining === 1 ? '' : 's'} remain.`)

  if (totalPacksSold(state) + req.quantity > config.maxPacksLifetime) return REJECT('pack-cap', 'The 600 Pack lifetime cap would be exceeded.')

  const nfts = req.quantity * tier.hunterNftsPerPack
  if (state.totalLifetimeMinted + nfts > config.hunterNftLifetimeCap) return REJECT('nft-cap', 'The Hunter NFT lifetime cap would be exceeded.')

  const soldBefore = state.sold[tier.id] ?? 0
  const record: PurchaseRecord = {
    purchaseId: req.purchaseId,
    tierId: tier.id,
    quantity: req.quantity,
    hunterNfts: nfts,
    totalPriceUsdc: tier.priceUsdc * BigInt(req.quantity),
    at: now,
    soldBefore,
    soldAfter: soldBefore + req.quantity,
    lifetimeMintedAfter: state.totalLifetimeMinted + nfts,
  }
  const next: PresaleState = {
    sold: { ...state.sold, [tier.id]: record.soldAfter },
    totalLifetimeMinted: record.lifetimeMintedAfter,
    totalBurned: state.totalBurned,
    purchases: [...state.purchases, record],
  }
  return { ok: true, state: next, record, duplicate: false }
}

/** Burning removes an NFT from circulation but never restores lifetime mint capacity. */
export function recordBurn(state: PresaleState, count: number): PresaleState {
  if (!Number.isSafeInteger(count) || count < 1) return state
  const burned = Math.min(count, state.totalLifetimeMinted - state.totalBurned)
  return { ...state, totalBurned: state.totalBurned + burned }
}

export interface PresaleTierSnapshot {
  id: PresaleTierId
  label: string
  priceUsdc: bigint
  allocation: number
  sold: number
  remaining: number
  hunterNftsPerPack: number
  hunterNftsAllocated: number
}

export interface PresaleSnapshot {
  approved: boolean
  salesEnabled: boolean
  tiers: PresaleTierSnapshot[]
  packsAllocated: number
  packsSold: number
  packsRemaining: number
  presaleNftAllocation: number
  hunterNftLifetimeCap: number
  totalLifetimeMinted: number
  totalBurned: number
  /** Lifetime capacity not allocated to anything. Never auto-allocated or minted. */
  unallocatedNftCapacity: number
}

export function presaleSnapshot(state: PresaleState, config: PresaleConfig = PRESALE_CONFIG): PresaleSnapshot {
  const packsAllocated = config.tiers.reduce((s, t) => s + t.allocation, 0)
  const packsSold = totalPacksSold(state)
  return {
    approved: config.approved,
    salesEnabled: config.salesEnabled,
    tiers: config.tiers.map((t) => ({
      id: t.id,
      label: t.label,
      priceUsdc: t.priceUsdc,
      allocation: t.allocation,
      sold: state.sold[t.id] ?? 0,
      remaining: tierRemaining(state, t),
      hunterNftsPerPack: t.hunterNftsPerPack,
      hunterNftsAllocated: t.allocation * t.hunterNftsPerPack,
    })),
    packsAllocated,
    packsSold,
    packsRemaining: packsAllocated - packsSold,
    presaleNftAllocation: presaleNftAllocation(config),
    hunterNftLifetimeCap: config.hunterNftLifetimeCap,
    totalLifetimeMinted: state.totalLifetimeMinted,
    totalBurned: state.totalBurned,
    unallocatedNftCapacity: config.hunterNftLifetimeCap - presaleNftAllocation(config),
  }
}

/** Static checks on a configuration. Empty list means valid. */
export function validatePresaleConfig(config: PresaleConfig): string[] {
  const errors: string[] = []
  if (config.maxPacksLifetime !== 600) errors.push(`maxPacksLifetime must be 600, got ${config.maxPacksLifetime}`)
  if (config.hunterNftLifetimeCap !== 5000) errors.push(`hunterNftLifetimeCap must be 5000, got ${config.hunterNftLifetimeCap}`)
  if (config.tiers.length !== 5) errors.push(`expected 5 tiers, got ${config.tiers.length}`)
  const ids = new Set<string>()
  let packs = 0
  for (const t of config.tiers) {
    if (ids.has(t.id)) errors.push(`duplicate tier ${t.id}`)
    ids.add(t.id)
    if (!Number.isInteger(t.allocation) || t.allocation < 1) errors.push(`${t.id}: allocation must be a positive integer`)
    if (!Number.isInteger(t.hunterNftsPerPack) || t.hunterNftsPerPack < 1) errors.push(`${t.id}: hunterNftsPerPack must be a positive integer`)
    if (t.priceUsdc <= 0n) errors.push(`${t.id}: price must be positive`)
    packs += t.allocation
  }
  if (packs !== config.maxPacksLifetime) errors.push(`tier allocations total ${packs}, must equal ${config.maxPacksLifetime} exactly`)
  if (presaleNftAllocation(config) > config.hunterNftLifetimeCap) errors.push('presale NFT allocation exceeds the lifetime cap')
  if (config.salesEnabled && !config.approved) errors.push('salesEnabled requires approved')
  if (config.gachaConsumesNftSupply !== false) errors.push('Permanent Gacha must never consume NFT supply')
  return errors
}

/**
 * In-memory presale ledger for local simulation. Each call re-checks the rules against the
 * CURRENT state inside one synchronous commit, which models the atomicity a contract
 * transaction has. Simulated latency happens before the commit, never inside it.
 */
export class LocalPresaleLedger {
  private state: PresaleState
  constructor(
    private readonly config: PresaleConfig = PRESALE_CONFIG,
    initial?: PresaleState,
    private readonly clock: () => number = Date.now,
  ) {
    this.state = initial ?? createPresaleState(config)
  }

  snapshot(): PresaleSnapshot {
    return presaleSnapshot(this.state, this.config)
  }

  get current(): PresaleState {
    return this.state
  }

  async purchase(req: PurchaseRequest, latencyMs = 0): Promise<PurchaseResult> {
    if (latencyMs > 0) await new Promise((r) => setTimeout(r, latencyMs))
    const result = purchasePacks(this.state, req, this.clock(), this.config)
    if (result.ok) this.state = result.state
    return result
  }

  burn(count: number): void {
    this.state = recordBurn(this.state, count)
  }
}
