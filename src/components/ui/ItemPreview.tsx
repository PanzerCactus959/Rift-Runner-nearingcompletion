import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { getItem } from '@/game/data/items'
import { gameActions, useGameState } from '@/game/state/store'
import { useSelectedHero } from '@/game/state/hooks'
import { equipBlocker, heroName } from '@/game/systems/heroes'
import { itemTags, statRows, typeLine, formatStat } from '@/game/systems/itemView'
import { cn } from '@/lib/cn'
import { ItemSprite } from './ItemSprite'
import { RARITY_HEX, RARITY_TEXT } from './rarity'

/** Where the item is being viewed from; decides which actions the preview offers. */
export type PreviewContext = 'stash' | 'equipped' | 'info' | 'armory'

export interface PreviewTarget {
  itemId: string
  context: PreviewContext
  qty?: number
}

interface PreviewApi {
  open: (target: PreviewTarget) => void
  close: () => void
}

const PreviewContextValue = createContext<PreviewApi | null>(null)

export function useItemPreview(): PreviewApi {
  const api = useContext(PreviewContextValue)
  if (!api) return { open: () => undefined, close: () => undefined }
  return api
}

export function ItemPreviewProvider({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<PreviewTarget | null>(null)
  const close = useCallback(() => setTarget(null), [])
  const api = useMemo(() => ({ open: setTarget, close }), [close])
  return (
    <PreviewContextValue.Provider value={api}>
      {children}
      {target && <ItemPreviewDialog target={target} onClose={close} />}
    </PreviewContextValue.Provider>
  )
}

function ItemPreviewDialog({ target, onClose }: { target: PreviewTarget; onClose: () => void }) {
  const def = getItem(target.itemId)
  const locked = useGameState((s) => s.run.status === 'active')
  const hero = useSelectedHero()
  const equippedId = def.slot ? hero.equipment[def.slot] : undefined
  const blocker = def.kind === 'equipment' ? equipBlocker(hero, def) : null
  const owned = useGameState((s) => s.profile.stash.find((x) => x.itemId === def.id)?.qty ?? 0)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      previous?.focus?.()
    }
  }, [onClose])

  const compare = def.kind === 'equipment' && target.context !== 'equipped' ? equippedId : undefined
  const rows = statRows(def, compare)
  const equippedName = compare ? getItem(compare).name : undefined
  const tags = itemTags(def)
  const frame = { '--rarity': RARITY_HEX[def.rarity] } as React.CSSProperties

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-void/80 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${def.name} details`}
        className="panel max-h-[92dvh] w-full max-w-[440px] overflow-y-auto p-5"
      >
        <div className="flex items-start gap-4">
          <div
            className="item-slot item-slot-filled relative flex h-[124px] w-[124px] shrink-0 items-center justify-center"
            style={frame}
            data-rarity={def.rarity}
          >
            {def.rarity === 'legendary' && <span className="item-shimmer-layer" aria-hidden />}
            <ItemSprite itemId={def.id} size={108} className="item-art relative z-10" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className={cn('font-display text-xl font-bold leading-tight', RARITY_TEXT[def.rarity])}>{def.name}</h2>
            <p className="label mt-1">{typeLine(def)}</p>
            {target.context === 'stash' && <p className="mt-2 text-xs text-mist">Owned: {owned}</p>}
            {tags.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((t) => (
                  <li key={t} className="rounded-sm border border-steel bg-night px-1.5 py-0.5 font-pixel text-[10px] uppercase tracking-[0.08em] text-mist">
                    {t}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close item details"
            className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-mist hover:bg-iron hover:text-bone focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-mist">{def.description}</p>

        {rows.length > 0 && (
          <div className="mt-4 rounded-md bg-night/70 p-3">
            <ul className="space-y-1.5">
              {rows.map((r) => (
                <li key={r.key} className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-mist">{r.label}</span>
                  <span className="flex items-baseline gap-2">
                    <span className={cn('font-pixel tabular-nums', r.value < 0 ? 'text-blood' : 'text-moss')}>{formatStat(r.key, r.value)}</span>
                    {r.delta !== undefined && r.delta !== 0 && (
                      <span className={cn('font-pixel text-xs tabular-nums', r.delta > 0 ? 'text-moss' : 'text-blood')}>
                        ({r.delta > 0 ? '▲' : '▼'} {formatStat(r.key, Math.abs(r.delta)).replace('+', '')})
                      </span>
                    )}
                  </span>
                </li>
              ))}
            </ul>
            {equippedName && <p className="mt-2 text-xs text-mist">Compared with {heroName(hero)}'s equipped {equippedName}.</p>}
          </div>
        )}
        {def.heal && <p className="mt-3 text-sm text-moss">Restores {def.heal} health during a run (Q).</p>}
        {def.restoreStamina && <p className="mt-3 text-sm text-arcane">Restores {def.restoreStamina} stamina during a run (R).</p>}

        <div className="mt-4">
          <p className="label">Source</p>
          <p className="mt-1 text-xs leading-relaxed text-mist">{def.source}</p>
        </div>

        <div className="mt-5 space-y-2">
          {target.context === 'stash' && def.kind === 'equipment' && (
            <>
              <button
                type="button"
                className="btn-primary w-full"
                disabled={locked || !!blocker}
                onClick={() => {
                  if (gameActions.equip(def.id)) onClose()
                }}
              >
                Equip on {heroName(hero)}
              </button>
              {blocker && <p className="text-xs text-blood">{blocker}</p>}
            </>
          )}
          {target.context === 'equipped' && (
            <button
              type="button"
              className="btn-ghost w-full"
              disabled={locked}
              onClick={() => {
                if (def.slot && gameActions.unequip(def.slot)) onClose()
              }}
            >
              Unequip
            </button>
          )}
          {target.context === 'stash' && (
            <button
              type="button"
              className="btn-ghost w-full !text-xs"
              disabled={locked}
              onClick={() => {
                if (!confirmDiscard) {
                  setConfirmDiscard(true)
                  window.setTimeout(() => setConfirmDiscard(false), 3000)
                  return
                }
                setConfirmDiscard(false)
                gameActions.discardItem(def.id, 1)
                if (owned <= 1) onClose()
              }}
            >
              {confirmDiscard ? 'Click again: discard 1 permanently' : 'Discard 1 to free space'}
            </button>
          )}
          {target.context === 'armory' && (
            <div className="flex gap-2">
              <button type="button" className="btn-primary flex-1" disabled={locked} onClick={() => gameActions.grantDevItem(def.id, 1)}>
                Grant 1
              </button>
              {def.stackable && (
                <button type="button" className="btn-ghost flex-1" disabled={locked} onClick={() => gameActions.grantDevItem(def.id, 5)}>
                  Grant 5
                </button>
              )}
            </div>
          )}
          {locked && (target.context === 'stash' || target.context === 'equipped' || target.context === 'armory') && (
            <p className="text-xs text-mist">Locked while a Rift is active.</p>
          )}
        </div>
      </div>
    </div>
  )
}
