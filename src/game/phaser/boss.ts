import * as Phaser from 'phaser'
import { getMonster } from '../data/monsters'
import {
  BOSS_ATTACKS,
  BOSS_GEOMETRY,
  BOSS_NAME,
  attackShapes,
  bossDamage,
  bossPhase,
  chooseAttack,
  clampToArena,
  firstHitShape,
  hasLineOfSight,
  inArena,
  rootTargets,
  type Arena,
  type BossAttackId,
  type BossHud,
  type BossPhase,
  type BossShape,
} from '../systems/boss'
import { NavAgent, type NavGrid } from '../systems/pathfinding'
import { TILE, type RiftMap } from '../systems/map'
import type { Rng } from '../systems/rng'
import type { Vec2 } from '../types'
import type { MobArt } from './art/monsters'
import type { Mob } from './entities'
import { banner, floatText, hitSpark, shockwave } from './fx'
import { PX } from './sprites'

const BOSS_ART: MobArt = {
  key: 'boss-treant',
  cellW: 64,
  cellH: 72,
  anchorY: 68 / 72,
  body: { w: 30, h: 14, ox: 17, oy: 54 },
  draw: () => undefined,
}

export interface BossEnv {
  scene: Phaser.Scene
  map: RiftMap
  arena: Arena
  rng: Rng
  getPlayer: () => Vec2
  /** Applies one boss hit to the player through the same path as every other damage source. */
  hurtPlayer: (rawAttack: number, time: number, label: string, graceMs?: number) => void
  /** Walkable grid shared with the monsters. */
  grid: NavGrid
  /** Shared per-frame cap on path searches. */
  budget: { left: number }
  /** False while scouting or after the run has ended: the boss stays dormant. */
  isLive: () => boolean
  depth: { telegraph: number }
}

type State = 'dormant' | 'chase' | 'telegraph' | 'recover' | 'transition' | 'dead'

/** Ancient Treant behaviour: two phases, telegraphed attacks, recovery windows, leash and arena limits. */
export class BossController {
  readonly mob: Mob
  phase: BossPhase = 1
  engaged = false
  state: State = 'dormant'

  private readonly env: BossEnv
  private readonly gfx: Phaser.GameObjects.Graphics
  private texKey = 'boss-treant'
  private attack: BossAttackId | null = null
  private last: BossAttackId | null = null
  private repeats = 0
  private telegraphStart = 0
  private telegraphEnd = 0
  private until = 0
  private nextDecisionAt = 0
  private angle = 0
  private targets: Vec2[] = []
  private announced = false
  private shapes: BossShape[] = []
  private inDanger = false
  private readonly nav: NavAgent
  private readonly mark: Phaser.GameObjects.Text

  constructor(env: BossEnv, group: Phaser.Physics.Arcade.Group, x: number, y: number) {
    this.env = env
    const def = getMonster('ancient-treant')
    const sprite = group.create(x, y, 'boss-treant', 0) as Phaser.Physics.Arcade.Sprite
    sprite.setOrigin(0.5, BOSS_ART.anchorY).setScale(PX).setCollideWorldBounds(true).setPushable(false)
    ;(sprite.body as Phaser.Physics.Arcade.Body).setSize(BOSS_ART.body.w, BOSS_ART.body.h).setOffset(BOSS_ART.body.ox, BOSS_ART.body.oy)
    sprite.play('boss-treant-idle')
    this.nav = new NavAgent(env.grid, 97, { halfWidth: 22, waypointRadius: 20, repathMs: 500 })
    this.mob = {
      sprite,
      def,
      art: BOSS_ART,
      hp: def.maxHp,
      nextAttackAt: 0,
      nextHealAt: 0,
      secondHitAt: 0,
      knockUntil: 0,
      windupAt: 0,
      attackAnimUntil: 0,
      alerted: false,
      homeX: x,
      homeY: y,
      wanderUntil: 0,
      wanderTarget: null,
      nav: this.nav,
      dead: false,
      boss: this,
    }
    this.gfx = env.scene.add.graphics().setDepth(env.depth.telegraph)
    this.mark = env.scene.add
      .text(0, 0, '!', { fontFamily: '"Pixelify Sans", monospace', fontSize: '40px', color: '#ff4a3c', stroke: '#080b13', strokeThickness: 6 })
      .setOrigin(0.5)
      .setDepth(95000)
      .setVisible(false)
  }

