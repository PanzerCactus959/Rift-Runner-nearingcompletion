import { AlertTriangle } from 'lucide-react'
import { useGameState } from '@/game/state/store'
import { cn } from '@/lib/cn'

/** Boss name, health, phase and the current attack warning. Shown while the boss is fighting. */
export function BossBar() {
  const boss = useGameState((s) => s.run.boss)
  const active = useGameState((s) => s.run.status === 'active')
  if (!active || !boss?.engaged) return null

  const pct = boss.maxHp > 0 ? Math.max(0, Math.min(1, boss.hp / boss.maxHp)) : 0
  const enraged = boss.phase === 2

  return (
    <div className="pointer-events-none absolute left-1/2 top-3 z-10 w-[min(560px,86%)] -translate-x-1/2" aria-live="polite">
      <div className="flex items-end justify-between px-1">
        <p className="font-display text-sm font-bold uppercase tracking-[0.14em] text-bone [text-shadow:0_2px_0_#080b13]">
          {boss.name}
        </p>
        <span
          className={cn(
            'rounded-sm border px-2 py-0.5 font-pixel text-[11px] uppercase tracking-[0.1em]',
            enraged ? 'border-blood/70 bg-blood/20 text-blood' : 'border-gold/50 bg-void/70 text-gold-soft',
          )}
        >
          Phase {enraged ? 'II' : 'I'}
        </span>
      </div>
      <div
        className="relative mt-1 h-4 overflow-hidden rounded-sm border border-void bg-void/90"
        role="progressbar"
        aria-label={`${boss.name} health`}
        aria-valuenow={boss.hp}
        aria-valuemin={0}
        aria-valuemax={boss.maxHp}
      >
        <div
          className={cn('h-full origin-left transition-transform duration-150', enraged ? 'bg-[#d0583a]' : 'bg-[#6f9a64]')}
          style={{ transform: `scaleX(${pct})` }}
        />
        <div className="absolute inset-y-0 left-1/2 w-px bg-bone/60" aria-hidden />
      </div>
      <div className="mt-1 flex h-6 items-center justify-between px-1">
        <span className="font-pixel text-xs tabular-nums text-mist">
          {boss.hp} / {boss.maxHp}
        </span>
        {boss.attack && (
          <span
            className={cn(
              'relative flex items-center gap-1.5 overflow-hidden rounded-sm border px-2.5 py-0.5 font-pixel text-xs uppercase tracking-[0.08em]',
              boss.playerInDanger ? 'animate-pulse border-bone bg-blood text-bone' : 'border-blood/60 bg-void/80 text-blood',
            )}
          >
            <span
              aria-hidden
              className="absolute inset-y-0 left-0 w-full origin-left bg-blood/30"
              style={{ transform: `scaleX(${boss.attackProgress})` }}
            />
            <AlertTriangle size={12} className="relative" aria-hidden />
            <span className="relative">
              {boss.attack}
              {boss.playerInDanger ? ': MOVE OR DASH' : ''}
            </span>
          </span>
        )}
      </div>
    </div>
  )
}
