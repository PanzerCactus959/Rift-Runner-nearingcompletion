import { useWalletStatus, shortAddress } from '@/wallet/useWalletStatus'
import { Badge } from '@/components/ui/Primitives'

/** Shows wallet state without ever gating play on it. */
export function WalletNote() {
  const wallet = useWalletStatus()
  return (
    <div className="flex items-center gap-2 text-xs text-mist">
      <Badge tone={wallet.isConnected ? 'good' : 'muted'}>
        {wallet.isConnected && wallet.address ? shortAddress(wallet.address) : 'No wallet'}
      </Badge>
      <span>Wallet is optional. Dev play needs no wallet, NFT or tokens.</span>
    </div>
  )
}
