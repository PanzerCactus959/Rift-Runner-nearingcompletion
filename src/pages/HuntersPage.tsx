import { Link } from 'react-router-dom'
import { HUNTER_CLASSES } from '@/game/data/hunters'
import { arcServices } from '@/chain'
import type { HunterClass } from '@/game/types'
import { HeroPortrait } from '@/components/game/HeroSprite'
import { HeroCollection } from '@/components/game/HeroCollection'
import { HeroViewer } from '@/components/game/HeroViewer'
import { Badge, Page, PageHeader } from '@/components/ui/Primitives'

const STAT_ROWS: { key: 'maxHp' | 'maxStamina' | 'attack' | 'defense' | 'speed'; label: string; max: number }[] = [
  { key: 'maxHp', label: 'Health', max: 160 },
  { key: 'maxStamina', label: 'Stamina', max: 140 },
  { key: 'attack', label: 'Attack', max: 20 },
  { key: 'defense', label: 'Defense', max: 10 },
  { key: 'speed', label: 'Speed', max: 190 },
]

function HunterCard({ cls }: { cls: HunterClass }) {
  const playable = cls.status === 'playable'
  return (
    <article className={`panel flex flex-col p-5 ${playable ? '' : 'opacity-80'}`}>
      <div className="flex items-start gap-4">
        <HeroPortrait classId={cls.id} accent={cls.accent} name={cls.name} size={96} />
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold">{cls.name}</h2>
          <p className="text-sm text-mist">{cls.role}</p>
          <div className="mt-2">
            <Badge tone={playable ? 'good' : 'muted'}>{playable ? 'Playable' : 'In design'}</Badge>
          </div>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-mist">{cls.description}</p>
      <p className="mt-2 text-sm leading-relaxed text-bone">
        <span className="label mr-2 text-gold">Signature</span>
        {cls.signature}
      </p>

      <dl className="mt-5 space-y-2">
        {STAT_ROWS.map((row) => (
          <div key={row.key} className="grid grid-cols-[72px_1fr_36px] items-center gap-3">
            <dt className="label">{row.label}</dt>
            <dd className="h-2 overflow-hidden rounded-sm bg-void">
              <div className="h-full" style={{ width: `${(cls.baseStats[row.key] / row.max) * 100}%`, background: cls.accent }} />
            </dd>
            <dd className="text-right font-pixel text-xs tabular-nums">{cls.baseStats[row.key]}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 pt-1">
        {playable ? (
          <Link to="/play" className="btn-primary w-full">
            Play as {cls.name}
          </Link>
        ) : (
          <button type="button" className="btn-ghost w-full" disabled>
            Not yet playable
          </button>
        )}
      </div>
    </article>
  )
}

export default function HuntersPage() {
  const nft = arcServices.hunterNft.status()
  return (
    <Page>
      <PageHeader eyebrow="Hunter collection" title="Choose how you fight">
        All five classes are drawn and animated. Warrior is the only one wired into the game for now.
      </PageHeader>

      <div className="mb-6">
        <HeroCollection />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Link to="/squad" className="btn-primary">
            Open Squad
          </Link>
          <p className="text-xs text-mist">You start with the Warrior. Other Heroes can be added from the Squad page's local test panel.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {HUNTER_CLASSES.map((cls) => (
          <HunterCard key={cls.id} cls={cls} />
        ))}
        <article className="panel flex flex-col justify-between border-dashed p-5">
          <div>
            <Badge tone="muted">Not live</Badge>
            <h2 className="mt-3 font-display text-xl font-bold">Hunter NFTs</h2>
            <p className="mt-2 text-sm leading-relaxed text-mist">
              A future Hunter collection on Arc will be able to represent your Hunter. Ownership is not required to play
              during development, and no NFT exists yet.
            </p>
          </div>
          <p className="mt-4 text-xs text-mist/80">Status: {nft.detail}</p>
        </article>
      </div>

      <div className="mt-6">
        <HeroViewer />
      </div>
    </Page>
  )
}
