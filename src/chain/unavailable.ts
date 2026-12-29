import type { ArcServices, PresaleStatus, ServiceStatus } from './types'
import { createPresaleState, presaleSnapshot } from './presaleLedger'

export class NotConfiguredError extends Error {
  constructor(service: string) {
    super(`${service} is not configured yet. Onchain features arrive in a later phase.`)
    this.name = 'NotConfiguredError'
  }
}

const notConfigured = (detail: string): ServiceStatus => ({ state: 'not-configured', detail })

/**
 * Supply figures come from the local simulation ledger because no contract exists.
 * Nothing has been sold, and nothing can be: sales are disabled until the owner approves.
 */
function presaleStatus(): PresaleStatus {
  const s = presaleSnapshot(createPresaleState())
  return {
    ...notConfigured('Presale contract not deployed. Supply figures are the local simulation ledger. Sales are disabled until the owner approves.'),
    tiers: s.tiers.map((t) => ({
      id: t.id,
      label: t.label,
      priceUsdc: t.priceUsdc,
      allocation: t.allocation,
      sold: t.sold,
      remaining: t.remaining,
      hunterNftsPerPack: t.hunterNftsPerPack,
    })),
    totals: {
      packsAllocated: s.packsAllocated,
      packsSold: s.packsSold,
      packsRemaining: s.packsRemaining,
      presaleNftAllocation: s.presaleNftAllocation,
      hunterNftLifetimeCap: s.hunterNftLifetimeCap,
      totalLifetimeMinted: s.totalLifetimeMinted,
      unallocatedNftCapacity: s.unallocatedNftCapacity,
      approved: s.approved,
      salesEnabled: s.salesEnabled,
    },
  }
}

/**
 * Phase 1 services. Reads return empty data, writes throw. Nothing here ever
 * touches a wallet or a chain, so no transaction can be created by accident.
 */
export const unavailableArcServices: ArcServices = {
  hunterNft: {
    status: () => notConfigured('Hunter NFT contract not deployed.'),
    getOwnedHunters: () => Promise.resolve([]),
  },
  presale: {
    status: presaleStatus,
    purchase: () => Promise.reject(new NotConfiguredError('Presale')),
  },
  settlement: {
    status: () => notConfigured('Extraction settlement contract not deployed.'),
    settle: () => Promise.reject(new NotConfiguredError('Extraction settlement')),
  },
}
