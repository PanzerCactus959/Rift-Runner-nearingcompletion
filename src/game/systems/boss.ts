import { ANCIENT_TREANT_CONFIG, type BossConfig, type BossPhaseId } from '../data/bossConfig'
import type { ItemStack, Vec2 } from '../types'
import { isInArc } from './combat'
import { pickWeighted, type Rng } from './rng'

/**
 * Pure rules for the Ancient Treant encounter. No Phaser or React imports, so the
 * numbers, geometry and fairness guarantees can be tested without a browser.
 * All tuning lives in `data/bossConfig.ts`.
 */

export type BossPhase = BossPhaseId
export type BossAttackId = keyof BossConfig['attacks']

export interface BossAttackSpec {
  label: string
  telegraphMs: Record<BossPhase, number>
  recoveryMs: Record<BossPhase, number>
  damageMult: number
}

const CFG = ANCIENT_TREANT_CONFIG

export const MIN_TELEGRAPH_MS = CFG.minTelegraphMs
export const BOSS_ATTACKS: Record<BossAttackId, BossAttackSpec> = CFG.attacks
export const BOSS_NAME = CFG.name

/** Geometry plus the pacing values the controller reads every frame. */
export const BOSS_GEOMETRY = {
  ...CFG.geometry,
  decisionGapMs: CFG.decisionGapMs,
  speedMult: CFG.speedMult,
  phaseTransitionMs: CFG.phaseTransitionMs,
  hitGraceMs: CFG.hitGraceMs,
}

export interface Arena {
  x: number
  y: number
  /** Playable radius in px. */
  r: number
}

export interface BossHud {
  name: string
  hp: number
  maxHp: number
  phase: BossPhase
  /** True once the boss has noticed the player and is fighting. */
  engaged: boolean
  /** Label of the attack currently being telegraphed, if any. */
  attack: string | null
  /** 0..1 progress through the current telegraph. */
  attackProgress: number
  /** True while the player is standing inside the warning area. */
  playerInDanger: boolean
}

export function bossPhase(hp: number, maxHp: number, phase2At: number): BossPhase {
  return hp <= maxHp * phase2At ? 2 : 1
}

export function bossDamage(attackStat: number, id: BossAttackId): number {
  return Math.round(attackStat * BOSS_ATTACKS[id].damageMult)
}

/**
 * Picks the next attack from distance and phase. Returns null when the player is
 * out of range and the boss should keep walking. Never repeats one attack more than twice.
 */
export function chooseAttack(phase: BossPhase, dist: number, last: BossAttackId | null, repeats: number, rng: Rng): BossAttackId | null {
  const g = BOSS_GEOMETRY
  const options: { item: BossAttackId; weight: number }[] = []
  if (dist <= g.swingRange + 20) {
    options.push({ item: 'swing', weight: 3 }, { item: 'root-strike', weight: 1 })
    if (phase === 2 && dist <= g.slamUseRange) options.push({ item: 'slam', weight: 2 })
  } else if (dist <= g.rootMaxRange) {
    options.push({ item: 'root-strike', weight: 3 })
    if (phase === 2 && dist <= g.slamUseRange) options.push({ item: 'slam', weight: 1 })
  }
  const filtered = options.filter((o) => !(o.item === last && repeats >= 2))
  const pool = filtered.length > 0 ? filtered : options
  return pool.length > 0 ? pickWeighted(rng, pool) : null
}

export const circleHit = (px: number, py: number, cx: number, cy: number, r: number) => Math.hypot(px - cx, py - cy) <= r

export const swingHit = (bx: number, by: number, angle: number, px: number, py: number) =>
  isInArc(bx, by, angle, px, py, BOSS_GEOMETRY.swingRange, BOSS_GEOMETRY.swingHalfArc)

export const inArena = (x: number, y: number, arena: Arena, margin = 0) => Math.hypot(x - arena.x, y - arena.y) <= arena.r + margin