  /** The boss cannot be hurt while it roars into phase 2. */
  get invulnerable() {
    return this.state === 'transition' || this.state === 'dead'
  }

  private telegraphProgress = 0

  get attackLabel(): string | null {
    return this.state === 'telegraph' && this.attack ? BOSS_ATTACKS[this.attack].label : null
  }

  hud(): BossHud {
    return {
      name: BOSS_NAME,
      hp: Math.max(0, Math.round(this.mob.hp)),
      maxHp: this.mob.def.maxHp,
      phase: this.phase,
      engaged: this.engaged,
      attack: this.attackLabel,
      attackProgress: this.state === 'telegraph' ? this.telegraphProgress : 0,
      playerInDanger: this.state === 'telegraph' && this.inDanger,
    }
  }

  /** Called by the scene after the boss takes a hit. Triggers the phase 2 transition once. */
  onDamaged(time: number) {
    if (this.state === 'dead' || this.phase === 2 || this.mob.hp <= 0) return
    const { def, hp } = this.mob
    if (bossPhase(hp, def.maxHp, def.boss?.phase2At ?? 0.5) === 2) this.enrage(time)
  }

  private enrage(time: number) {
    const { scene } = this.env
    this.phase = 2
    this.state = 'transition'
    this.until = time + BOSS_GEOMETRY.phaseTransitionMs
    this.attack = null
    this.gfx.clear()
    this.mark.setVisible(false)
    const sprite = this.mob.sprite
    sprite.setVelocity(0, 0)
    this.texKey = 'boss-treant-enraged'
    sprite.setTexture(this.texKey, 0)
    sprite.anims.play(`${this.texKey}-idle`)
    scene.cameras.main.shake(500, 0.008)
    shockwave(scene, sprite.x, sprite.y, 220, 0xff7a3c)
    banner(scene, 'ANCIENT TREANT ENRAGED', 'Phase II: roots, slams and a faster stride', '#ff8a5c', true)
  }

  /** Cancels any pending attack and frees the telegraph graphics. The scene spawns the rewards. */
  onDefeated() {
    this.state = 'dead'
    this.mob.dead = true
    this.attack = null
    this.gfx.clear()
    this.gfx.destroy()
    this.mark.destroy()
  }

  destroy() {
    this.gfx.destroy()
    this.mark.destroy()
  }

