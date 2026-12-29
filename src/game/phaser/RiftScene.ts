import * as Phaser from 'phaser'
import { gameBridge } from '../bridge'
import { getItem } from '../data/items'
import { gameActions, getState, selectStats, subscribe } from '../state/store'
import { PLAYER_COMBAT, isInArc, resolveHit } from '../systems/combat'
import {
  EXTRACTION_HOLD_MS,
  EXTRACTION_RADIUS,
  initialExtraction,
  tickExtraction,
  type ExtractionState,
} from '../systems/extraction'
import { hasLineOfSight, inArena, rollBossRewards } from '../systems/boss'
import { StatusTracker, rollStatuses } from '../systems/status'
import { atmosphereFor, type Atmosphere } from './atmosphere'
import { ProjectileSystem } from './projectiles'
import { rollLoot } from '../systems/loot'
import { TILE, pickMonsterId, type RiftMap } from '../systems/map'
import { decideIntent } from '../systems/monsters'
import { createRng, type Rng } from '../systems/rng'
import type { ItemStack, MonsterDef, RiftDef, StatusApply, Stats } from '../types'
import { heroAnimKey, heroTextureKey, type HeroFacing, type HeroState } from './art/heroes/types'
import {
  animateMob,
  createBag,
  createMob,
  destroyBag,
  killMobVisual,
  rarityColor,
  startMobAttack,
  wanderMob,
  type Bag,
  type Mob,
} from './entities'
import { BossController } from './boss'
import { separationVector, type NavGrid } from '../systems/pathfinding'
import { banner, deathBurst, floatText, ghostTrail, hitSpark, shockwave, slashFx } from './fx'
import { HERO_ANCHOR_Y, PX, bakeSeasonTheme, bakeTextures } from './sprites'
import { getHunterClass } from '../data/hunters'
import { leadHero } from '../systems/heroes'
import type { HunterClassId } from '../types'
import { DEPTH, buildWorld, type World } from './world'

export interface RiftSceneData {
  rift: RiftDef
  map: RiftMap
  stats: Stats
  seed: number
}

/** `camp`: scouting the world before an expedition (monsters dormant, no loot or damage). `run`: a live expedition. */
type Mode = 'camp' | 'run'

const MAX_MOBS = 44
/** The portal ring is an ellipse on screen, so the zone test squashes y by this factor. */
const ZONE_SQUASH = 1.55

type KeyMap = Record<string, Phaser.Input.Keyboard.Key>

export class RiftScene extends Phaser.Scene {
  private cfg!: RiftSceneData
  private mode: Mode = 'camp'
  private rng!: Rng
  private world!: World
  private player!: Phaser.Physics.Arcade.Sprite
  private mobGroup!: Phaser.Physics.Arcade.Group
  private keys!: KeyMap
  private shadows!: Phaser.GameObjects.Graphics
  private bars!: Phaser.GameObjects.Graphics
  private portalRing!: Phaser.GameObjects.Graphics
  private portalText!: Phaser.GameObjects.Text
  private lantern!: Phaser.GameObjects.Image
  private atmo!: Atmosphere
  private statuses = new StatusTracker()
  private projectiles!: ProjectileSystem
  private lastStatusKey = ''
  private hurtFlashUntil = 0
  private night!: Phaser.GameObjects.Rectangle
  private vignette!: Phaser.GameObjects.Image
  private hurtOverlay!: Phaser.GameObjects.Rectangle
  private cleanups: (() => void)[] = []
  private boss: BossController | null = null
  private navGrid!: NavGrid
  /** Caps path searches per frame so crowds of monsters never spike the frame time. */
  private readonly pathBudget = { left: 0 }
  private mobSerial = 0
  private currentZone = ''
  private discovered = new Set<string>()

  private mobs: Mob[] = []
  private bags: Bag[] = []

  private hp = 0
  private stamina = 0
  private facing = 0
  private runElapsed = 0
  private instability = 0
  private extraction: ExtractionState = initialExtraction
  private finished = false
  private beginPending = false

  private attackReadyAt = 0
  private attackAnimUntil = 0
  private hitAnimUntil = 0
  /** Only the Warrior is playable in this stage; other classes have art but no gameplay. */
  private heroClass: HunterClassId = 'warrior'
  private heroDead = false
  private dashReadyAt = 0
  private dashUntil = 0
  private nextTrailAt = 0
  private dashDir = new Phaser.Math.Vector2()
  private staminaRegenAt = 0
  private invulnUntil = 0
  private nextSpawnAt = 0
  private nextSyncAt = 0
  private nextCampHintAt = 0
  private pointerActiveUntil = 0
  private warnedHalf = false
  private warnedFull = false

  constructor() {
    super('RiftScene')
  }

  init(data: RiftSceneData) {
    this.cfg = data
    this.rng = createRng(data.seed ^ 0x9e3779b9)
    this.mobs = []
    this.bags = []
    this.cleanups = []
    this.boss = null
    this.currentZone = ''
    this.discovered = new Set()
    this.finished = false
    this.beginPending = false
    this.resetRunState()
  }

  private resetRunState() {
    this.hp = this.cfg.stats.maxHp
    this.stamina = this.cfg.stats.maxStamina
    this.facing = Math.PI / 2
    this.runElapsed = 0
    this.instability = 0
    this.extraction = initialExtraction
    this.attackReadyAt = this.attackAnimUntil = this.hitAnimUntil = this.dashReadyAt = this.dashUntil = 0
    this.heroDead = false
    this.staminaRegenAt = this.invulnUntil = this.nextTrailAt = 0
    this.nextSpawnAt = 18000
    this.nextSyncAt = 0
    this.warnedHalf = this.warnedFull = false
    this.statuses.clear()
    this.lastStatusKey = ''
    this.hurtFlashUntil = 0
  }

