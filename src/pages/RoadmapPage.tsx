import { Badge, Page, PageHeader, type BadgeTone } from '@/components/ui/Primitives'

type Status = 'current' | 'next' | 'later'

const PHASES: { phase: string; title: string; status: Status; items: string[] }[] = [
  {
    phase: 'Phase 1',
    title: 'Foundation',
    status: 'current',
    items: [
      'Website, navigation and game shell',
      'Playable Warrior with combat, loot, inventory and extraction',
      'Modular systems for character, combat, monsters, loot, map, progression',
      'Arc integration interfaces (no contracts)',
    ],
  },
  {
    phase: 'Phase 2',
    title: 'Depth',
    status: 'next',
    items: [
      'Balance pass on drops, damage and Rift instability',
      'Real sprite art and animation, sound and music',
      'Second Rift and additional monsters and elites',
      'Remaining Hunter classes one at a time',
    ],
  },
  {
    phase: 'Phase 3',
    title: 'Arc integration',
    status: 'later',
    items: [
      'Contract design review and audit',
      'Hunter collection on Arc testnet',
      'Wallet-aware profiles with optional ownership perks',
      'Extraction settlement prototype on testnet',
    ],
  },
  {
    phase: 'Phase 4',
    title: 'Launch readiness',
    status: 'later',
    items: ['Presale design and review', 'Public playtests', 'Mainnet decision after independent audit'],
  },
]

const TONE: Record<Status, { tone: BadgeTone; label: string }> = {
  current: { tone: 'gold', label: 'In progress' },
  next: { tone: 'neutral', label: 'Up next' },
  later: { tone: 'muted', label: 'Planned' },
}

export default function RoadmapPage() {
  return (
    <Page>
      <PageHeader eyebrow="Roadmap" title="Where the Rift leads">
        Phases show order, not dates. Scope changes as the game is tested.
      </PageHeader>
      <ol className="space-y-4">
        {PHASES.map((p) => (
          <li key={p.phase} className="panel grid gap-4 p-6 md:grid-cols-[200px_1fr]">
            <div>
              <p className="font-pixel text-sm text-gold">{p.phase}</p>
              <h2 className="mt-1 font-display text-2xl font-bold">{p.title}</h2>
              <div className="mt-3">
                <Badge tone={TONE[p.status].tone}>{TONE[p.status].label}</Badge>
              </div>
            </div>
            <ul className="space-y-2">
              {p.items.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-mist">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 bg-gold" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </Page>
  )
}
