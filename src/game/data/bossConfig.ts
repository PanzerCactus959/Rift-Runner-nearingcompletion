/**
 * Ancient Treant tuning. This is the single place to change the fight.
 *
 * Reference numbers the defaults were checked against (level 1 Warrior with the
 * starter kit: Rusted Longsword + Padded Jerkin):
 *   player: 140 HP, 7 defense, 17 attack, ~12 damage per hit after the boss's defense,
 *           9 stamina per swing, 420 ms swing cooldown, 24 stamina dash with invulnerability.
 *   boss hits for ~17 (swing), ~11 (root), ~23 (slam) after the player's defense.
 * `bossBalanceReport` in systems/boss.ts prints the derived pacing for any player stats.
 *
 * Rules every value must respect (checked by `validateBossConfig`):
 *   - every attack telegraphs for at least `minTelegraphMs`
 *   - every attack leaves at least `minRecoveryMs` of recovery
 *   - the player is invulnerable for `hitGraceMs` after any boss hit (no stun-lock)
 */
export type BossPhaseId = 1 | 2
export type PhaseValue = Record<BossPhaseId, number>
const phases = (one: number, two: number): PhaseValue => ({ 1: one, 2: two })

export interface BossAttackConfig {
  label: string
  /** Warning shown before damage lands. */
  telegraphMs: PhaseValue
  /** Time the boss cannot act after the strike. */
  recoveryMs: PhaseValue
  /** Multiplier on the boss attack stat. */
  damageMult: number
}

export const ANCIENT_TREANT_CONFIG = {
  id: 'ancient-treant',
  name: 'Ancient Treant',
  title: 'Guardian of the Hollow Heart',

  // --- Core stats
  maxHp: 560,
  /** Base attack stat. Each attack multiplies it by its `damageMult`. */
  attack: 24,
  defense: 5,
  xp: 400,
  /** Collision/reach radius in px. */
  size: 34,
  aggroRange: 380,
  /** Walking speed in px/s. */
  speed: 62,
  speedMult: phases(1, 1.3),

  // --- Phases
  /** Phase 2 begins when health falls to this fraction. */
  phase2Threshold: 0.5,
  /** Roar time at the phase change. The boss cannot be hurt during it. */
  phaseTransitionMs: 1600,

  // --- Pacing
  /** Pause between recovering from one attack and starting the next action ("attack cooldown"). */
  decisionGapMs: phases(550, 300),
  /** Invulnerability the player gets after any boss hit. Prevents chained hits (stun-lock). */
  hitGraceMs: 800,
  minTelegraphMs: 700,
  minRecoveryMs: 600,

  attacks: {
    swing: { label: 'Crushing Swing', telegraphMs: phases(900, 720), recoveryMs: phases(900, 650), damageMult: 1 },
    'root-strike': { label: 'Root Strike', telegraphMs: phases(1000, 850), recoveryMs: phases(1000, 700), damageMult: 0.75 },
    slam: { label: 'Ground Slam', telegraphMs: phases(1400, 1400), recoveryMs: phases(1500, 1500), damageMult: 1.25 },
  } satisfies Record<string, BossAttackConfig>,

  // --- Geometry, in px. The warning shapes and the damage shapes both come from these.
  geometry: {
    swingRange: 118,
    swingHalfArc: 0.95,
    rootRadius: 50,
    rootCount: { 1: 1, 2: 3 } as Record<BossPhaseId, number>,
    rootMinRange: 110,
    rootMaxRange: 380,
    slamRadius: 170,
    /** Ground Slam is only chosen when the player is this close. */
    slamUseRange: 210,
    /** The boss only fights while the player is within arena radius + this. */
    engageMargin: 40,
    /** Past this distance outside the arena the boss gives up and resets. */
    leashMargin: 140,
    /** Fraction of max health regained per second while reset. */
    regenPerSec: 0.03,
    /** The boss body stays this far inside the arena edge. */
    edgeInset: 56,
  },
}

export type BossConfig = typeof ANCIENT_TREANT_CONFIG
