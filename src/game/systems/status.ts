/**
 * Status effects that seasonal monsters put on the player. Pure and time-driven, so the rules can be tested
 * without Phaser. Times are scene milliseconds.
 *
 * Fairness rules built in:
 *  - Poison can never kill: it stops at 1 HP. Burning can.
 *  - Three chills become a freeze, a freeze lasts 1.2 s and cannot be re-applied for 4 s (no freeze lock).
 *  - Dashing puts out burning.
 *  - Re-applying an effect refreshes its timer; only some effects stack.
 */
import type { StatusId } from '../types'

export interface StatusDef {
  id: StatusId
  label: string
  /** CSS colour for HUD chips. */
  color: string
  /** Phaser tint while active. */
  tint: number
  durationMs: number
  maxStacks: number
  /** Damage over time: damage per stack every `tickMs`. */
  tickMs?: number
  dotPerStack?: number
  lethal?: boolean
  /** Speed multiplier per stack, multiplied together. */
  speedMult?: number
  /** Defense multiplier per stack. */
  defenseMult?: number
  /** Damage taken multiplier while active. */
  damageTakenMult?: number
  rooted?: boolean
  description: string
}

export const STATUS_DEFS: Record<StatusId, StatusDef> = {
  poison: { id: 'poison', label: 'Poison', color: '#8fc47f', tint: 0x9fe08a, durationMs: 5000, maxStacks: 3, tickMs: 1000, dotPerStack: 3, lethal: false, description: 'Damage every second. Stacks to 3. Cannot kill you.' },
  burn: { id: 'burn', label: 'Burning', color: '#f2742c', tint: 0xffa05a, durationMs: 3000, maxStacks: 1, tickMs: 500, dotPerStack: 3, lethal: true, description: 'Fire damage twice a second. Dashing puts it out.' },
  slow: { id: 'slow', label: 'Slowed', color: '#9ccaf0', tint: 0xa8c8f0, durationMs: 2500, maxStacks: 1, speedMult: 0.6, description: 'Move 40% slower.' },
  chill: { id: 'chill', label: 'Chilled', color: '#62d4de', tint: 0x9fe8f0, durationMs: 5000, maxStacks: 3, speedMult: 0.85, description: 'Each stack slows you. Three stacks freeze you.' },
  freeze: { id: 'freeze', label: 'Frozen', color: '#dcfbff', tint: 0xd8f4ff, durationMs: 1200, maxStacks: 1, rooted: true, description: 'You cannot move for a moment. You can still attack.' },
  curse: { id: 'curse', label: 'Cursed', color: '#b09ae0', tint: 0xb89af0, durationMs: 6000, maxStacks: 1, damageTakenMult: 1.2, description: 'You take 20% more damage.' },
  'armor-break': { id: 'armor-break', label: 'Armor broken', color: '#c4a36a', tint: 0xd8b878, durationMs: 5000, maxStacks: 3, defenseMult: 0.88, description: 'Defense falls with each stack, to a minimum of about two thirds.' },
}

export const FREEZE_IMMUNITY_MS = 4000
export const CHILL_TO_FREEZE = 3

interface Active {
  stacks: number
  expiresAt: number
  nextTickAt: number
}

export interface StatusModifiers {
  speedMult: number
  defenseMult: number
  damageTakenMult: number
  rooted: boolean
}

export interface StatusView {
  id: StatusId
  label: string
  color: string
  stacks: number
  remainingMs: number
}

export interface DotResult {
  /** Damage from effects that may kill. */
  lethal: number
  /** Damage from effects that stop at 1 HP. */
  soft: number
}

export class StatusTracker {
  private active = new Map<StatusId, Active>()
  private freezeImmuneUntil = 0

