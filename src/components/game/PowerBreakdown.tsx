import { POWER_CONFIG } from '@/game/data/powerConfig'
import { getItem } from '@/game/data/items'
import { supportAura } from '@/game/systems/power'
import { heroName } from '@/game/systems/heroes'
import { SLOT_LABEL } from '@/game/systems/itemView'
import { useGameState } from '@/game/state/store'
import { useHeroPower, useSquadPower } from '@/game/state/hooks'
import { useMemo } from 'react'
import type { Stats } from '@/game/types'
import { Panel } from '@/components/ui/Primitives'
import { ItemSprite } from '@/components/ui/ItemSprite'
import { findHero } from '@/game/systems/heroes'
import { cn } from '@/lib/cn'

const STAT_ROWS: { key: keyof Stats; label: string; pct?: boolean }[] = [
  { key: 'attack', label: 'Attack' },
  { key: 'maxHp', label: 'Health' },
  { key: 'defense', label: 'Defense' },
  { key: 'maxStamina', label: 'Stamina' },
  { key: 'speed', label: 'Speed' },
  { key: 'critChance', label: 'Crit', pct: true },
]

const fmt = (v: number, pct?: boolean) => (pct ? `${Math.round(v * 1000) / 10}%` : String(Math.round(v * 10) / 10))
const signed = (v: number, pct?: boolean) => (v === 0 ? '·' : `${v > 0 ? '+' : ''}${fmt(v, pct)}`)

/** The whole Squad Power calculation, line by line. Everything here comes from systems/power.ts. */
export function SquadPowerPanel() {
  const power = useSquadPower()
  const profile = useGameState((s) => s.profile)
  const aura = useMemo(() => supportAura(profile), [profile])
  return (
    <Panel title="Squad Power">
      <div className="flex items-end justify-between gap-3">
        <p className="font-pixel text-5xl tabular-nums leading-none text-gold-soft">{power.total}</p>
        <p className="pb-1 text-right text-xs leading-snug text-mist">
          {power.ratio.toFixed(2)}× the starting Warrior
          <br />
          (baseline {power.baseline})
        </p>
      </div>
      <table className="mt-4 w-full text-left text-sm">
        <thead>
          <tr className="label text-[10px]">
            <th className="pb-1 font-normal">Slot</th>
            <th className="pb-1 text-right font-normal">Hero power</th>
            <th className="pb-1 text-right font-normal">Gives the lead</th>
            <th className="pb-1 text-right font-normal">Adds</th>
          </tr>
        </thead>
        <tbody>
          {power.slots.map((s) => {
            const hero = findHero(profile, s.heroId)
            return (
              <tr key={s.slot} className="border-t border-steel/50 align-top">
                <td className="py-1.5 text-bone">
                  {s.role === 'lead' ? 'Lead' : `Support ${s.slot}`}
                  <span className="block text-xs text-mist">{hero ? heroName(hero) : 'empty'}</span>
                </td>
                <td className="py-1.5 text-right font-pixel tabular-nums">{s.heroPower}</td>
                <td className="py-1.5 text-right font-pixel text-xs leading-snug tabular-nums text-mist">
                  {s.role === 'lead' || !hero ? '·' : `+${s.aura.attack} ATK +${s.aura.maxHp} HP +${s.aura.defense} DEF`}
                </td>
                <td className="py-1.5 text-right font-pixel tabular-nums text-gold-soft">{s.role === 'lead' ? s.contribution : hero ? `+${s.contribution}` : '·'}</td>
              </tr>
            )
          })}
          <tr className="border-t border-gold/30">
            <td className="py-2 font-display font-semibold text-bone" colSpan={3}>
              Squad Power
              <span className="ml-2 text-xs font-normal text-mist">
                lead {power.leadPower} + support {power.supportBonus}
              </span>
            </td>
            <td className="py-2 text-right font-pixel text-base tabular-nums text-gold-soft">{power.total}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-3 text-xs leading-relaxed text-mist">
        Squad Power is the power of the lead with its supports' help, the same stats it fights with in a Rift. Each support gives the lead{' '}
        {Math.round(POWER_CONFIG.supportWeight * 100)}% of its attack, health and defense:{' '}
        <span className="text-bone">
          +{aura.attack} attack, +{aura.maxHp} health, +{aura.defense} defense in total
        </span>
        . Only the four squad slots count; Heroes left in the collection add nothing. Each support's "Adds" is what the squad would lose if it left.
      </p>
      <p className="mt-2 text-xs leading-relaxed text-mist/80">
        Power = √(offense × effective health), scaled so the starting Warrior is {POWER_CONFIG.baselinePower}. Offense is attack with crit, effective health is health against a
        reference hit of {POWER_CONFIG.refHit}.
      </p>
    </Panel>
  )
}

/** One Hero's stats split into class, level, rarity and equipment, with each item's power contribution. */
export function HeroPowerPanel({ heroId }: { heroId: string }) {
  const b = useHeroPower(heroId)
  const profile = useGameState((s) => s.profile)
  const hero = findHero(profile, heroId)
  if (!b || !hero) return null
  const { parts } = b
  return (
    <Panel title={`${heroName(hero)}: power breakdown`}>
      <div className="flex items-end justify-between">
        <p className="font-pixel text-4xl tabular-nums leading-none text-gold-soft">{b.power}</p>
        <p className="pb-0.5 text-right text-xs text-mist">
          offense {b.offense.toFixed(1)} · effective HP {Math.round(b.ehp)}
        </p>
      </div>
      <table className="mt-3 w-full text-sm">
        <thead>
          <tr className="label text-[10px]">
            <th className="text-left font-normal" />
            <th className="text-right font-normal">Class</th>
            <th className="text-right font-normal">Level</th>
            <th className="text-right font-normal">Rarity</th>
            <th className="text-right font-normal">Gear</th>
            <th className="text-right font-normal">Total</th>
          </tr>
        </thead>
        <tbody>
          {STAT_ROWS.map((r) => (
            <tr key={r.key} className="border-t border-steel/40">
              <td className="py-1 text-mist">{r.label}</td>
              <td className="py-1 text-right font-pixel tabular-nums">{fmt(parts.base[r.key], r.pct)}</td>
              <td className="py-1 text-right font-pixel tabular-nums text-mist">{signed(parts.growth[r.key], r.pct)}</td>
              <td className="py-1 text-right font-pixel tabular-nums text-mist">{signed(parts.rarity[r.key], r.pct)}</td>
              <td className="py-1 text-right font-pixel tabular-nums text-mist">{signed(parts.equipment[r.key], r.pct)}</td>
              <td className="py-1 text-right font-pixel tabular-nums text-bone">{fmt(parts.final[r.key], r.pct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="label mb-2 mt-4">Gear power</p>
      {b.items.length === 0 ? (
        <p className="text-xs text-mist">Nothing equipped.</p>
      ) : (
        <ul className="space-y-1.5">
          {b.items.map((i) => (
            <li key={i.slot} className="flex items-center gap-2 text-sm">
              <ItemSprite itemId={i.itemId} size={36} />
              <span className="min-w-0 flex-1 truncate text-bone">
                {getItem(i.itemId).name}
                <span className="ml-1.5 text-xs text-mist">{SLOT_LABEL[i.slot]}</span>
              </span>
              <span className={cn('font-pixel tabular-nums', i.marginal > 0 ? 'text-moss' : 'text-mist')}>{i.marginal > 0 ? `+${i.marginal}` : i.marginal}</span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
