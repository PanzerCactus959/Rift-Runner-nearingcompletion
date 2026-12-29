import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('panel p-4', className)}>
      {(title || action) && (
        <header className="mb-3 flex items-center justify-between gap-2">
          {title && <h3 className="label text-gold-soft">{title}</h3>}
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export type BadgeTone = 'neutral' | 'gold' | 'good' | 'warn' | 'muted'

const BADGE: Record<BadgeTone, string> = {
  neutral: 'border-steel text-mist',
  gold: 'border-gold/50 text-gold-soft bg-gold/10',
  good: 'border-moss/50 text-moss bg-moss/10',
  warn: 'border-blood/50 text-blood bg-blood/10',
  muted: 'border-steel/60 text-mist/70',
}

export function Badge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-sm border px-2 py-0.5 font-pixel text-[11px] uppercase tracking-[0.1em]',
        BADGE[tone],
      )}
    >
      {children}
    </span>
  )
}

export function PageHeader({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-10 max-w-3xl">
      <p className="label mb-3 text-gold">{eyebrow}</p>
      <h1 className="font-display text-4xl font-bold tracking-[-0.02em] text-bone md:text-5xl">{title}</h1>
      {children && <p className="mt-4 max-w-[62ch] text-base leading-relaxed text-mist">{children}</p>}
    </header>
  )
}

export function Page({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className={cn('mx-auto w-full px-4 py-12 md:px-8 md:py-16', wide ? 'max-w-[1400px]' : 'max-w-6xl')}>
      {children}
    </div>
  )
}
