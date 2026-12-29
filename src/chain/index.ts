import { arcTestnet } from 'viem/chains'
import { buildAddressExplorerUrl, getUsdc } from '@/onchain-facts'
import { unavailableArcServices } from './unavailable'

export * from './types'
export { NotConfiguredError } from './unavailable'

/** Active service set. Swap for real implementations once contracts exist. */
export const arcServices = unavailableArcServices

export const ARC_NETWORK = {
  name: arcTestnet.name,
  chainId: arcTestnet.id,
  usdcAddress: getUsdc(arcTestnet.id)?.address,
  explorerAddressUrl: (address: string) => buildAddressExplorerUrl(arcTestnet.id, address),
} as const
