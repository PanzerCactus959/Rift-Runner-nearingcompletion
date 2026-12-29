import { Link } from 'react-router-dom'
import { ArrowRight, Backpack, DoorOpen, Swords } from 'lucide-react'
import { HUNTER_CLASSES } from '@/game/data/hunters'
import { ForestHero } from '@/components/home/ForestHero'
import { HeroPortrait } from '@/components/game/HeroSprite'
import { Badge, Page } from '@/components/ui/Primitives'

const LOOP = [
  {
    icon: Swords,
    title: 'Enter and fight',
    body: 'Step into a Rift, cut through wolves, goblins and revenants in real-time combat.',
  },
  {
    icon: Backpack,
    title: 'Carry the risk',
    body: 'Everything you loot sits in your Field Inventory. A bigger haul means a bigger loss if you fall.',
  },
  {
    icon: DoorOpen,
    title: 'Extract or push on',
    body: 'The Rift grows unstable with time. Reach the portal and walk away, or gamble on one more pack.',
  },
]

export default function HomePage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-gold/10">
        <div className="absolute inset-0 -z-10">
          <ForestHero />
          <div className="absolute inset-0 bg-gradient-to-r from-void via-void/60 to-transparent" />
        </div>
        <div className="mx-auto max-w-[1400px] px-4 pb-28 pt-24 md:px-8 md:pb-40 md:pt-36">
          <Badge tone="gold">Phase 1 prototype</Badge>
          <h1 className="mt-5 max-w-3xl font-display text-5xl font-bold leading-[1.02] tracking-[-0.03em] text-bone md:text-7xl">
            Enter the Rift.
            <br />
            <span className="text-gold">Extract alive.</span>
          </h1>
          <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-mist">
            Rift Runners is a dark fantasy pixel-art extraction RPG. Pick a Hunter, fight through a haunted forest, and decide
            how much loot is worth dying for.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link to="/play" className="btn-primary">
              Play the prototype
              <ArrowRight size={16} aria-hidden />
            </Link>
            <Link to="/overview" className="btn-ghost">
              Game overview
            </Link>
          </div>
        </div>
      </section>

      <Page>
        <div className="grid gap-4 md:grid-cols-3">
          {LOOP.map(({ icon: Icon, title, body }, i) => (
            <article key={title} className="panel p-6">
              <div className="flex items-center justify-between">
                <Icon size={22} className="text-gold" aria-hidden />
                <span className="font-pixel text-sm text-steel">0{i + 1}</span>
              </div>
              <h2 className="mt-5 font-display text-xl font-semibold text-bone">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-mist">{body}</p>
            </article>
          ))}
        </div>

        <div className="mt-20 grid items-start gap-10 lg:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="label text-gold">Hunters</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-[-0.02em] md:text-4xl">Five classes. One is ready.</h2>
            <p className="mt-4 max-w-[48ch] leading-relaxed text-mist">
              The Warrior is fully playable today. Assassin, Mage, Ranger and Guardian are fully drawn and animated, and
              arrive as playable Hunters in later phases.
            </p>
            <Link to="/hunters" className="btn-ghost mt-6">
              Meet the Hunters
            </Link>
          </div>
          <ul className="grid grid-cols-5 gap-3">
            {HUNTER_CLASSES.map((c) => (
              <li key={c.id} className="flex flex-col items-center gap-2">
                <HeroPortrait classId={c.id} accent={c.accent} name={c.name} size={96} />
                <span className="font-display text-xs font-semibold uppercase tracking-[0.08em]">{c.name}</span>
                <Badge tone={c.status === 'playable' ? 'good' : 'muted'}>{c.status === 'playable' ? 'Playable' : 'Soon'}</Badge>
              </li>
            ))}
          </ul>
        </div>

        <aside className="panel mt-20 p-6 md:p-8">
          <p className="label text-gold">Honest status</p>
          <h2 className="mt-2 font-display text-2xl font-bold">What works today</h2>
          <p className="mt-3 max-w-[70ch] leading-relaxed text-mist">
            Combat, loot, inventory, equipment, progression and extraction all run locally in your browser, and progress is saved
            to this device only. There is no blockchain integration live: no NFT, no presale, no token, no transactions.
          </p>
        </aside>
      </Page>
    </>
  )
}
