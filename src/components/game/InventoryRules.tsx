import { Backpack, Shield, ShieldCheck, Sparkles, Vault } from 'lucide-react'
import { Panel } from '@/components/ui/Primitives'

const RULES = [
  {
    icon: Vault,
    title: 'Secure Inventory',
    tone: 'text-moss',
    text: 'Everything you own. Safe from death. Only extracting adds loot here.',
  },
  {
    icon: ShieldCheck,
    title: 'Equipped gear',
    tone: 'text-moss',
    text: 'Weapons and armor you wear are never lost, even if you die.',
  },
  {
    icon: Backpack,
    title: 'Carried supplies',
    tone: 'text-arcane',
    text: 'Up to 3 healing draughts are lent from your Secure Inventory. Unused ones always come back, win or lose. Each drink uses exactly one.',
  },
  {
    icon: Sparkles,
    title: 'Loot (Field Inventory)',
    tone: 'text-blood',
    text: 'Found during the expedition. Kept only if you extract. Lost if you die or the page is refreshed.',
  },
  {
    icon: Shield,
    title: 'Pending rewards',
    tone: 'text-gold-soft',
    text: 'If the Secure Inventory is full when you extract, the extra items wait here. Free space and claim them.',
  },
]

export function InventoryRules({ compact = false }: { compact?: boolean }) {
  return (
    <Panel title="What is safe, and what is not">
      <ul className={compact ? 'space-y-2' : 'grid gap-3 sm:grid-cols-2 xl:grid-cols-5'}>
        {RULES.map(({ icon: Icon, title, tone, text }) => (
          <li key={title} className="rounded-md bg-night/70 p-3">
            <div className="flex items-center gap-2">
              <Icon size={15} className={tone} aria-hidden />
              <h4 className="font-display text-xs font-semibold uppercase tracking-[0.08em] text-bone">{title}</h4>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-mist">{text}</p>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
