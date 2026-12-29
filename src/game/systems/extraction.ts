import { getItem } from '../data/items'
import type { ItemStack } from '../types'

export const EXTRACTION_HOLD_MS = 3000
export const EXTRACTION_RADIUS = 60

export interface ExtractionState {
  phase: 'idle' | 'channeling' | 'complete'
  /** 0..1 */
  progress: number
}

export const initialExtraction: ExtractionState = { phase: 'idle', progress: 0 }

/** Standing inside the portal charges extraction; stepping out resets it. */
export function tickExtraction(state: ExtractionState, inZone: boolean, dtMs: number): ExtractionState {
  if (state.phase === 'complete') return state
  if (!inZone) return state.phase === 'idle' && state.progress === 0 ? state : initialExtraction
  const progress = Math.min(1, state.progress + dtMs / EXTRACTION_HOLD_MS)
  return { phase: progress >= 1 ? 'complete' : 'channeling', progress }
}

export type RunOutcome = 'extracted' | 'dead'

export interface RunSettlement {
  outcome: RunOutcome
  kept: ItemStack[]
  lost: ItemStack[]
  keptValue: number
  lostValue: number
}

const valueOf = (items: ItemStack[]) => items.reduce((sum, s) => sum + getItem(s.itemId).value * s.qty, 0)

/**
 * Extraction rule for Phase 1: whatever is in the backpack when you extract is
 * kept. If you die, the backpack is lost. Equipped gear is never lost.
 */
export function settleRun(outcome: RunOutcome, backpack: ItemStack[]): RunSettlement {
  const kept = outcome === 'extracted' ? backpack : []
  const lost = outcome === 'dead' ? backpack : []
  return { outcome, kept, lost, keptValue: valueOf(kept), lostValue: valueOf(lost) }
}
