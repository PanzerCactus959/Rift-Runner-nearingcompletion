import { X } from 'lucide-react'
import { gameActions, useGameState } from '@/game/state/store'

/** One-off message, e.g. an expedition that was settled after the page was refreshed. */
export function NoticeBanner() {
  const notice = useGameState((s) => s.notice)
  if (!notice) return null
  return (
    <div role="status" className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-blood/40 bg-blood/10 p-3 text-sm text-bone">
      <p className="leading-relaxed">{notice}</p>
      <button type="button" className="shrink-0 rounded p-1 text-mist hover:text-bone" aria-label="Dismiss" onClick={() => gameActions.dismissNotice()}>
        <X size={16} aria-hidden />
      </button>
    </div>
  )
}
