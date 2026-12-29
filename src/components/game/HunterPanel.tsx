import { Link } from 'react-router-dom'
import { Heart, Shield, Sword, Wind, Zap } from 'lucide-react'
import { getHunterClass } from '@/game/data/hunters'
import { findHero, heroName, leadHero } from '@/game/systems/heroes'
import { xpForNextLevel } from '@/game/systems/progression'
import { useGameState } from '@/game/state/store'
import { useHeroStats, useSquadPower, useStats } from '@/game/state/hooks'
import { Badge, Panel } from '@/components/ui/Primitives'
import { RARITY_LABEL, RARITY_TEXT } from '@/components/ui/rarity'
import { StatBar } from '@/components/ui/StatBar'
import { cn } from '@/lib/cn'
import { HeroPortrait } from './HeroSprite'

/**
 * A Hero's card: portrait, level, XP and stats. Without `heroId` it shows the lead, with the stats
 * it fights with in a Rift (its own plus the Support Aura). With one it shows that Hero's own stats.
 */
export function HunterPanel({ heroId }: { heroId?: string }) {
  const profile = useGameState((s) => s.profile)
  const hero = (heroId ? findHero(profile, heroId) : undefined) ?? leadHero(profile)
  const isLead = hero.id === leadHero(profile).id && !heroId
  const cls = getHunterClass(hero.classId)
  const expedition = useStats()
  const own = useHeroStats(hero.id)
  const squad = useSquadPower()
  const stats = isLead ? expedition : (own ?? expedition)

  const rows = [
    { icon: Heart, label: 'Health', value: stats.maxHp },
    { icon: Zap, label: 'Stamina', value: stats.maxStamina },
    { icon: Sword, label: 'Attack', value: stats.attack },
    { icon: Shield, label: 'Defense', value: stats.defense },
    { icon: Wind, label: 'Speed', value: stats.speed },
  ]

  return (
    <Panel title={isLead ? 'Lead Hero' : 'Hero'}>
      <div className="flex items-center gap-4">
        <HeroPortrait classId={cls.id} accent={cls.accent} name={cls.name} size={72} />
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold text-bone">{heroName(hero)}</h2>
          <p className="text-sm text-mist">{cls.role}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Badge tone="gold">Level {hero.level}</Badge>
            <span className={cn('font-pixel text-[11px] uppercase tracking-[0.1em]', RARITY_TEXT[hero.rarity])}>{RARITY_LABEL[hero.rarity]}</span>
          </div>
        </div>
      </div>

      <StatBar className="mt-4" label="Experience" tone="xp" value={hero.xp} max={xpForNextLevel(hero.level)} />

      <dl className="mt-4 grid grid-cols-5 gap-1 text-center">
        {rows.map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-md bg-night/70 px-1 py-2" title={label}>
            <Icon size={14} className="mx-auto text-gold-soft" aria-hidden />
            <dd className="mt-1 font-pixel text-sm tabular-nums text-bone">{value}</dd>
            <dt className="sr-only">{label}</dt>
          </div>
        ))}
      </dl>
      {isLead && (
        <Link
          to="/squad"
          className="mt-3 flex items-center justify-between rounded-md border border-gold/20 bg-night/70 px-3 py-2 text-xs text-mist transition-colors hover:border-gold/50 hover:text-bone"
        >
          <span>Squad Power · stats include the squad's support</span>
          <span className="font-pixel text-base tabular-nums text-gold-soft">{squad.total}</span>
        </Link>
      )}
    </Panel>
  )
}
