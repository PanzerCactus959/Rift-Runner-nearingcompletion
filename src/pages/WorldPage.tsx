import { useNavigate } from 'react-router-dom'
import { Check, Lock, Play, X } from 'lucide-react'
import { getMonster } from '@/game/data/monsters'
import { getItem } from '@/game/data/items'
import { SEASON_MAPS, type SeasonMapDef } from '@/game/data/seasons'
import { gameActions, useGameState } from '@/game/state/store'
import { useUnlock } from '@/game/state/hooks'
import { monsterNotes, recommendation } from '@/game/systems/seasonView'
import { ItemSprite } from '@/components/ui/ItemSprite'
import { RARITY_TEXT } from '@/components/ui/ItemSlot'
import { Badge, Page, PageHeader, Panel } from '@/components/ui/Primitives'
import { MobSprite } from '@/components/game/MobSprite'
import { SeasonBanner } from '@/components/game/SeasonBanner'
import { cn } from '@/lib/cn'

function Pips({ n }: { n: number }) {
  return (
    <span className="inline-flex gap-1" role="img" aria-label={`Difficulty ${n} of 4`}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={cn('h-2.5 w-2.5 rounded-[2px] border', i <= n ? 'border-blood bg-blood' : 'border-line bg-transparent')} />
      ))}
    </span>
  )
}