export function clampToArena(x: number, y: number, arena: Arena, inset: number): Vec2 {
  const dx = x - arena.x
  const dy = y - arena.y
  const d = Math.hypot(dx, dy)
  const max = arena.r - inset
  if (d <= max || d === 0) return { x, y }
  return { x: arena.x + (dx / d) * max, y: arena.y + (dy / d) * max }
}

/** Where roots erupt: the first under the player, the rest fanned around them (phase 2). Always inside the arena. */
export function rootTargets(player: Vec2, phase: BossPhase, arena: Arena, rng: Rng): Vec2[] {
  const count = BOSS_GEOMETRY.rootCount[phase]
  const targets: Vec2[] = []
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2
    const offset = i === 0 ? 0 : 90 + rng() * 40
    targets.push(clampToArena(player.x + Math.cos(angle) * offset, player.y + Math.sin(angle) * offset, arena, 30))
  }
  return targets
}

/** True if no solid tile lies on the straight line between the two points. */
export function hasLineOfSight(solid: boolean[], width: number, tile: number, x0: number, y0: number, x1: number, y1: number): boolean {
  const dist = Math.hypot(x1 - x0, y1 - y0)
  const steps = Math.max(1, Math.ceil(dist / 8))
  for (let i = 1; i < steps; i++) {
    const t = i / steps
    const tx = Math.floor((x0 + (x1 - x0) * t) / tile)
    const ty = Math.floor((y0 + (y1 - y0) * t) / tile)
    if (solid[ty * width + tx]) return false
  }
  return true
}

// ---------------------------------------------------------------- Warning and damage shapes

export type BossShape =
  | { kind: 'cone'; x: number; y: number; range: number; angle: number; halfArc: number }
  | { kind: 'circle'; x: number; y: number; r: number }

/**
 * The single description of where an attack hurts. The warning indicator draws
 * these shapes and the strike tests against these same shapes, so what you see is
 * exactly what hits.
 */
export function attackShapes(id: BossAttackId, boss: Vec2, angle: number, targets: Vec2[]): BossShape[] {
  const g = BOSS_GEOMETRY
  if (id === 'swing') return [{ kind: 'cone', x: boss.x, y: boss.y, range: g.swingRange, angle, halfArc: g.swingHalfArc }]
  if (id === 'slam') return [{ kind: 'circle', x: boss.x, y: boss.y, r: g.slamRadius }]
  return targets.map((t) => ({ kind: 'circle' as const, x: t.x, y: t.y, r: g.rootRadius }))
}

export function shapeContains(shape: BossShape, px: number, py: number): boolean {
  return shape.kind === 'cone'
    ? isInArc(shape.x, shape.y, shape.angle, px, py, shape.range, shape.halfArc)
    : circleHit(px, py, shape.x, shape.y, shape.r)
}

/** Index of the first shape that contains the point and has a clear line of sight to it, or -1. */
export function firstHitShape(shapes: BossShape[], px: number, py: number, visible: (shape: BossShape) => boolean = () => true): number {
  return shapes.findIndex((s) => shapeContains(s, px, py) && visible(s))
}

// ---------------------------------------------------------------- Config checks and pacing

