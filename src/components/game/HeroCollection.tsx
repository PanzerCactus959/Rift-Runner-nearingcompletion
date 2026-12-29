import { getHunterClass } from '@/game/data/hunters'
import { heroName, squadSlotOf } from '@/game/systems/heroes'
import { heroPower } from '@/game/systems/power'
import { xpForNextLevel } from '@/game/systems/progression'
import { useGameState } from '@/game/state/store'
import { Badge, Panel } from '@/components/ui/Primitives'
import { RARITY_HEX, RARITY_LABEL, RARITY_TEXT } from '@/components/ui/rarity'
import { cn } from '@/lib/cn'
import { HeroPortrait } from './HeroSprite'

/** Every Hero the player owns, in or out of the squad. Selecting one opens its power breakdown. */
export function HeroCollection({ selectedId, onSelect }: { selectedId?: string; onSelect?: (heroId: string) => void }) {
  const profile = useGameState((s) => s.profile)
  return (
    <Panel title="Hero collection" action={<span className="font-pixel text-xs tabular-nums text-mist">{profile.heroes.length} owned</span>}>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {profile.heroes.map((hero) => {
          const cls = getHunterClass(hero.classId)
          const slot = squadSlotOf(profile, hero.id)
          const selected = hero.id === selectedId
          return (
            <li key={hero.id}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => onSelect?.(hero.id)}
                className={cn(
                  'flex w-full items-center gap-3 rounded-md border bg-night/70 p-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold',
                  selected ? 'border-gold' : 'border-steel hover:border-gold/50',
                )}
                style={{ boxShadow: `inset 3px 0 0 ${RARITY_HEX[hero.rarity]}` }}
              >
                <HeroPortrait classId={cls.id} accent={cls.accent} name={cls.name} size={72} />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-bold leading-tight text-bone">{heroName(hero)}</span>
                  <span className={cn('block font-pixel text-[11px] uppercase tracking-[0.1em]', RARITY_TEXT[hero.rarity])}>
                    {RARITY_LABEL[hero.rarity]} · Lv {hero.level}
                  </span>
                  <span className="block text-[11px] text-mist">
                    {hero.level >= 30 ? 'Max level' : `${hero.xp}/${xpForNextLevel(hero.level)} XP`}
                  </span>
                  <span className="mt-1.5 flex items-center gap-2">
                    <Badge tone={slot >= 0 ? 'gold' : 'muted'}>{slot === 0 ? 'Lead' : slot > 0 ? `Support ${slot}` : 'Reserve'}</Badge>
                    {cls.status !== 'playable' && <Badge tone="muted">Support only</Badge>}
                  </span>
                </span>
                <span className="text-right">
                  <span className="block font-pixel text-xl tabular-nums text-gold-soft">{heroPower(hero)}</span>
                  <span className="label text-[9px]">Power</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