  create() {
    bakeTextures(this)
    const { map } = this.cfg
    if (map.biome) bakeSeasonTheme(this, map.biome)
    this.atmo = atmosphereFor(map.biome)
    this.navGrid = { solid: map.solid, width: map.width, height: map.height, tile: TILE }
    const run = getState().run
    this.mode = run.status === 'active' && run.seed === this.cfg.seed ? 'run' : 'camp'

    this.physics.world.setBounds(0, 0, map.pixelWidth, map.pixelHeight)
    this.cameras.main.setBounds(0, 0, map.pixelWidth, map.pixelHeight).setBackgroundColor(this.atmo.background)

    this.world = buildWorld(this, map)
    this.shadows = this.add.graphics().setDepth(3)
    this.bars = this.add.graphics().setDepth(DEPTH.bars)
    this.portalRing = this.add.graphics().setDepth(DEPTH.floor + 1)
    this.portalText = this.add
      .text(map.extraction.x, map.extraction.y - 130, '', {
        fontFamily: '"Pixelify Sans", monospace',
        fontSize: '18px',
        color: '#a8ecf7',
        stroke: '#080b13',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.text)

    const chosen = leadHero(getState().profile).classId
    this.heroClass = getHunterClass(chosen).status === 'playable' ? chosen : 'warrior'
    this.player = this.physics.add.sprite(map.playerStart.x, map.playerStart.y, heroTextureKey(this.heroClass), 0)
    this.player.setOrigin(0.5, HERO_ANCHOR_Y).setScale(PX).setCollideWorldBounds(true)
    ;(this.player.body as Phaser.Physics.Arcade.Body).setSize(8, 5).setOffset(12, 25)
    this.player.play(this.heroAnim('idle', 'down'))

    this.mobGroup = this.physics.add.group()
    this.physics.add.collider(this.player, this.world.blockers)
    this.physics.add.collider(this.mobGroup, this.world.blockers)
    this.physics.add.collider(this.mobGroup, this.mobGroup)
    this.physics.add.collider(this.player, this.mobGroup)
    this.projectiles = new ProjectileSystem(this, this.navGrid, (owner, t) => this.projectileHit(owner, t))

    this.spawnEntities()
    this.cameras.main.startFollow(this.player, true, 0.09, 0.09)
    this.createAtmosphere()
    this.bindInput()

    this.cleanups.push(
      gameBridge.on('use-healing', () => this.useHealing()),
      gameBridge.on('use-stamina', () => this.useStamina()),
      subscribe(() => {
        const s = getState().run
        if (this.mode === 'camp' && !this.beginPending && s.status === 'active' && s.seed === this.cfg.seed) {
          this.beginPending = true
          this.time.delayedCall(0, () => this.beginRun())
        }
      }),
    )
    const cleanup = () => this.cleanups.forEach((fn) => fn())
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup)
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup)