  update(time: number, delta: number) {
    if (this.state === 'dead') return
    const { sprite, def } = this.mob
    const body = sprite.body as Phaser.Physics.Arcade.Body
    if (!this.env.isLive()) {
      sprite.setVelocity(0, 0)
      this.gfx.clear()
      return
    }

    const player = this.env.getPlayer()
    const { arena } = this.env
    const g = BOSS_GEOMETRY
    const dx = player.x - sprite.x
    const dy = player.y - sprite.y
    const dist = Math.hypot(dx, dy) || 1

    // Engage when the player steps into the arena; give up when they flee far outside it.
    if (!this.engaged && inArena(player.x, player.y, arena, g.engageMargin)) {
      this.engaged = true
      this.state = 'chase'
      this.nextDecisionAt = time + 900
      if (!this.announced) {
        this.announced = true
        banner(this.env.scene, BOSS_NAME.toUpperCase(), def.boss?.title ?? '', '#e0c488', true)
        this.env.scene.cameras.main.shake(300, 0.005)
      }
    } else if (this.engaged && !inArena(player.x, player.y, arena, g.leashMargin)) {
      this.engaged = false
      this.state = 'dormant'
      this.attack = null
      this.gfx.clear()
      this.mark.setVisible(false)
      this.nav.reset()
    }

    if (!this.engaged) {
      // Return to the heart of the arena and recover.
      const home = Math.hypot(arena.x - sprite.x, arena.y - sprite.y)
      if (home > 18) sprite.setVelocity(((arena.x - sprite.x) / home) * def.speed, ((arena.y - sprite.y) / home) * def.speed)
      else sprite.setVelocity(0, 0)
      this.mob.hp = Math.min(def.maxHp, this.mob.hp + def.maxHp * g.regenPerSec * (delta / 1000))
      this.playMove(Math.hypot(body.velocity.x, body.velocity.y) > 8)
      return
    }

    sprite.setFlipX(dx < 0 && this.state !== 'telegraph')
    const speed = def.speed * g.speedMult[this.phase]

    switch (this.state) {
      case 'transition':
        sprite.setVelocity(0, 0)
        if (time >= this.until) {
          this.state = 'chase'
          this.nextDecisionAt = time + 600
        }
        break
      case 'chase': {
        const choice = time >= this.nextDecisionAt ? chooseAttack(this.phase, dist, this.last, this.repeats, this.env.rng) : null
        const sees = hasLineOfSight(this.env.map.solid, this.env.map.width, TILE, sprite.x, sprite.y - 20, player.x, player.y - 20)
        if (choice && sees) {
          this.startTelegraph(choice, time, player)
        } else if (dist > g.swingRange * 0.7) {
          // Walk around pillars and walls instead of pressing into them.
          const steer = this.nav.steer(time, { x: sprite.x, y: sprite.y }, player, speed, this.env.budget)
          sprite.setVelocity(steer.vx, steer.vy)
          this.playMove(true)
        } else {
          sprite.setVelocity(0, 0)
          this.playMove(false)
        }
        break
      }
      case 'telegraph':
        sprite.setVelocity(0, 0)
        this.drawTelegraph(time)
        if (time >= this.telegraphEnd) this.strike(time)
        break
      case 'recover':
        sprite.setVelocity(0, 0)
        if (time >= this.until) {
          this.state = 'chase'
          this.nextDecisionAt = time + g.decisionGapMs[this.phase]
          this.gfx.clear()
        }
        break
      default:
        break
    }

    // Never leave the arena.
    const clamped = clampToArena(sprite.x, sprite.y, arena, g.edgeInset)
    if (clamped.x !== sprite.x || clamped.y !== sprite.y) sprite.setPosition(clamped.x, clamped.y)
  }

  private playMove(moving: boolean) {
    this.mob.sprite.anims.play(`${this.texKey}-${moving ? 'walk' : 'idle'}`, true)
  }

  private startTelegraph(id: BossAttackId, time: number, player: Vec2) {
    const { sprite } = this.mob
    const spec = BOSS_ATTACKS[id]
    this.attack = id
    this.repeats = this.last === id ? this.repeats + 1 : 1
    this.last = id
    this.state = 'telegraph'
    this.telegraphStart = time
    this.telegraphEnd = time + spec.telegraphMs[this.phase]
    this.angle = Math.atan2(player.y - sprite.y, player.x - sprite.x)
    this.targets = id === 'root-strike' ? rootTargets(player, this.phase, this.env.arena, this.env.rng) : []
    // One description of the danger area: the warning is drawn from it and the strike is tested against it.
    this.shapes = attackShapes(id, { x: sprite.x, y: sprite.y }, this.angle, this.targets)
    sprite.anims.stop()
    sprite.setFlipX(Math.cos(this.angle) < 0)
    sprite.setFrame(id === 'swing' ? 6 : 9)
    floatText(this.env.scene, sprite.x, sprite.y - 150, `${spec.label}!`, '#ff7a5c', 18)
  }

  /** True when the point is inside a warning shape and not shielded from it by a solid tile. */
  private isHitBy(px: number, py: number): boolean {
    const { map } = this.env
    return (
      firstHitShape(this.shapes, px, py, (shape) =>
        hasLineOfSight(map.solid, map.width, TILE, shape.x, shape.y - 20, px, py - 20),
      ) >= 0
    )
  }

