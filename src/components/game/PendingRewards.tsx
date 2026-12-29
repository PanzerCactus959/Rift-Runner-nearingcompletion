import { PackageOpen } from 'lucide-react'
import { toast } from 'sonner'
import { getItem } from '@/game/data/items'
import { STASH_SLOTS } from '@/game/systems/inventory'
import { gameActions, stackLabel, useGameState } from '@/game/state/store'
import { ItemSlot } from '@/components/ui/ItemSlot'

/**
 * Extracted items that did not fit in the Secure Inventory. Nothing here is ever
 * deleted: each stack waits until there is room, and a claim moves it exactly once.
 */
export function PendingRewards({ compact = false }: { compact?: boolean }) {
  const pending = useGameState((s) => s.profile.pending)
  const stash = useGameState((s) => s.profile.stash)
  const active = useGameState((s) => s.run.status === 'active')
  if (pending.length === 0) return null

  const free = STASH_SLOTS - stash.length
  const claim = (id?: string) => {
    const claimed = gameActions.claimPending(id)
    if (claimed.length === 0) {
      toast.warning('The Secure Inventory is still full. Free a slot first.')
      return
    }
    toast.success(`Claimed ${claimed.map(stackLabel).join(', ')}.`)
  }

  return (
    <section className="rounded-lg border border-gold/40 bg-gold/5 p-4" aria-label="Pending rewards">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-[0.08em] text-gold-soft">
          <PackageOpen size={16} aria-hidden />
          Pending rewards
        </h3>
        <button type="button" className="btn-primary !min-h-[40px] !px-4 !text-xs" disabled={active} onClick={() => claim()}>
          Claim all
        </button>
      </header>
      <p className="mt-2 text-xs leading-relaxed text-mist">
        These items did not fit when you extracted. They are safe and saved. {free <= 0 ? 'The Secure Inventory is full: ' : ''}
        {compact ? 'Open the Inventory to free space.' : 'Equip gear or discard something to free a slot, then claim them.'}
      </p>
      <ul className="mt-3 flex flex-wrap gap-3">
        {pending.map((p) => (
          <li key={p.id} className="flex items-center gap-2 rounded-md bg-night/70 p-2">
            <ItemSlot itemId={p.itemId} qty={p.qty} />
            <div className="min-w-0">
              <p className="max-w-[140px] truncate text-xs text-bone">{getItem(p.itemId).name}</p>
              <button
                type="button"
                className="mt-1 text-xs text-gold-soft underline underline-offset-2 disabled:opacity-40"
                disabled={active}
                onClick={() => claim(p.id)}
              >
                Claim
              </button>
            </div>
          </li>
        ))}
      </ul>
      {active && <p className="mt-2 text-xs text-mist">Claiming is available between expeditions.</p>}
    </section>
  )
}