/** Returns a list of rule violations; an empty list means the config is fair. */
export function validateBossConfig(cfg: BossConfig = CFG): string[] {
  const errors: string[] = []
  if (!(cfg.phase2Threshold > 0 && cfg.phase2Threshold < 1)) errors.push('phase2Threshold must be between 0 and 1')
  if (cfg.maxHp <= 0 || cfg.attack <= 0 || cfg.speed <= 0) errors.push('maxHp, attack and speed must be positive')
  if (cfg.hitGraceMs < cfg.minTelegraphMs * 0.75) errors.push('hitGraceMs is too short to prevent chained hits')
  for (const [id, spec] of Object.entries(cfg.attacks)) {
    for (const phase of [1, 2] as const) {
      if (spec.telegraphMs[phase] < cfg.minTelegraphMs) errors.push(`${id} phase ${phase} telegraph is below ${cfg.minTelegraphMs}ms`)
      if (spec.recoveryMs[phase] < cfg.minRecoveryMs) errors.push(`${id} phase ${phase} recovery is below ${cfg.minRecoveryMs}ms`)
    }
    if (spec.damageMult <= 0) errors.push(`${id} damageMult must be positive`)
  }
  if (cfg.geometry.rootMinRange >= cfg.geometry.rootMaxRange) errors.push('rootMinRange must be below rootMaxRange')
  if (cfg.geometry.slamUseRange > cfg.geometry.slamRadius * 1.5) errors.push('slamUseRange is far outside the slam radius')
  return errors
}

export interface BalanceReport {
  playerHitsToKillBoss: number
  /** Seconds of pure swinging, ignoring dodging and stamina regen. */
  swingSecondsToKill: number
  bossHitDamage: Record<BossAttackId, number>
  /** Hits the player can absorb at full health from the average attack. */
  hitsToKillPlayer: number
  /** Fastest the boss can start two attacks back to back, in seconds. */
  minSecondsBetweenAttacks: Record<BossPhase, number>
  /** Earliest two boss hits can land on the player, in seconds. */
  minSecondsBetweenPlayerHits: Record<BossPhase, number>
}

/** Derived pacing for given player stats, so the config can be reviewed against the Warrior. */
export function bossBalanceReport(
  player: { maxHp: number; defense: number; attack: number; critChance: number },
  cfg: BossConfig = CFG,
  swingCooldownMs = 420,
): BalanceReport {
  const hit = Math.max(1, player.attack * (1 + player.critChance * 0.75) - cfg.defense)
  const bossHitDamage = Object.fromEntries(
    (Object.keys(cfg.attacks) as BossAttackId[]).map((id) => [id, Math.max(1, Math.round(cfg.attack * cfg.attacks[id].damageMult) - player.defense)]),
  ) as Record<BossAttackId, number>
  const avg = Object.values(bossHitDamage).reduce((a, b) => a + b, 0) / Object.values(bossHitDamage).length
  const gap = (phase: BossPhase) =>
    Math.min(...Object.values(cfg.attacks).map((a) => a.telegraphMs[phase] + a.recoveryMs[phase])) + cfg.decisionGapMs[phase]
  const hits = Math.ceil(cfg.maxHp / hit)
  return {
    playerHitsToKillBoss: hits,
    swingSecondsToKill: Math.round(((hits * swingCooldownMs) / 1000) * 10) / 10,
    bossHitDamage,
    hitsToKillPlayer: Math.ceil(player.maxHp / avg),
    minSecondsBetweenAttacks: { 1: gap(1) / 1000, 2: gap(2) / 1000 },
    minSecondsBetweenPlayerHits: {
      1: Math.max(cfg.hitGraceMs, gap(1)) / 1000,
      2: Math.max(cfg.hitGraceMs, gap(2)) / 1000,
    },
  }
}

export const BOSS_REWARDS = {
  guaranteed: [
    { itemId: 'treant-heartwood', qty: 2 },
    { itemId: 'rift-shard', qty: 3 },
    { itemId: 'greater-draught', qty: 2 },
  ] as ItemStack[],
  chance: [{ itemId: 'treantbark-armor', qty: 1, chance: 0.6 }],
}

/** Contents of the reward container. The caller is responsible for dropping it only once. */
export function rollBossRewards(rng: Rng): ItemStack[] {
  const drops = BOSS_REWARDS.guaranteed.map((s) => ({ ...s }))
  for (const entry of BOSS_REWARDS.chance) {
    if (rng() < entry.chance) drops.push({ itemId: entry.itemId, qty: entry.qty })
  }
  return drops
}
