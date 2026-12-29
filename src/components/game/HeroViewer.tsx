import { useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import { HUNTER_CLASSES } from '@/game/data/hunters'
import { HERO_FACINGS, HERO_STATES, STATE_FRAMES, type HeroFacing, type HeroState } from '@/game/phaser/art/heroes/types'
import type { HunterClassId } from '@/game/types'
import { Badge, Panel } from '@/components/ui/Primitives'
import { cn } from '@/lib/cn'
import { HeroSprite } from './HeroSprite'

const STATE_LABEL: Record<HeroState, string> = {
  idle: 'Idle',
  walk: 'Walk',
  attack: 'Attack',
  skill: 'Skill',
  hit: 'Hit',
  death: 'Death',
}

const FACING_ICON: Record<HeroFacing, typeof ArrowDown> = { down: ArrowDown, left: ArrowLeft, right: ArrowRight, up: ArrowUp }

/** Plays any Hero's animation in any facing. Shows the art for every class, playable or not. */
export function HeroViewer() {
  const [classId, setClassId] = useState<HunterClassId>('warrior')
  const [state, setState] = useState<HeroState>('walk')
  const [facing, setFacing] = useState<HeroFacing>('down')
  const cls = HUNTER_CLASSES.find((c) => c.id === classId) ?? HUNTER_CLASSES[0]

  return (
    <Panel title="Hero animation viewer" action={<Badge tone="muted">Art preview</Badge>}>
      <div className="grid gap-5 md:grid-cols-[minmax(0,320px)_1fr]">
        <div
          className="flex aspect-square items-center justify-center rounded-md border border-gold/20"
          style={{ background: `radial-gradient(circle at 50% 45%, ${cls.accent}30 0%, #0a0e17 70%)` }}
        >
          <HeroSprite classId={classId} state={state} facing={facing} scale={8} label={`${cls.name}, ${state}, facing ${facing}`} />
        </div>

        <div className="space-y-5">
          <div>
            <p className="label mb-2">Hero</p>
            <div className="flex flex-wrap gap-2">
              {HUNTER_CLASSES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={c.id === classId}
                  onClick={() => setClassId(c.id)}
                  className={cn(
                    'min-h-[40px] rounded-md border px-3 font-display text-xs font-semibold uppercase tracking-[0.08em] transition-colors',
                    c.id === classId ? 'border-gold bg-gold/15 text-gold-soft' : 'border-steel text-mist hover:border-gold/50 hover:text-bone',
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label mb-2">Animation</p>
            <div className="flex flex-wrap gap-2">
              {HERO_STATES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={s === state}
                  onClick={() => setState(s)}
                  className={cn(
                    'min-h-[40px] rounded-md border px-3 text-sm transition-colors',
                    s === state ? 'border-gold bg-gold/15 text-gold-soft' : 'border-steel text-mist hover:border-gold/50 hover:text-bone',
                  )}
                >
                  {STATE_LABEL[s]}
                  <span className="ml-1.5 font-pixel text-[10px] text-mist/70">{STATE_FRAMES[s]}f</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label mb-2">Facing</p>
            <div className="flex gap-2">
              {HERO_FACINGS.map((f) => {
                const Icon = FACING_ICON[f]
                return (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={f === facing}
                    aria-label={`Face ${f}`}
                    onClick={() => setFacing(f)}
                    className={cn(
                      'flex h-10 w-10 items-center justify-center rounded-md border transition-colors',
                      f === facing ? 'border-gold bg-gold/15 text-gold-soft' : 'border-steel text-mist hover:border-gold/50 hover:text-bone',
                    )}
                  >
                    <Icon size={16} aria-hidden />
                  </button>
                )
              })}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-mist">
            {cls.status === 'playable'
              ? `${cls.name} is playable. Skill is drawn for every class; the skill itself is not usable in play yet.`
              : `${cls.name} is drawn and animated but not playable yet. Playable classes arrive in a later stage.`}
          </p>
        </div>
      </div>
    </Panel>
  )
}