  private drawTelegraph(time: number) {
    if (!this.attack) return
    const t = Math.min(1, (time - this.telegraphStart) / (this.telegraphEnd - this.telegraphStart))
    this.telegraphProgress = t
    const player = this.env.getPlayer()
    this.inDanger = this.isHitBy(player.x, player.y)
    const edge = this.inDanger ? 0xffffff : 0xff4a3c
    this.gfx.clear()
    this.gfx.lineStyle(this.inDanger ? 5 : 3, edge, 0.95)
    const pulse = (this.inDanger ? 0.18 : 0.1) + 0.3 * t
    for (const shape of this.shapes) {
      this.gfx.fillStyle(0xff4a3c, pulse)
      if (shape.kind === 'cone') {
        const a0 = shape.angle - shape.halfArc
        const a1 = shape.angle + shape.halfArc
        this.gfx.slice(shape.x, shape.y, shape.range, a0, a1, false)
        this.gfx.fillPath()
        this.gfx.slice(shape.x, shape.y, shape.range, a0, a1, false)
        this.gfx.strokePath()
        this.gfx.fillStyle(0xff7a3c, 0.35)
        this.gfx.slice(shape.x, shape.y, shape.range * t, a0, a1, false)
        this.gfx.fillPath()
      } else {
        this.gfx.fillCircle(shape.x, shape.y, shape.r)
        this.gfx.strokeCircle(shape.x, shape.y, shape.r)
        this.gfx.fillStyle(0xff7a3c, 0.35)
        this.gfx.fillCircle(shape.x, shape.y, shape.r * t)
      }
    }
    // A bold marker over the hunter while they are standing in danger.
    this.mark.setVisible(this.inDanger)
    if (this.inDanger) this.mark.setPosition(player.x, player.y - 86 - Math.sin(time / 70) * 3)
  }

  private strike(time: number) {
    const id = this.attack
    if (!id) return
    const { scene, getPlayer, hurtPlayer } = this.env
    const { sprite, def } = this.mob
    const g = BOSS_GEOMETRY
    const player = getPlayer()
    const label = BOSS_ATTACKS[id].label
    const damage = bossDamage(def.attack, id)
    // Damage uses the very same shapes the warning drew, and still respects walls.
    const hit = this.isHitBy(player.x, player.y)
    this.gfx.clear()
    this.mark.setVisible(false)
    this.inDanger = false
    sprite.setFrame(id === 'swing' ? 7 : 10)
    scene.cameras.main.shake(id === 'slam' ? 380 : 200, id === 'slam' ? 0.009 : 0.005)

    if (id === 'swing') {
      hitSpark(scene, sprite.x + Math.cos(this.angle) * 90, sprite.y - 20 + Math.sin(this.angle) * 60, 0xc9a45c)
    } else if (id === 'root-strike') {
      for (const t of this.targets) this.spawnRoot(t.x, t.y)
    } else {
      shockwave(scene, sprite.x, sprite.y, g.slamRadius, 0xff7a3c)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        this.spawnRoot(sprite.x + Math.cos(a) * g.slamRadius * 0.8, sprite.y + Math.sin(a) * g.slamRadius * 0.8)
      }
    }
    if (hit) hurtPlayer(damage, time, label, g.hitGraceMs)

    this.state = 'recover'
    this.until = time + BOSS_ATTACKS[id].recoveryMs[this.phase]
    this.attack = null
    // Settle into the recovery pose halfway through.
    scene.time.delayedCall(Math.min(380, (this.until - time) / 2), () => {
      if (this.state === 'recover' && sprite.active) sprite.setFrame(id === 'swing' ? 8 : 11)
    })
  }

  private spawnRoot(x: number, y: number) {
    const { scene } = this.env
    const root = scene.add.sprite(x, y + 6, 'root-spike').setOrigin(0.5, 37 / 40).setScale(PX).setDepth(y + 5)
    root.play('root-spike-erupt')
    hitSpark(scene, x, y - 4, 0x8a6a3a)
    scene.tweens.add({ targets: root, alpha: 0, delay: 450, duration: 300, onComplete: () => root.destroy() })
  }
}
