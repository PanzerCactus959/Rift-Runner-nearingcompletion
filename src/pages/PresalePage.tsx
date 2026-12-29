import { Check, CircleDashed, Lock } from 'lucide-react'
import { formatUsdc } from '@/onchain-money'
import { ConnectKitButton } from 'connectkit'
import { arcServices, ARC_NETWORK } from '@/chain'
import { useWalletStatus, shortAddress } from '@/wallet/useWalletStatus'
import { Badge, Page, PageHeader, Panel } from '@/components/ui/Primitives'

const PREP = [
  { done: true, label: 'Service interfaces for Hunter NFT, presale and extraction settlement defined' },
  { done: true, label: 'Placeholder services return "not configured" and cannot send transactions' },
  { done: true, label: 'Read-only wallet connect available' },
  { done: false, label: 'Presale contract design and review' },
  { done: true, label: 'Final allocation recorded: 600 Packs, five tiers, 1,590 Hunter NFTs (owner approval to open sales still pending)' },
  { done: false, label: 'Contract audit before any deployment' },
]

export default function PresalePage() {
  const wallet = useWalletStatus()
  const presale = arcServices.presale.status()

  return (
    <Page>
      <PageHeader eyebrow="Presale" title="The presale is not open">
        The Pack allocation below is final, but the presale is disabled until the owner explicitly approves it. There is no
        contract yet, nothing can be bought, and no payment is accepted.
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Status">
          <div className="flex items-center gap-3">
            <Lock size={20} className="text-mist" aria-hidden />
            <div>
              <p className="font-display text-lg font-semibold">Disabled: awaiting owner approval</p>
              <p className="text-sm text-mist">{presale.detail}</p>
            </div>
          </div>
          <button type="button" className="btn-primary mt-6 w-full" disabled>
            Presale not available
          </button>
          <p className="mt-3 text-xs leading-relaxed text-mist">
            Rift Runners will never ask you to send funds before a reviewed contract is live. Be cautious of any site or message
            claiming otherwise.
          </p>
        </Panel>

        <Panel title="Wallet">
          <p className="text-sm text-mist">
            Optional and read-only for now. Connecting does not sign anything or reserve anything.
          </p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-mist">Connection</dt>
              <dd>
                <Badge tone={wallet.isConnected ? 'good' : 'muted'}>{wallet.isConnected ? 'Connected' : 'Not connected'}</Badge>
              </dd>
            </div>
            {wallet.address && (
              <div className="flex justify-between gap-4">
                <dt className="text-mist">Address</dt>
                <dd className="font-pixel tabular-nums">{shortAddress(wallet.address)}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-mist">Target network</dt>
              <dd>{ARC_NETWORK.name}</dd>
            </div>
            {wallet.isConnected && (
              <div className="flex justify-between gap-4">
                <dt className="text-mist">On target network</dt>
                <dd>
                  <Badge tone={wallet.isOnArc ? 'good' : 'warn'}>{wallet.isOnArc ? 'Yes' : 'No'}</Badge>
                </dd>
              </div>
            )}
          </dl>
          <div className="mt-4">
            <ConnectKitButton.Custom>
              {({ isConnected, show }) => (
                <button type="button" className="btn-ghost w-full" onClick={show}>
                  {isConnected ? 'Wallet options' : 'Connect wallet'}
                </button>
              )}
            </ConnectKitButton.Custom>
          </div>
        </Panel>
      </div>

      <Panel title="Pack allocation" className="mt-4">
        <p className="text-sm text-mist">
          Exactly {presale.totals.packsAllocated} Packs will ever exist across five tiers. Sold and remaining are tracked per tier.
          Figures come from the local simulation ledger because no contract is deployed.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {presale.tiers.map((t) => (
            <article key={t.id} className="rounded-lg border border-line bg-void/40 p-4" aria-label={`${t.label} Pack`}>
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold">{t.label}</h3>
                <span className="font-pixel text-lg tabular-nums text-gold">${formatUsdc(t.priceUsdc)}</span>
              </div>
              <p className="mt-1 text-sm text-bone">
                {t.hunterNftsPerPack} Hunter NFT{t.hunterNftsPerPack === 1 ? '' : 's'} per Pack
              </p>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-ash"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={t.allocation}
                aria-valuenow={t.sold}
                aria-label={`${t.label} sold`}
              >
                <div
                  className="h-full origin-left bg-gold"
                  style={{ transform: `scaleX(${t.allocation ? t.sold / t.allocation : 0})`, width: '100%' }}
                />
              </div>
              <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div>
                  <dt className="text-mist">Sold</dt>
                  <dd className="font-pixel text-base tabular-nums">{t.sold}</dd>
                </div>
                <div>
                  <dt className="text-mist">Remaining</dt>
                  <dd className="font-pixel text-base tabular-nums">{t.remaining}</dd>
                </div>
                <div>
                  <dt className="text-mist">Total</dt>
                  <dd className="font-pixel text-base tabular-nums">{t.allocation}</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-lg border border-line p-3">
            <dt className="text-mist">All Packs</dt>
            <dd className="font-pixel text-lg tabular-nums">
              {presale.totals.packsSold} sold · {presale.totals.packsRemaining} remaining · {presale.totals.packsAllocated} total
            </dd>
          </div>
          <div className="rounded-lg border border-line p-3">
            <dt className="text-mist">Hunter NFTs in the presale</dt>
            <dd className="font-pixel text-lg tabular-nums">{presale.totals.presaleNftAllocation.toLocaleString()} allocated</dd>
          </div>
          <div className="rounded-lg border border-line p-3">
            <dt className="text-mist">Lifetime Hunter NFT hard cap</dt>
            <dd className="font-pixel text-lg tabular-nums">
              {presale.totals.totalLifetimeMinted} minted · {presale.totals.hunterNftLifetimeCap.toLocaleString()} cap
            </dd>
          </div>
        </dl>
      </Panel>

      <Panel title="Supply rules" className="mt-4">
        <ul className="space-y-2 text-sm text-bone">
          <li>No Packs can be created after the 600 are sold out, and supply never expands automatically.</li>
          <li>
            The remaining {presale.totals.unallocatedNftCapacity.toLocaleString()} of the {presale.totals.hunterNftLifetimeCap.toLocaleString()} lifetime
            Hunter NFT capacity is not allocated and not minted. It is never allocated automatically.
          </li>
          <li>The lifetime mint counter only ever goes up. Burning an NFT never restores mint capacity.</li>
          <li>
            Permanent Hero Gacha gives account-bound in-game Heroes. It mints no NFTs and uses none of this supply.
          </li>
          <li>The limits must be enforced by the Presale smart contract, not only by this page. The contract is not written or deployed yet.</li>
          <li>
            Sales are disabled and owner approval is {presale.totals.approved ? 'recorded' : 'pending'}. Rift Runners never accepts
            payment before a reviewed contract is live.
          </li>
        </ul>
      </Panel>

      <Panel title="Preparation checklist" className="mt-4">
        <ul className="grid gap-2 md:grid-cols-2">
          {PREP.map((p) => (
            <li key={p.label} className="flex items-start gap-3 text-sm">
              {p.done ? (
                <Check size={16} className="mt-0.5 shrink-0 text-moss" aria-hidden />
              ) : (
                <CircleDashed size={16} className="mt-0.5 shrink-0 text-mist" aria-hidden />
              )}
              <span className={p.done ? 'text-bone' : 'text-mist'}>{p.label}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </Page>
  )
}
