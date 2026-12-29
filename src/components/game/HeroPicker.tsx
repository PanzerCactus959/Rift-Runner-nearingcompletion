import { getHunterClass } from '@/game/data/hunters'
import { heroName, squadSlotOf } from '@/game/systems/heroes'
import { useGameState } from '@/game/state/store'
import { cn } from '@/lib/cn'
import { HeroPortrait } from './HeroSprite'

/** A row of the player's Heroes to choose from. Used to pick whose gear to edit. */
export function HeroPicker({ value, onChange }: { value: string; onChange: (heroId: string) => void }) {
  const profile = useGameState((s) => s.profile)
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Choose a Hero">
      {profile.heroes.map((hero) => {
        const cls = getHunterClass(hero.classId)
        const slot = squadSlotOf(profile, hero.id)
        const active = hero.id === value
        return (
          <li key={hero.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onChange(hero.id)}
              className={cn(
                'flex min-h-[56px] items-center gap-2.5 rounded-md border bg-night/80 p-1.5 pr-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold',
                active ? 'border-gold bg-gold/10' : 'border-steel hover:border-gold/50',
              )}
            >
              <HeroPortrait classId={cls.id} accent={cls.accent} name={cls.name} size={48} />
              <span className="min-w-0">
                <span className="block font-display text-sm font-semibold leading-tight text-bone">{heroName(hero)}</span>
                <span className="block font-pixel text-[11px] text-mist">
                  Lv {hero.level} · {slot === 0 ? 'Lead' : slot > 0 ? `Support ${slot}` : 'Reserve'}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
