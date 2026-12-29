import { cn } from '@/lib/cn'

interface Props {
  label: string
  value: number
  max: number
  tone: 'hp' | 'stamina' | 'xp' | 'instability'
  className?: string
}

const FILL: Record<Props['tone'], string> = {
  hp: 'bg-blood',
  stamina: 'bg-moss',
  xp: 'bg-arcane',
  instability: 'bg-gold',
}

/** Segmented-feel pixel bar. Width is a transform-free inline width on purpose: it is the data, not an animation. */
export function StatBar({ label, value, max, tone, className }: Props) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className={cn('w-full', className)}>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="label">{label}</span>
        <span className="font-pixel text-xs tabular-nums text-bone">
          {Math.round(value)} / {Math.round(max)}
        </span>
      </div>
      <div
        className="h-3 overflow-hidden rounded-sm border border-void bg-void"
        role="progressbar"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={Math.round(max)}
      >
        <div
          className={cn('h-full origin-left transition-transform duration-100', FILL[tone])}
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
    </div>
  )
}