function SeasonCard({ def }: { def: SeasonMapDef }) {
  const navigate = useNavigate()
  const u = useUnlock(def.id)
  const completions = useGameState((s) => s.profile.mapProgress[def.id]?.completions ?? 0)
  const enough = u.squadPower >= u.recommendedPower

  return (
    <article className={cn('panel overflow-hidden', !u.unlocked && 'opacity-95')} aria-label={def.name}>
      <div className="relative border-b border-line">
        <SeasonBanner mapId={def.id} name={def.name} />
        {!u.unlocked && (
          <div className="absolute inset-0 flex items-center justify-center bg-void/60">
            <span className="flex items-center gap-2 rounded-md border border-line bg-void/90 px-3 py-1.5 font-display text-sm uppercase tracking-[0.1em] text-mist">
              <Lock size={14} aria-hidden /> Locked
            </span>
          </div>
        )}
      </div>
      <div className="space-y-4 p-4">
        <header>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-xl font-semibold">{def.name}</h3>
            <div className="flex items-center gap-2">
              <Badge tone="gold">{def.season}</Badge>
              {u.unlocked ? <Badge tone="good">{u.openedByDevSwitch ? 'Open (test switch)' : 'Unlocked'}</Badge> : <Badge tone="muted">Locked</Badge>}
              {completions > 0 && <Badge tone="neutral">Completed x{completions}</Badge>}
            </div>
          </div>
          <p className="mt-1 text-sm italic text-mist">{def.tagline}</p>
          <p className="mt-2 text-sm leading-relaxed text-bone">{def.description}</p>
        </header>

        <div className="flex flex-wrap gap-1.5">
          {def.mechanics.map((m) => (
            <Badge key={m} tone="warn">
              {m}
            </Badge>
          ))}
        </div>

        <dl className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-md border border-line p-2">
            <dt className="text-mist">Difficulty</dt>
            <dd className="mt-1 flex flex-col items-center gap-1">
              <Pips n={def.difficulty} />
              <span className="text-bone">{def.difficultyLabel}</span>
            </dd>
          </div>
          <div className="rounded-md border border-line p-2">
            <dt className="text-mist">Recommended level</dt>
            <dd className="mt-1 font-pixel text-lg tabular-nums">{u.recommendedLevel}</dd>
          </div>
          <div className="rounded-md border border-line p-2">
            <dt className="text-mist">Recommended Power</dt>
            <dd className={cn('mt-1 font-pixel text-lg tabular-nums', enough ? 'text-moss' : 'text-ember')}>{u.recommendedPower}</dd>
            <dd className="text-mist">yours {u.squadPower}</dd>
          </div>
        </dl>

        <section aria-label="Monsters">
          <p className="label">Monsters</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-3">
            {def.monsters.map((id) => {
              const m = getMonster(id)
              return (
                <li key={id} className="flex flex-col items-center rounded-md border border-line bg-void/40 p-2 text-center">
                  <div className="flex h-[88px] items-end justify-center">
                    <MobSprite monsterId={id} scale={2} />
                  </div>
                  <p className="mt-1 text-sm font-semibold">{m.name}</p>
                  <p className="text-[11px] leading-snug text-mist">{monsterNotes(m).join(' · ') || 'Straight melee'}</p>
                </li>
              )
            })}
          </ul>
        </section>

        <section aria-label="Reward preview">
          <p className="label">Exclusive materials</p>
          <ul className="mt-2 flex flex-wrap gap-3">
            {def.materials.map((id) => {
              const item = getItem(id)
              return (
                <li key={id} className="flex items-center gap-2 rounded-md border border-line bg-void/40 py-1 pl-1 pr-3">
                  <ItemSprite itemId={id} size={36} />
                  <span>
                    <span className={cn('block text-sm font-semibold', RARITY_TEXT[item.rarity])}>{item.name}</span>
                    <span className="block text-[11px] text-mist">{item.rarity}</span>
                  </span>
                </li>
              )
            })}
          </ul>
          <p className="mt-2 text-xs text-mist">Materials, potions and XP only. Free to enter, and nothing here has cash value.</p>
        </section>

        <section aria-label="Unlock requirements">
          <p className="label">To unlock</p>
          <ul className="mt-2 space-y-1.5 text-sm">
            {u.checks.map((c) => (
              <li key={c.kind + c.label} className="flex items-start gap-2">
                {c.met ? <Check size={16} className="mt-0.5 shrink-0 text-moss" aria-hidden /> : <X size={16} className="mt-0.5 shrink-0 text-blood" aria-hidden />}
                <span className={c.met ? 'text-bone' : 'text-mist'}>
                  {c.label}
                  {(c.kind === 'level' || c.kind === 'power') && (
                    <span className="tabular-nums">
                      {' '}
                      (you: {c.current}
                      {c.met ? '' : `, ${c.deficit} short`})
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          {!u.unlocked && (
            <ul className="mt-3 space-y-1 rounded-md border border-ember/30 bg-ember/5 p-3 text-xs leading-relaxed text-bone">
              {recommendation(u).map((r) => (
                <li key={r}>{r}</li>
              ))}
            </ul>
          )}
        </section>

        <button
          type="button"
          className="btn-primary w-full"
          disabled={!u.unlocked}
          onClick={() => {
            gameActions.selectRift(def.id)
            void navigate('/play')
          }}
        >
          {u.unlocked ? <Play size={16} aria-hidden /> : <Lock size={16} aria-hidden />}
          {u.unlocked ? `Scout ${def.name}` : 'Locked'}
        </button>
      </div>
    </article>
  )
}

export default function WorldPage() {
  const devOpen = useGameState((s) => s.profile.devFlags?.unlockAllMaps === true)
  const active = useGameState((s) => s.run.status === 'active')
  return (
    <Page wide>
      <PageHeader eyebrow="Seasonal World" title="Four seasons, four farming maps">
        Free to enter. No fee, no wager. Each map has its own terrain, monsters, status effects and materials. Maps open in order, and
        they ask for more than raw power: your lead Hero's level and a finished previous map count too.
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-2">
        {SEASON_MAPS.map((def) => (
          <SeasonCard key={def.id} def={def} />
        ))}
      </div>

      <Panel title="Local testing" className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-[640px] text-sm text-mist">
            Open every seasonal map without meeting its requirements, so you can review them. This is a local testing switch. The real
            requirements above stay visible and are what normal play uses.
          </p>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[#c9a45c]" checked={devOpen} disabled={active} onChange={(e) => gameActions.setDevUnlockAllMaps(e.target.checked)} />
            Open all seasonal maps
          </label>
        </div>
      </Panel>
    </Page>
  )
}
