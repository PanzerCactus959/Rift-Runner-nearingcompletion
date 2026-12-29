import { useAccount } from 'wagmi'
import { arcTestnet } from 'viem/chains'

export interface WalletStatus {
  isConnected: boolean
  isConnecting: boolean
  address?: `0x${string}`
  isOnArc: boolean
}

/**
 * Read-only view of the wallet. Phase 1 never gates gameplay on this and never
 * sends a transaction from it.
 */
export function useWalletStatus(): WalletStatus {
  const { address, isConnected, isConnecting, chainId } = useAccount()
  return { isConnected, isConnecting, address, isOnArc: chainId === arcTestnet.id }
}

export const shortAddress = (addr: string) => `${addr.slice(0, 6)}…${addr.slice(-4)}`
