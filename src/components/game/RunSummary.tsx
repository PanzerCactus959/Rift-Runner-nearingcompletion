import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { PackageOpen, Skull, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import type { ItemStack } from '@/game/types'
import { stackLabel, useGameState } from '@/game/state/store'
import { ItemSlot } from '@/components/ui/ItemSlot'
import { cn } from '@/lib/cn'

function Group({ title, tone, items, dim }: { title: string; tone: string; items: ItemStack[]; dim?: boolean }) {
  if (items.length === 0) return null
  return (
    <div className="mt-4 text-left">
      <p className={cn('label', tone)}>{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((s) => (
          <ItemSlot key={s.itemId} itemId={s.itemId} qty={s.qty} className={cn(dim && 'opacity-60')} />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-mist">{items.map(stackLabel).join(', ')}</p>
    </div>
  )
}

/** End-of-run overlay. Shows exactly what the settlement banked, held, returned or lost. */
export function RunSummary({ onReturn }: { onReturn: () => void }) {
  const run = useGameState((s) => s.run)
  const settlement = run.settlement
  const warned = useRef(false)

  const held = settlement?.pending.length ?? 0
  useEffect(() => {
    if (held > 0 && !warned.current) {
      warned.current = true
      toast.warning('Secure Inventory full. Extra items are held as pending rewards.')
    }
  }, [held])

  if (!settlement) return null

  const extracted = settlement.outcome === 'extracted'
  const Icon = extracted ? Sparkles : Skull
  const title = extracted ? (run.bossDefeated ? 'Victory' : 'Extracted') : run.bossDefeated ? 'Fallen, but victorious' : 'Fallen'
  const subtitle = extracted
    ? 'The portal closes behind you.'
    : run.bossDefeated
      ? 'The Treant is dead, but the Rift keeps your loot.'
      : 'The Rift keeps the loot you found.'

  return (
    <div className="absolute inset-0 z-10 grid place-items-center overflow-y-auto bg-void/85 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 26 }}
        className="panel my-auto w-full max-w-lg p-6 text-center"
        role="dialog"
        aria-label="Expedition result"
      >
        <Icon size={28} className={cn('mx-auto', extracted ? 'text-gold-soft' : 'text-blood')} aria-hidden />
        <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.02em]">{title}</h2>
        <p className="mt-1 text-sm text-mist">{subtitle}</p>

        {run.bossDefeated && (
          <p className="mx-auto mt-3 w-fit rounded-sm border border-gold/50 bg-gold/10 px-3 py-1 font-pixel text-xs uppercase tracking-[0.1em] text-gold-soft">
            Ancient Treant slain
          </p>
        )}

        <dl className="mt-5 grid grid-cols-4 gap-2">
          {[
            ['Kills', run.kills],
            ['XP kept', run.xpEarned],
            [extracted ? 'Loot banked' : 'Loot lost', extracted ? settlement.keptValue : settlement.lostValue],
            ['Level ups', run.levelsGained],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md bg-night/70 py-2">
              <dd className="font-pixel text-lg tabular-nums">{value}</dd>
              <dt className="label text-[10px]">{label}</dt>
            </div>
          ))}
        </dl>

        <Group title="Moved to the Secure Inventory" tone="text-moss" items={settlement.banked} />
        <Group title="Carried supplies returned" tone="text-arcane" items={settlement.returned} />
        <Group title="Lost in the Rift" tone="text-blood" items={settlement.lost} dim />

        {settlement.pending.length > 0 && (
          <div className="mt-4 rounded-md border border-gold/40 bg-gold/5 p-3 text-left">
            <p className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.08em] text-gold-soft">
              <PackageOpen size={14} aria-hidden />
              Secure Inventory full
            </p>
            <p className="mt-1 text-xs leading-relaxed text-mist">
              {settlement.pending.map(stackLabel).join(', ')} could not fit. Nothing was lost: they are held as pending rewards.
              Free some space in the Inventory page, then claim them.
            </p>
          </div>
        )}

        {settlement.banked.length === 0 && settlement.lost.length === 0 && settlement.pending.length === 0 && (
          <p className="mt-4 text-sm text-mist">You found no loot this time.</p>
        )}

        <button type="button" className="btn-primary mt-6 w-full" onClick={onReturn} autoFocus>
          Return to camp
        </button>
      </motion.div>
    </div>
  )
}