  /** Applies an effect. Returns the effect that actually took hold (a third chill becomes a freeze), or null if blocked. */
  apply(id: StatusId, now: number): StatusId | null {
    this.purge(now)
    if (id === 'freeze' && now < this.freezeImmuneUntil) return null
    if (id === 'chill') {
      if (now < this.freezeImmuneUntil && this.active.has('freeze')) return null
    }
    const def = STATUS_DEFS[id]
    const current = this.active.get(id)
    const stacks = Math.min(def.maxStacks, (current?.stacks ?? 0) + 1)
    this.active.set(id, { stacks, expiresAt: now + def.durationMs, nextTickAt: current?.nextTickAt ?? now + (def.tickMs ?? 0) })
    if (id === 'chill' && stacks >= CHILL_TO_FREEZE) {
      // A third chill freezes, unless the freeze lock guard blocks it. Then chill just stays at two stacks.
      if (now < this.freezeImmuneUntil) {
        this.active.set('chill', { stacks: CHILL_TO_FREEZE - 1, expiresAt: now + def.durationMs, nextTickAt: 0 })
        return 'chill'
      }
      this.active.delete('chill')
      return this.apply('freeze', now)
    }
    if (id === 'freeze') {
      this.freezeImmuneUntil = now + def.durationMs + FREEZE_IMMUNITY_MS
      this.active.delete('chill')
    }
    return id
  }

  /** Damage that came due since the last tick. */
  tick(now: number): DotResult {
    this.purge(now)
    const out: DotResult = { lethal: 0, soft: 0 }
    for (const [id, a] of this.active) {
      const def = STATUS_DEFS[id]
      if (!def.tickMs || !def.dotPerStack) continue
      let guard = 0
      while (now >= a.nextTickAt && a.nextTickAt <= a.expiresAt && guard++ < 4) {
        const dmg = def.dotPerStack * a.stacks
        if (def.lethal) out.lethal += dmg
        else out.soft += dmg
        a.nextTickAt += def.tickMs
      }
    }
    return out
  }

  modifiers(now: number): StatusModifiers {
    this.purge(now)
    const m: StatusModifiers = { speedMult: 1, defenseMult: 1, damageTakenMult: 1, rooted: false }
    for (const [id, a] of this.active) {
      const def = STATUS_DEFS[id]
      if (def.speedMult) m.speedMult *= Math.pow(def.speedMult, a.stacks)
      if (def.defenseMult) m.defenseMult *= Math.pow(def.defenseMult, a.stacks)
      if (def.damageTakenMult) m.damageTakenMult *= def.damageTakenMult
      if (def.rooted) m.rooted = true
    }
    return m
  }

  has(id: StatusId, now: number): boolean {
    this.purge(now)
    return this.active.has(id)
  }

  stacks(id: StatusId, now: number): number {
    this.purge(now)
    return this.active.get(id)?.stacks ?? 0
  }

  /** Dashing puts out fire. */
  extinguish() {
    this.active.delete('burn')
  }

  clear() {
    this.active.clear()
    this.freezeImmuneUntil = 0
  }

  view(now: number): StatusView[] {
    this.purge(now)
    return [...this.active.entries()].map(([id, a]) => ({
      id,
      label: STATUS_DEFS[id].label,
      color: STATUS_DEFS[id].color,
      stacks: a.stacks,
      remainingMs: Math.max(0, a.expiresAt - now),
    }))
  }

  /** The tint of the most recently dangerous effect, or null. */
  tint(now: number): number | null {
    this.purge(now)
    const order: StatusId[] = ['freeze', 'burn', 'poison', 'curse', 'chill', 'slow', 'armor-break']
    for (const id of order) if (this.active.has(id)) return STATUS_DEFS[id].tint
    return null
  }

  private purge(now: number) {
    for (const [id, a] of this.active) if (now >= a.expiresAt) this.active.delete(id)
  }
}

/** Roll the statuses a landed hit applies. `roll` returns 0..1. */
export function rollStatuses(onHit: { effect: StatusId; chance: number }[] | undefined, roll: () => number): StatusId[] {
  if (!onHit) return []
  return onHit.filter((s) => roll() < s.chance).map((s) => s.effect)
}
