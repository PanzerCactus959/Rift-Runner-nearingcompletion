import { useState } from 'react'
import { getHunterClass } from '@/game/data/hunters'
import { findHero, heroName, squadBlocker } from '@/game/systems/heroes'
import { gameActions, useGameState } from '@/game/state/store'
import { useSquadPower } from '@/game/state/hooks'
import { Badge, Panel } from '@/components/ui/Primitives'
import { RARITY_LABEL, RARITY_TEXT } from '@/components/ui/rarity'
import { cn } from '@/lib/cn'
import { HeroPortrait, HeroSprite } from './HeroSprite'

const SLOT_LABEL = ['Lead', 'Support 1', 'Support 2', 'Support 3']

/** Four squad slots. Slot 0 leads in a Rift; the others add their support to it. */
export function SquadFormation({ onInspect }: { onInspect?: (heroId: string) => void }) {
  const profile = useGameState((s) => s.profile)
  const locked = useGameState((s) => s.run.status === 'active')
  const power = useSquadPower()
  const [editing, setEditing] = useState<number | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const choose = (slot: number, heroId: string) => {
    const res = gameActions.setSquadSlot(slot, heroId)
    setMessage(res.ok ? null : (res.reason ?? 'That change is not allowed.'))
    if (res.ok) setEditing(null)
  }

  return (
    <Panel title="Squad formation" action={<Badge tone={locked ? 'warn' : 'muted'}>{locked ? 'Locked in a Rift' : 'Up to 4 Heroes'}</Badge>}>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {SLOT_LABEL.map((label, slot) => {
          const hero = findHero(profile, profile.squad[slot])
          const cls = hero ? getHunterClass(hero.classId) : undefined
          const entry = power.slots[slot]
          return (
            <li
              key={label}
              className={cn(
                'flex flex-col items-center rounded-md border p-3 text-center',
                hero ? 'border-gold/25 bg-night/70' : 'border-dashed border-steel bg-night/40',
                editing === slot && 'ring-2 ring-gold',
              )}
            >
              <p className="label">{label}</p>
              <div
                className="mt-2 flex h-[104px] w-full items-center justify-center rounded-md"
                style={{ background: cls ? `radial-gradient(circle at 50% 50%, ${cls.accent}26 0%, transparent 70%)` : undefined }}
              >
                {hero && cls ? (
                  <HeroSprite classId={cls.id} state="idle" facing="down" scale={3} label={`${heroName(hero)} in ${label}`} />
                ) : (
                  <span className="text-xs text-mist">Empty slot</span>
                )}
              </div>
              {hero && cls ? (
                <>
                  <p className="mt-2 font-display text-base font-bold text-bone">{heroName(hero)}</p>
                  <p className={cn('font-pixel text-[11px] uppercase tracking-[0.1em]', RARITY_TEXT[hero.rarity])}>
                    {RARITY_LABEL[hero.rarity]} · Lv {hero.level}
                  </p>
                  <p className="mt-2 font-pixel text-xl tabular-nums text-gold-soft" title="Hero Power">
                    {entry.heroPower}
                  </p>
                  <p className="text-[11px] leading-snug text-mist">
                    {slot === 0
                      ? 'leads in the Rift'
                      : `adds +${entry.contribution} to the squad (+${entry.aura.attack} ATK, +${entry.aura.maxHp} HP, +${entry.aura.defense} DEF)`}
                  </p>
                </>
              ) : (
                <p className="mt-3 text-xs text-mist">Add a Hero to raise Squad Power.</p>
              )}
              <div className="mt-3 flex w-full flex-wrap justify-center gap-2">
                <button
                  type="button"
                  className="btn-ghost !min-h-[38px] !px-3 !text-[11px]"
                  disabled={locked}
                  aria-expanded={editing === slot}
                  onClick={() => {
                    setMessage(null)
                    setEditing(editing === slot ? null : slot)
                  }}
                >
                  {hero ? 'Change' : 'Add Hero'}
                </button>
                {hero && onInspect && (
                  <button type="button" className="btn-ghost !min-h-[38px] !px-3 !text-[11px]" onClick={() => onInspect(hero.id)}>
                    Details
                  </button>
                )}
                {hero && slot > 0 && (
                  <button
                    type="button"
                    className="btn-ghost !min-h-[38px] !px-3 !text-[11px]"
                    disabled={locked}
                    onClick={() => {
                      const res = gameActions.clearSquadSlot(slot)
                      setMessage(res.ok ? null : (res.reason ?? null))
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ul>

      {editing !== null && (
        <div className="mt-4 rounded-md border border-gold/20 bg-night/70 p-3">
          <p className="label mb-2">Choose a Hero for {SLOT_LABEL[editing]}</p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {profile.heroes.map((hero) => {
              const cls = getHunterClass(hero.classId)
              const blocker = squadBlocker(profile, editing, hero.id)
              const here = profile.squad[editing] === hero.id
              return (
                <li key={hero.id}>
                  <button
                    type="button"
                    disabled={!!blocker || here}
                    onClick={() => choose(editing, hero.id)}
                    className="flex w-full items-center gap-2.5 rounded-md border border-steel p-1.5 text-left transition-colors enabled:hover:border-gold/60 disabled:opacity-50"
                  >
                    <HeroPortrait classId={cls.id} accent={cls.accent} name={cls.name} size={48} />
                    <span className="min-w-0">
                      <span className="block font-display text-sm font-semibold text-bone">{heroName(hero)}</span>
                      <span className="block text-[11px] leading-snug text-mist">
                        {here ? 'In this slot' : (blocker ?? `Lv ${hero.level} · ${RARITY_LABEL[hero.rarity]}`)}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <p className="mt-3 min-h-[20px] text-xs text-blood" role="status" aria-live="polite">
        {message}
      </p>
    </Panel>
  )
}
