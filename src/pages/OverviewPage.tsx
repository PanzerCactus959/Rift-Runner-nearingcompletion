import { Link } from 'react-router-dom'
import { Badge, Page, PageHeader, type BadgeTone } from '@/components/ui/Primitives'

const STEPS = [
  ['Select a Hunter', 'Each class has its own role, stats and playstyle. Warrior is available now.'],
  ['Enter a Rift', 'A Rift is a procedurally laid out forest. Every expedition has a fresh map.'],
  ['Fight monsters', 'Real-time melee combat with stamina, dashing and critical hits.'],
  ['Collect loot', 'Monsters drop bags of gear and materials into your limited Field Inventory.'],
  ['Extract or continue', 'Hold E in the portal for 3 seconds to move your loot to the Secure Inventory. Die and the Field Inventory is gone.'],
]

type Status = 'live' | 'partial' | 'planned'
const SYSTEMS: { name: string; status: Status; note: string }[] = [
  { name: 'Character system', status: 'live', note: 'Class stats, level growth and equipment bonuses. Only Warrior is playable.' },
  { name: 'Combat system', status: 'live', note: 'Arc melee, stamina costs, dash, crits, knockback and monster attacks.' },
  { name: 'Monster system', status: 'live', note: 'Three monster types with chase AI. Monsters scale as the Rift destabilises.' },
  { name: 'Inventory system', status: 'live', note: 'Field Inventory for runs, Secure Inventory and equipment slots between runs.' },
  { name: 'Loot system', status: 'live', note: 'Per-monster loot tables with rarities. Drop rates are unbalanced placeholders.' },
  { name: 'Map system', status: 'partial', note: 'Seeded forest generation with one open Rift. Second Rift is locked.' },
  { name: 'Extraction system', status: 'partial', note: 'Local extraction works. Onchain settlement is an interface only.' },
  { name: 'Progression', status: 'partial', note: 'XP and levels work. No skills, talents or class unlocks yet.' },
  { name: 'Wallet integration', status: 'partial', note: 'Read-only wallet connect. Nothing is gated on it and nothing is signed.' },
]

const TONE: Record<Status, { tone: BadgeTone; label: string }> = {
  live: { tone: 'good', label: 'Functional' },
  partial: { tone: 'gold', label: 'Partial' },
  planned: { tone: 'muted', label: 'Planned' },
}

export default function OverviewPage() {
  return (
    <Page>
      <PageHeader eyebrow="Game overview" title="A run, from camp to portal">
        Rift Runners is built around one tension: loot is only worth something if you survive to extract it.
      </PageHeader>

      <ol className="grid gap-3 md:grid-cols-5">
        {STEPS.map(([title, body], i) => (
          <li key={title} className="panel p-4">
            <span className="font-pixel text-2xl text-gold">{i + 1}</span>
            <h2 className="mt-2 font-display text-sm font-semibold uppercase tracking-[0.08em]">{title}</h2>
            <p className="mt-2 text-xs leading-relaxed text-mist">{body}</p>
          </li>
        ))}
      </ol>

      <section className="mt-16">
        <h2 className="font-display text-2xl font-bold tracking-[-0.02em]">Systems in Phase 1</h2>
        <p className="mt-2 max-w-[60ch] text-sm text-mist">What is built, and how complete each system really is.</p>
        <ul className="mt-6 divide-y divide-steel/50 overflow-hidden rounded-lg border border-gold/15 bg-abyss/60">
          {SYSTEMS.map((s) => (
            <li key={s.name} className="flex flex-col gap-2 px-4 py-4 md:flex-row md:items-center md:gap-6">
              <span className="font-display text-sm font-semibold uppercase tracking-[0.08em] md:w-56">{s.name}</span>
              <span className="flex-1 text-sm text-mist">{s.note}</span>
              <Badge tone={TONE[s.status].tone}>{TONE[s.status].label}</Badge>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-12">
        <Link to="/play" className="btn-primary">
          Try an expedition
        </Link>
      </div>
    </Page>
  )
}
