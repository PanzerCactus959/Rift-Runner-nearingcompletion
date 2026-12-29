import type { Rng } from './rng'

export interface HitResult {
  damage: number
  crit: boolean
}

/**
 * Damage = attack scaled by a small variance, minus defense, never below 1.
 * Crits deal 1.75x before defense.
 */
export function resolveHit(attack: number, defense: number, critChance: number, rng: Rng): HitResult {
  const variance = 0.85 + rng() * 0.3
  const crit = rng() < critChance
  const raw = attack * variance * (crit ? 1.75 : 1)
  return { damage: Math.max(1, Math.round(raw - defense)), crit }
}

export const PLAYER_COMBAT = {
  attackCooldownMs: 420,
  attackStaminaCost: 9,
  attackRange: 54,
  /** Half-angle of the swing arc in radians. */
  attackArc: Math.PI / 2.4,
  dashStaminaCost: 24,
  dashDurationMs: 160,
  dashSpeedMultiplier: 3.2,
  dashCooldownMs: 700,
  staminaRegenPerSec: 16,
  /** Delay after spending stamina before regen resumes. */
  staminaRegenDelayMs: 600,
  invulnerableAfterHitMs: 350,
} as const

export function isInArc(
  originX: number,
  originY: number,
  facingAngle: number,
  targetX: number,
  targetY: number,
  range: number,
  halfArc: number,
): boolean {
  const dx = targetX - originX
  const dy = targetY - originY
  if (dx * dx + dy * dy > range * range) return false
  const angle = Math.atan2(dy, dx)
  let diff = Math.abs(angle - facingAngle)
  if (diff > Math.PI) diff = Math.PI * 2 - diff
  return diff <= halfArc
}