    if (this.mode === 'run') this.syncStore(0, true)
  }

  // ---------------------------------------------------------------- setup helpers

  private spawnEntities() {
    this.cfg.map.monsters.forEach((m) => this.mobs.push(this.spawnMob(m.monsterId, m.x, m.y, 0)))
    this.cfg.map.groundLoot.forEach((l) =>
      this.bags.push(createBag(this, l.x, l.y, [{ itemId: l.itemId, qty: l.qty }], l.chest, false)),
    )
    const bossSpec = this.cfg.map.boss
    if (bossSpec) {
      this.boss = new BossController(
        {
          scene: this,
          map: this.cfg.map,
          arena: bossSpec.arena,
          rng: this.rng,
          getPlayer: () => ({ x: this.player.x, y: this.player.y }),
          hurtPlayer: (attack, time, label, grace) => this.hurtPlayer(attack, time, label, grace),
          grid: this.navGrid,
          budget: this.pathBudget,
          isLive: () => this.mode === 'run' && !this.finished,
          depth: { telegraph: DEPTH.floor + 2 },
        },
        this.mobGroup,
        bossSpec.x,
        bossSpec.y,
      )
      this.mobs.push(this.boss.mob)
    }
  }

  private spawnMob(monsterId: string, x: number, y: number, instability: number): Mob {
    return createMob(this, this.mobGroup, monsterId, x, y, instability, this.navGrid, ++this.mobSerial)
  }

  private clearEntities() {
    this.projectiles?.clear()
    this.boss?.destroy()
    this.boss = null
    this.mobs.forEach((m) => m.sprite.destroy())
    this.mobs = []
    this.bags.forEach((b) => destroyBag(this, b))
    this.bags = []
  }

  /** Called when Start Expedition is pressed while scouting: same world, fresh monsters and loot, live rules. */
  private beginRun() {
    this.mode = 'run'
    this.cfg = { ...this.cfg, stats: selectStats(getState()) }
    this.resetRunState()
    this.clearEntities()
    this.player.setPosition(this.cfg.map.playerStart.x, this.cfg.map.playerStart.y).setVelocity(0, 0).clearTint().setAlpha(1)
    this.spawnEntities()
    this.cameras.main.flash(350, 160, 220, 255)
    this.syncStore(0, true)
  }

  private createAtmosphere() {
    const { map } = this.cfg
    this.night = this.add.rectangle(0, 0, 10, 10, this.atmo.nightColor, this.atmo.nightAlpha).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.night)
    this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0).setScrollFactor(0).setDepth(DEPTH.vignette)
    this.hurtOverlay = this.add.rectangle(0, 0, 10, 10, 0xb4231f, 0).setOrigin(0).setScrollFactor(0).setDepth(DEPTH.vignette + 1)
    this.lantern = this.add
      .image(0, 0, 'glow')
      .setTint(this.atmo.lanternTint)
      .setScale(6)
      .setAlpha(this.atmo.lanternAlpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.lights)
    const fit = () => {
      const { width, height } = this.scale
      this.night.setSize(width, height)
      this.vignette.setDisplaySize(width, height)
      this.hurtOverlay.setSize(width, height)
    }
    fit()
    this.scale.on(Phaser.Scale.Events.RESIZE, fit)
    this.cleanups.push(() => this.scale.off(Phaser.Scale.Events.RESIZE, fit))

    if (this.atmo.ambient) this.createAmbient(this.atmo.ambient)
    for (let i = 0; i < (this.atmo.ambient ? 0 : 46); i++) {
      const spark = this.add
        .image(this.rng() * map.pixelWidth, this.rng() * map.pixelHeight, 'spark')
        .setDepth(DEPTH.lights)
        .setTint(i % 3 === 0 ? 0x7fd7e8 : 0xe0c488)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.1)
      this.tweens.add({
        targets: spark,
        x: spark.x + (this.rng() - 0.5) * 140,
        y: spark.y - 40 - this.rng() * 60,
        alpha: { from: 0.1, to: 0.85 },
        duration: 2400 + this.rng() * 2600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        delay: this.rng() * 2000,
      })
    }
  }

  /** Screen-space weather: pollen, embers, leaves or snow. Cheap, and never touches gameplay. */
  private createAmbient(a: NonNullable<Atmosphere['ambient']>) {
    const width = Math.max(1400, this.scale.width + 200)
    const height = Math.max(900, this.scale.height + 200)
    const base = { blendMode: a.kind === 'snow' || a.kind === 'leaves' ? 'NORMAL' : 'ADD', tint: a.tints, frequency: 1000 / a.rate } as const
    const config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig =
      a.kind === 'snow'
        ? { ...base, x: { min: -100, max: width }, y: -10, lifespan: 7000, speedY: { min: 45, max: 95 }, speedX: { min: -25, max: 10 }, scale: { min: 0.5, max: 1.1 }, alpha: { start: 0.9, end: 0.2 } }
        : a.kind === 'leaves'
          ? { ...base, x: { min: 0, max: width + 200 }, y: -10, lifespan: 7500, speedY: { min: 30, max: 60 }, speedX: { min: -45, max: -10 }, scale: { min: 1.1, max: 1.8 }, alpha: { start: 0.95, end: 0.3 } }
          : a.kind === 'embers'
            ? { ...base, x: { min: 0, max: width }, y: { min: height * 0.5, max: height }, lifespan: 3800, speedY: { min: -70, max: -25 }, speedX: { min: -20, max: 20 }, scale: { start: 1.1, end: 0 }, alpha: { start: 0.9, end: 0 } }
            : { ...base, x: { min: 0, max: width }, y: { min: 0, max: height }, lifespan: 6000, speedY: { min: -18, max: 4 }, speedX: { min: 8, max: 28 }, scale: { start: 0, end: 1.2 }, alpha: { start: 0, end: 0.8 } }
    const emitter = this.add.particles(0, 0, 'spark', config)
    emitter.setScrollFactor(0).setDepth(DEPTH.lights + 1)
    // Fill the screen straight away so weather is already falling on the first frame.
    emitter.fastForward(4000, 60)
  }

  private bindInput() {
    const kb = this.input.keyboard
    if (!kb) return
    this.keys = kb.addKeys({
      up: 'W',
      left: 'A',
      down: 'S',
      right: 'D',
      up2: 'UP',
      left2: 'LEFT',
      down2: 'DOWN',
      right2: 'RIGHT',
      attack: 'SPACE',
      dash: 'SHIFT',
      heal: 'Q',
      heal2: 'H',
      extract: 'E',
      stamina: 'R',
    }) as KeyMap

    this.input.on('pointermove', () => (this.pointerActiveUntil = this.time.now + 2500))
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (!p.leftButtonDown()) return
      this.pointerActiveUntil = this.time.now + 2500
      p.updateWorldPoint(this.cameras.main)
      this.tryAttack(this.time.now, Phaser.Math.Angle.Between(this.player.x, this.player.y, p.worldX, p.worldY))
    })
  }

  // ---------------------------------------------------------------- frame loop

  update(time: number, delta: number) {
    const live = this.mode === 'run'
    if (this.finished) return
    if (live && getState().run.status !== 'active') {
      // The run ended from the UI (abandon). Freeze the world.
      this.finished = true
      this.physics.pause()
      return
    }
    const dt = delta / 1000
    if (live) {
      this.runElapsed += delta
      this.instability = Math.min(1, this.runElapsed / (this.cfg.rift.instabilitySeconds * 1000))
    }

    this.handleMovement(time, dt)
    if (live) this.updateStatuses(time)
    if (Phaser.Input.Keyboard.JustDown(this.keys.attack)) this.tryAttack(time, this.facing)
    if (live && (Phaser.Input.Keyboard.JustDown(this.keys.heal) || Phaser.Input.Keyboard.JustDown(this.keys.heal2))) this.useHealing()
    if (live && Phaser.Input.Keyboard.JustDown(this.keys.stamina)) this.useStamina()

    this.updateMobs(time, delta)
    if (live) this.projectiles.update(time, dt, { x: this.player.x, y: this.player.y })
    this.updateAreas()
    if (live) this.updateBags(time)
    this.updateExtraction(delta, time)
    if (live) this.updateSpawns()
    this.drawFrame()
    this.lantern.setPosition(this.player.x, this.player.y - 14)
    if (live) this.syncStore(time)
  }

  private heroAnim(state: HeroState, facing: HeroFacing) {
    return heroAnimKey(this.heroClass, state, facing)
  }

  /** Four-way facing from an angle. Left and right are separate drawn sprites, not a flipped copy. */
  private facingInfo(angle: number): HeroFacing {
    const c = Math.cos(angle)
    const s = Math.sin(angle)
    if (Math.abs(c) >= Math.abs(s)) return c < 0 ? 'left' : 'right'
    return s > 0 ? 'down' : 'up'
  }

  private handleMovement(time: number, dt: number) {
    const k = this.keys
    let vx = (k.right.isDown || k.right2.isDown ? 1 : 0) - (k.left.isDown || k.left2.isDown ? 1 : 0)
    let vy = (k.down.isDown || k.down2.isDown ? 1 : 0) - (k.up.isDown || k.up2.isDown ? 1 : 0)
    const moving = vx !== 0 || vy !== 0
    const attacking = time < this.attackAnimUntil
    if (moving) {
      const len = Math.hypot(vx, vy)
      vx /= len
      vy /= len
      if (!attacking) this.facing = Math.atan2(vy, vx)
    } else if (!attacking && time < this.pointerActiveUntil) {
      // Standing still: face the mouse.
      const p = this.input.activePointer
      p.updateWorldPoint(this.cameras.main)
      this.facing = Phaser.Math.Angle.Between(this.player.x, this.player.y - 14, p.worldX, p.worldY)
    }

    const c = PLAYER_COMBAT
    const live = this.mode === 'run'
    const mods = live ? this.statuses.modifiers(time) : { speedMult: 1, defenseMult: 1, damageTakenMult: 1, rooted: false }
    if (Phaser.Input.Keyboard.JustDown(k.dash) && moving && !mods.rooted && time >= this.dashReadyAt && (!live || this.stamina >= c.dashStaminaCost)) {
      this.statuses.extinguish()
      this.dashUntil = time + c.dashDurationMs
      this.dashReadyAt = time + c.dashCooldownMs
      this.dashDir.set(vx, vy)
      if (live) this.spendStamina(c.dashStaminaCost, time)
    }
    const dashing = time < this.dashUntil
    if (dashing) {
      vx = this.dashDir.x
      vy = this.dashDir.y
      if (time >= this.nextTrailAt) {
        this.nextTrailAt = time + 45
        ghostTrail(this, this.player.x, this.player.y, heroTextureKey(this.heroClass), this.player.frame.name, HERO_ANCHOR_Y, PX)
      }
    }
    const speed = this.cfg.stats.speed * (dashing ? c.dashSpeedMultiplier : mods.speedMult)
    if (mods.rooted && !dashing) this.player.setVelocity(0, 0)
    else this.player.setVelocity(vx * speed, vy * speed)
    this.player.setAlpha(dashing ? 0.7 : 1)

    // Priority: death, attack, hit reaction, then walking or standing.
    const facing = this.facingInfo(this.facing)
    if (!attacking && time >= this.hitAnimUntil && !this.heroDead) {
      this.player.anims.play(this.heroAnim(moving ? 'walk' : 'idle', facing), true)
    }

    if (live && time >= this.staminaRegenAt) {
      this.stamina = Math.min(this.cfg.stats.maxStamina, this.stamina + c.staminaRegenPerSec * dt)
    }
  }

  private spendStamina(amount: number, time: number) {
    this.stamina = Math.max(0, this.stamina - amount)
    this.staminaRegenAt = time + PLAYER_COMBAT.staminaRegenDelayMs
  }

  // ---------------------------------------------------------------- combat

  private tryAttack(time: number, angle: number) {
    if (this.finished || time < this.attackReadyAt) return
    const c = PLAYER_COMBAT
    const live = this.mode === 'run'
    if (live && this.stamina < c.attackStaminaCost) {
      this.attackReadyAt = time + 250
      floatText(this, this.player.x, this.player.y - 60, 'No stamina', '#8c97b0', 14)
      return
    }
    if (live) this.spendStamina(c.attackStaminaCost, time)
    this.attackReadyAt = time + c.attackCooldownMs
    this.attackAnimUntil = time + 270
    this.facing = angle
    this.player.anims.play(this.heroAnim('attack', this.facingInfo(angle)), false)
    slashFx(this, this.player.x + Math.cos(angle) * 8, this.player.y, angle)
    if (!live) return

    for (const mob of [...this.mobs]) {
      if (isInArc(this.player.x, this.player.y, angle, mob.sprite.x, mob.sprite.y, c.attackRange + mob.def.size, c.attackArc)) {
        this.hitMob(mob, time)
      }
    }
  }

  private hitMob(mob: Mob, time: number) {
    if (mob.dead) return
    if (mob.boss?.invulnerable) {
      floatText(this, mob.sprite.x, mob.sprite.y - 140, 'Immune', '#8c97b0', 14)
      return
    }
    const { stats } = this.cfg
    const { damage, crit } = resolveHit(stats.attack, mob.def.defense, stats.critChance, this.rng)
    mob.hp -= damage
    mob.alerted = true
    const { x, y } = mob.sprite
    const lift = mob.boss ? 100 : 56
    floatText(this, x, y - lift, crit ? `${damage}!` : `${damage}`, crit ? '#ffd27a' : '#e6e1d3', crit ? 22 : 17)
    hitSpark(this, x, y - (mob.boss ? 50 : 16), crit ? 0xffd27a : 0xffffff)

    mob.sprite.setTintFill(0xffffff)
    this.time.delayedCall(70, () => mob.sprite.active && mob.sprite.clearTint())
    if (mob.boss) {
      // Bosses are never knocked back or interrupted by hits.
      mob.boss.onDamaged(time)
    } else {
      const away = Phaser.Math.Angle.Between(this.player.x, this.player.y, x, y)
      mob.sprite.setVelocity(Math.cos(away) * 260, Math.sin(away) * 260)
      mob.knockUntil = time + 140
      mob.windupAt = 0
    }

    if (mob.hp <= 0) this.killMob(mob)
  }

  private killMob(mob: Mob) {
    if (mob.dead) return
    this.mobs = this.mobs.filter((m) => m !== mob)
    const { x, y } = mob.sprite
    if (mob.boss) {
      mob.boss.onDefeated()
      this.onBossDefeated(mob, x, y)
      return
    }
    killMobVisual(this, mob)
    gameActions.recordKill(mob.def.name, mob.def.xp)
    const drops = rollLoot(mob.def, this.rng)
    if (drops.length > 0) this.bags.push(createBag(this, x, y, drops, false, true))
  }

  /** Boss death: XP and the reward container are granted once, guarded by the store flag. */
  private onBossDefeated(mob: Mob, x: number, y: number) {
    killMobVisual(this, mob)
    shockwave(this, x, y, 260, 0x9ccf6a)
    this.cameras.main.shake(600, 0.01)
    this.cameras.main.flash(500, 220, 255, 190)
    if (!gameActions.recordBossDefeat(mob.def.name)) return
    gameActions.recordKill(mob.def.name, mob.def.xp)
    banner(this, 'ANCIENT TREANT DEFEATED', 'The Hollow Heart falls silent. Claim the Heartwood Hoard.', '#a8e07a', true)
    this.bags.push(createBag(this, x, y + 70, rollBossRewards(this.rng), true, true))
  }

  private damagePlayer(mob: Mob, time: number) {
    this.hurtPlayer(mob.def.attack, time, mob.def.name, PLAYER_COMBAT.invulnerableAfterHitMs, mob.def.onHit)
  }

  /** An enemy projectile reached the hunter. False means the hunter could not be hit (dashing or recovering). */
  private projectileHit(owner: MonsterDef, time: number): boolean {
    if (this.finished || time < this.invulnUntil || time < this.dashUntil) return false
    this.hurtPlayer(owner.attack, time, owner.name, PLAYER_COMBAT.invulnerableAfterHitMs, owner.onHit)
    return true
  }

  /** Single damage path for monsters and the boss. Dash and post-hit invulnerability apply to everything. */
  private hurtPlayer(rawAttack: number, time: number, source: string, graceMs: number = PLAYER_COMBAT.invulnerableAfterHitMs, onHit?: StatusApply[]) {
    if (this.finished || time < this.invulnUntil || time < this.dashUntil) return
    const mods = this.statuses.modifiers(time)
    const hit = resolveHit(rawAttack, this.cfg.stats.defense * mods.defenseMult, 0.05, this.rng)
    const damage = Math.max(1, Math.round(hit.damage * mods.damageTakenMult))
    this.hp = Math.max(0, this.hp - damage)
    this.invulnUntil = time + graceMs
    if (this.hp > 0) {
      // Hit reaction replaces walking and idling, but never interrupts a swing in progress.
      this.hitAnimUntil = time + 170
      if (time >= this.attackAnimUntil) this.player.anims.play(this.heroAnim('hit', this.facingInfo(this.facing)), false)
    }
    this.cameras.main.shake(100, 0.005)
    this.hurtFlashUntil = time + 220
    this.player.setTintFill(0xffffff)
    this.time.delayedCall(70, () => this.player.active && this.player.setTint(0xff6b6b))
    this.time.delayedCall(200, () => this.player.active && this.player.clearTint())
    this.hurtOverlay.setAlpha(0.32)
    this.tweens.add({ targets: this.hurtOverlay, alpha: 0, duration: 380 })
    floatText(this, this.player.x, this.player.y - 62, `-${damage}`, '#ff6b5e', 20)
    hitSpark(this, this.player.x, this.player.y - 16, 0xff6b5e)
    gameActions.log(`${source} hits you for ${damage}.`, 'combat')
    if (this.hp <= 0) {
      this.die()
      return
    }
    for (const effect of rollStatuses(onHit, this.rng)) this.applyStatus(effect, time, source)
  }

  private applyStatus(effect: StatusApply['effect'], time: number, source: string) {
    const took = this.statuses.apply(effect, time)
    if (!took) return
    const label = { poison: 'Poisoned', burn: 'Burning', slow: 'Slowed', chill: 'Chilled', freeze: 'FROZEN', curse: 'Cursed', 'armor-break': 'Armor broken' }[took]
    floatText(this, this.player.x, this.player.y - 86, label, '#e0e8ff', 16)
    gameActions.log(`${source} inflicts ${label.toLowerCase()}.`, 'warn')
  }

  /** Damage over time and the HUD list of active effects. Poison never kills; burning can. */
  private updateStatuses(time: number) {
    const dot = this.statuses.tick(time)
    if (!this.finished && dot.lethal > 0) this.dotDamage(dot.lethal, true)
    if (!this.finished && dot.soft > 0) this.dotDamage(dot.soft, false)
    if (!this.heroDead && time >= this.hurtFlashUntil) {
      const tint = this.statuses.tint(time)
      if (tint === null) this.player.clearTint()
      else this.player.setTint(tint)
    }
    const view = this.statuses.view(time)
    const key = view.map((v) => `${v.id}${v.stacks}`).join(',')
    if (key !== this.lastStatusKey) {
      this.lastStatusKey = key
      gameActions.setStatuses(view)
    }
  }

  private dotDamage(amount: number, lethal: boolean) {
    this.hp = lethal ? this.hp - amount : Math.max(1, this.hp - amount)
    floatText(this, this.player.x + 14, this.player.y - 56, `-${amount}`, lethal ? '#ff9a4a' : '#9fe08a', 14)
    if (this.hp <= 0) {
      this.hp = 0
      this.die()
    }
  }

  private die() {
    this.finished = true
    this.heroDead = true
    this.projectiles.clear()
    this.physics.pause()
    this.player.clearTint()
    this.player.anims.play(this.heroAnim('death', this.facingInfo(this.facing)), false)
    this.tweens.add({ targets: this.player, alpha: 0.55, delay: 650, duration: 250 })
    floatText(this, this.player.x, this.player.y - 70, 'YOU FELL', '#ff6b5e', 26)
    deathBurst(this, this.player.x, this.player.y, 0xb4483f)
    gameActions.syncVitals(0, Math.round(this.stamina), this.instability, this.extraction, { x: this.player.x, y: this.player.y }, this.boss?.hud() ?? null)
    this.time.delayedCall(950, () => gameActions.endRun('dead'))
  }

  private useHealing() {
    if (this.finished || this.mode !== 'run') return
    if (this.hp >= this.cfg.stats.maxHp) {
      gameActions.log('Already at full health.', 'info')
      return
    }
    const heal = gameActions.consumeHealing()
    if (heal <= 0) return
    this.hp = Math.min(this.cfg.stats.maxHp, this.hp + heal)
    floatText(this, this.player.x, this.player.y - 62, `+${heal}`, '#8fd47f', 20)
    const burst = this.add.particles(this.player.x, this.player.y - 10, 'spark', {
      speedY: { min: -70, max: -30 },
      speedX: { min: -25, max: 25 },
      lifespan: 700,
      scale: { start: 1.4, end: 0 },
      tint: 0x8fd47f,
      blendMode: 'ADD',
      emitting: false,
    })
    burst.setDepth(DEPTH.lights)
    burst.explode(14)
    this.time.delayedCall(900, () => burst.destroy())
  }

  private useStamina() {
    if (this.finished || this.mode !== 'run') return
    if (this.stamina >= this.cfg.stats.maxStamina) {
      gameActions.log('Stamina is already full.', 'info')
      return
    }
    const gain = gameActions.consumeStamina()
    if (gain <= 0) return
    this.stamina = Math.min(this.cfg.stats.maxStamina, this.stamina + gain)
    floatText(this, this.player.x, this.player.y - 62, `+${gain}`, '#8fc4e8', 20)
  }

  // ---------------------------------------------------------------- monsters

  private updateMobs(time: number, delta: number) {
    const live = this.mode === 'run'
    this.pathBudget.left = 3
    const bodies = this.mobs.filter((m) => !m.dead).map((m) => ({ mob: m, x: m.sprite.x, y: m.sprite.y }))
    for (const mob of [...this.mobs]) {
      if (mob.boss) {
        mob.boss.update(time, delta)
        continue
      }
      const s = mob.sprite
      if (time < mob.knockUntil) continue
      const dx = this.player.x - s.x
      const dy = this.player.y - s.y
      const dist = Math.hypot(dx, dy) || 1
      let moving = true
      const beh = mob.def.behavior
      const ranged = beh?.ranged
      const reach = mob.def.size + (beh?.reach ?? 36)
      if (live && beh?.healAura) this.healAllies(mob, time)

      if (mob.secondHitAt > 0) {
        moving = false
        s.setVelocity(0, 0)
        if (time >= mob.secondHitAt) {
          mob.secondHitAt = 0
          if (dist <= reach) this.damagePlayer(mob, time)
        }
      } else if (mob.windupAt > 0) {
        moving = false
        s.setVelocity(0, 0)
        if (time >= mob.windupAt) {
          mob.windupAt = 0
          if (ranged) this.fireRanged(mob, time)
          else {
            if (dist <= reach) this.damagePlayer(mob, time)
            // Fast attackers strike a second time. The hunter's short post-hit protection still applies.
            if (beh?.doubleStrike) {
              mob.secondHitAt = time + 420
              mob.attackAnimUntil = time + 560
              s.anims.play(`${mob.art.key}-attack`, false)
            }
          }
        }
      } else if (live && ranged && (mob.alerted || this.instability >= 1 || dist <= mob.def.aggroRange)) {
        const los = hasLineOfSight(this.cfg.map.solid, this.cfg.map.width, TILE, s.x, s.y - 8, this.player.x, this.player.y - 16)
        s.setFlipX(dx < 0)
        if (dist < ranged.preferred * 0.7) {
          // Too close: back away from the hunter along the best open direction.
          const away = { x: s.x - (dx / dist) * 150, y: s.y - (dy / dist) * 150 }
          const steer = mob.nav.steer(time, { x: s.x, y: s.y }, away, mob.def.speed, this.pathBudget)
          s.setVelocity(steer.vx, steer.vy)
        } else if (dist > ranged.preferred * 1.15 || !los) {
          const steer = mob.nav.steer(time, { x: s.x, y: s.y }, { x: this.player.x, y: this.player.y }, mob.def.speed, this.pathBudget)
          s.setVelocity(steer.vx, steer.vy)
        } else {
          moving = false
          s.setVelocity(0, 0)
        }
        if (los && dist <= ranged.range && time >= mob.nextAttackAt) startMobAttack(mob, time)
      } else if (!live) {
        wanderMob(mob, time, this.rng, this.pathBudget)
      } else {
        const intent = decideIntent(dist, mob.def, mob.alerted || this.instability >= 1)
        if (intent === 'attack') {
          moving = false
          s.setVelocity(0, 0)
          s.setFlipX(dx < 0)
          if (time >= mob.nextAttackAt) startMobAttack(mob, time)
        } else if (intent === 'chase') {
          // Walk straight when the way is clear, otherwise follow a path around obstacles.
          const steer = mob.nav.steer(time, { x: s.x, y: s.y }, { x: this.player.x, y: this.player.y }, mob.def.speed, this.pathBudget)
          s.setVelocity(steer.vx, steer.vy)
          s.setFlipX(dx < 0)
        } else {
          wanderMob(mob, time, this.rng, this.pathBudget)
        }
      }

      // Keep monsters from piling onto the same spot.
      if (moving) {
        const sep = separationVector(
          { x: s.x, y: s.y },
          bodies.filter((b) => b.mob !== mob).map((b) => ({ x: b.x, y: b.y })),
          Math.max(30, mob.def.size * 1.7),
        )
        if (sep.x !== 0 || sep.y !== 0) {
          const push = mob.def.speed * 0.7
          const v = (s.body as Phaser.Physics.Arcade.Body).velocity
          s.setVelocity(v.x + sep.x * push, v.y + sep.y * push)
        }
      }
      animateMob(mob, time)
    }
  }

  /** Bloom Sprites mend nearby monsters. Visible pulse, floating numbers, and never heals the healer itself. */
  private healAllies(healer: Mob, time: number) {
    const aura = healer.def.behavior?.healAura
    if (!aura || time < healer.nextHealAt || healer.dead) return
    healer.nextHealAt = time + aura.intervalMs
    let healed = false
    for (const m of this.mobs) {
      if (m === healer || m.dead || m.boss || m.hp >= m.def.maxHp) continue
      if (Math.hypot(m.sprite.x - healer.sprite.x, m.sprite.y - healer.sprite.y) > aura.radius) continue
      const amount = Math.max(1, Math.round(m.def.maxHp * aura.pct))
      m.hp = Math.min(m.def.maxHp, m.hp + amount)
      floatText(this, m.sprite.x, m.sprite.y - 30, `+${amount}`, '#8fd47f', 14)
      healed = true
    }
    if (!healed) return
    const ring = this.add.circle(healer.sprite.x, healer.sprite.y - 10, 8).setStrokeStyle(2, 0x8fd47f, 0.8).setDepth(DEPTH.lights)
    this.tweens.add({ targets: ring, scale: aura.radius / 8, alpha: 0, duration: 600, onComplete: () => ring.destroy() })
  }

  /** The windup is over: send a projectile at where the hunter stands right now. It does not home. */
  private fireRanged(mob: Mob, time: number) {
    const ranged = mob.def.behavior?.ranged
    if (!ranged || mob.dead) return
    const from = { x: mob.sprite.x, y: mob.sprite.y - mob.sprite.displayHeight * 0.45 }
    const to = { x: this.player.x, y: this.player.y - 16 }
    this.projectiles.fire(from, to, ranged.kind, ranged.speed, ranged.radius, mob.def, time)
  }

  private updateSpawns() {
    if (this.instability >= 0.5 && !this.warnedHalf) {
      this.warnedHalf = true
      gameActions.log('The Rift trembles. More creatures are stirring.', 'warn')
    }
    if (this.instability >= 1 && !this.warnedFull) {
      this.warnedFull = true
      gameActions.log('The Rift is unstable. Every monster hunts you. Extract now.', 'warn')
      this.mobs.forEach((m) => (m.alerted = true))
    }
    if (this.runElapsed < this.nextSpawnAt || this.mobs.length >= MAX_MOBS) return
    this.nextSpawnAt = this.runElapsed + Phaser.Math.Linear(26000, 9000, this.instability)

    const { map, rift } = this.cfg
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = this.rng() * Math.PI * 2
      const radius = 480 + this.rng() * 200
      const x = Phaser.Math.Clamp(this.player.x + Math.cos(angle) * radius, TILE * 5, map.pixelWidth - TILE * 5)
      const y = Phaser.Math.Clamp(this.player.y + Math.sin(angle) * radius, TILE * 5, map.pixelHeight - TILE * 5)
      if (map.trees.some((t) => Math.hypot(t.x - x, t.y - y) < 36)) continue
      if (Math.hypot(map.extraction.x - x, map.extraction.y - y) < EXTRACTION_RADIUS * 2.5) continue
      if (map.boss && inArena(x, y, map.boss.arena, 120)) continue
      this.mobs.push(this.spawnMob(pickMonsterId(rift, this.rng), x, y, this.instability))
      return
    }
  }

  // ---------------------------------------------------------------- loot

  private updateBags(time: number) {
    for (const bag of [...this.bags]) {
      if (time < bag.nextTryAt) continue
      if (Math.hypot(bag.image.x - this.player.x, bag.image.y - this.player.y) > 44) continue
      const left: ItemStack[] = []
      for (const stack of bag.items) {
        const overflow = gameActions.pickUp(stack.itemId, stack.qty)
        const taken = stack.qty - overflow
        if (taken > 0) {
          const def = getItem(stack.itemId)
          floatText(this, bag.image.x, bag.image.y - 40, `+${taken} ${def.name}`, rarityColor(def.rarity), 14)
        }
        if (overflow > 0) left.push({ itemId: stack.itemId, qty: overflow })
      }
      bag.items = left
      if (left.length === 0) {
        this.bags = this.bags.filter((b) => b !== bag)
        destroyBag(this, bag)
      } else {
        bag.nextTryAt = time + 4000
      }
    }
  }

  // ---------------------------------------------------------------- extraction

  private updateExtraction(delta: number, time: number) {
    const { extraction } = this.cfg.map
    const live = this.mode === 'run'
    const dx = this.player.x - extraction.x
    const dy = (this.player.y - extraction.y) * ZONE_SQUASH
    const inZone = Math.hypot(dx, dy) <= EXTRACTION_RADIUS

    this.portalRing.clear()
    this.portalRing.lineStyle(2, 0x7fd7e8, 0.3)
    this.portalRing.strokeEllipse(extraction.x, extraction.y, EXTRACTION_RADIUS * 2, (EXTRACTION_RADIUS * 2) / ZONE_SQUASH)

    if (!live) {
      this.portalText.setText('')
      if (inZone && time >= this.nextCampHintAt) {
        this.nextCampHintAt = time + 3500
        floatText(this, extraction.x, extraction.y - 110, 'Start an expedition to extract', '#a8ecf7', 15)
      }
      return
    }

    const prev = this.extraction
    // Extraction only charges while the hunter stands in the portal AND holds E.
    const holding = this.keys.extract.isDown
    this.extraction = tickExtraction(prev, inZone && holding, delta)
    if (prev.phase === 'idle' && this.extraction.phase === 'channeling') {
      gameActions.log('Extraction channeling. Keep holding E inside the portal.', 'info')
    } else if (prev.phase === 'channeling' && this.extraction.phase === 'idle') {
      gameActions.log('Extraction interrupted. Hold E inside the portal for 3 seconds.', 'warn')
      floatText(this, extraction.x, extraction.y - 110, 'Extraction interrupted', '#ff6b5e', 16)
    }

    const { progress } = this.extraction
    if (progress > 0) {
      this.portalRing.lineStyle(4, 0xa8ecf7, 0.95)
      this.portalRing.beginPath()
      const steps = Math.max(2, Math.round(progress * 48))
      for (let i = 0; i <= steps; i++) {
        const a = -Math.PI / 2 + (Math.PI * 2 * progress * i) / steps
        const px = extraction.x + Math.cos(a) * EXTRACTION_RADIUS
        const py = extraction.y + (Math.sin(a) * EXTRACTION_RADIUS) / ZONE_SQUASH
        if (i === 0) this.portalRing.moveTo(px, py)
        else this.portalRing.lineTo(px, py)
      }
      this.portalRing.strokePath()
      this.portalText.setText(`EXTRACTING ${((1 - progress) * (EXTRACTION_HOLD_MS / 1000)).toFixed(1)}s`)
      this.world.portalGlow.setScale(7 + progress * 4)
    } else {
      this.portalText.setText(inZone ? 'HOLD [E] TO EXTRACT' : '')
    }

    if (this.extraction.phase === 'complete') this.completeExtraction()
  }

  /** Announces named areas and landmarks the first time the hunter reaches them. */
  private updateAreas() {
    const { zones, landmarks } = this.cfg.map
    const px = this.player.x
    const py = this.player.y
    const inside = zones.filter((z) => Math.hypot(z.x - px, z.y - py) <= z.r).sort((a, b) => a.r - b.r)[0]
    const id = inside?.id ?? ''
    if (id !== this.currentZone) {
      this.currentZone = id
      if (inside) {
        const first = !this.discovered.has(inside.id)
        this.discovered.add(inside.id)
        banner(this, inside.name, first ? 'New area' : '', inside.kind === 'arena' ? '#ff8a5c' : '#e0c488')
        if (this.mode === 'run') gameActions.log(`Entered ${inside.name}.`, 'info')
      }
    }
    for (const l of landmarks) {
      if (this.discovered.has(`lm:${l.id}`) || l.kind === 'arena' || l.kind === 'ruins') continue
      if (Math.hypot(l.x - px, l.y - py) > 170) continue
      this.discovered.add(`lm:${l.id}`)
      floatText(this, l.x, l.y - 90, `Landmark: ${l.name}`, '#a8ecf7', 15)
      if (this.mode === 'run') gameActions.log(`Landmark found: ${l.name}.`, 'good')
    }
  }

  private completeExtraction() {
    this.finished = true
    this.physics.pause()
    this.portalText.setText('')
    this.cameras.main.flash(500, 190, 245, 255)
    floatText(this, this.player.x, this.player.y - 70, 'EXTRACTED', '#a8ecf7', 28)
    this.tweens.add({
      targets: this.player,
      y: this.player.y - 70,
      alpha: 0,
      scale: PX * 0.6,
      duration: 650,
      ease: 'Cubic.easeIn',
    })
    gameActions.syncVitals(
      Math.round(this.hp),
      Math.round(this.stamina),
      this.instability,
      this.extraction,
      { x: this.player.x, y: this.player.y },
      this.boss?.hud() ?? null,
    )
    this.time.delayedCall(800, () => gameActions.endRun('extracted'))
  }

  // ---------------------------------------------------------------- render + sync

  private drawFrame() {
    this.shadows.clear()
    this.shadows.fillStyle(0x000000, 0.4)
    this.shadows.fillEllipse(this.player.x, this.player.y - 1, 30, 11)
    this.player.setDepth(this.player.y)

    this.bars.clear()
    for (const mob of this.mobs) {
      const { x, y } = mob.sprite
      this.shadows.fillEllipse(x, y - 1, mob.def.size * 2.6, 10)
      mob.sprite.setDepth(y)
      if (this.mode === 'run' && !mob.boss && mob.hp < mob.def.maxHp) {
        const w = 36
        const top = y - mob.sprite.displayHeight * mob.sprite.originY - 4
        this.bars.fillStyle(0x080b13, 0.9)
        this.bars.fillRect(x - w / 2 - 1, top - 1, w + 2, 7)
        this.bars.fillStyle(0x4a1815, 1)
        this.bars.fillRect(x - w / 2, top, w, 5)
        this.bars.fillStyle(0xd0483f, 1)
        this.bars.fillRect(x - w / 2, top, w * Math.max(0, mob.hp / mob.def.maxHp), 5)
      }
    }
  }

  private syncStore(time: number, force = false) {
    if (!force && time < this.nextSyncAt) return
    this.nextSyncAt = time + 100
    gameActions.syncVitals(
      Math.round(this.hp),
      Math.round(this.stamina),
      this.instability,
      this.extraction,
      { x: this.player.x, y: this.player.y },
      this.boss?.hud() ?? null,
    )
  }
}
