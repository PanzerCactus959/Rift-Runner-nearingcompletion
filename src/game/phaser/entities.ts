import * as Phaser from 'phaser'
import { getItem } from '../data/items'
import { getMonster } from '../data/monsters'
import { scaleMonster } from '../systems/monsters'
import type { ItemStack, MonsterDef, Rarity } from '../types'
import type { MobArt } from './art/monsters'
import type { BossController } from './boss'
import { NavAgent, type NavGrid } from '../systems/pathfinding'
import type { Vec2 } from '../types'
import { deathBurst } from './fx'
import { ALL_MOB_ART, ART_BY_KEY, PX, itemTextureKey } from './sprites'
import { DEPTH } from './world'

const RARITY_TINT: Record<Rarity, number> = {
  common: 0xe0c488,
  uncommon: 0x8fc47f,
  rare: 0x7fb4e8,
  epic: 0xb89af0,
  legendary: 0xffb347,
}
const RARITY_RANK: Record<Rarity, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 }

export const rarityColor = (r: Rarity) => `#${RARITY_TINT[r].toString(16).padStart(6, '0')}`

const DEATH_TINT: Record<string, number> = {
  'dire-wolf': 0xaab4d0,
  'rift-goblin': 0x8fc47f,
  'hollow-revenant': 0x7ff0de,
  'forest-slime': 0x6ad27a,
  'thorn-wolf': 0x8fc47f,
  'bloom-sprite': 0xff9ad0,
  'flame-beetle': 0xff8a2a,
  'sand-raider': 0xe8c070,
  'fire-wisp': 0xffa040,
  'cursed-stag': 0xb09ae0,
  'hollow-knight': 0xff8a2a,
  'rot-witch': 0xb06aff,
  'ice-golem': 0x9ad4f0,
  'frost-wraith': 0x8fe8ff,
  'snow-reaper': 0xdce8fa,
}

// ---------------------------------------------------------------- Monsters

export interface Mob {
  sprite: Phaser.Physics.Arcade.Sprite
  def: MonsterDef
  art: MobArt
  hp: number
  nextAttackAt: number
  /** Next time this monster's heal aura pulses. */
  nextHealAt: number
  /** When a double-strike's second hit lands. 0 when none is pending. */
  secondHitAt: number
  knockUntil: number
  /** When the current attack lands. 0 when not winding up. */
  windupAt: number
  attackAnimUntil: number
  alerted: boolean
  homeX: number
  homeY: number
  wanderUntil: number
  /** Where an idle monster is strolling to, or null when standing still. */
  wanderTarget: Vec2 | null
  /** Pathfinding and stuck recovery. */
  nav: NavAgent
  dead: boolean
  /** Set on the boss only. Normal monster AI skips mobs that have one. */
  boss?: BossController
}

export function createMob(
  scene: Phaser.Scene,
  group: Phaser.Physics.Arcade.Group,
  monsterId: string,
  x: number,
  y: number,
  instability: number,
  grid: NavGrid,
  navId = 0,
): Mob {
  const def = scaleMonster(getMonster(monsterId), instability)
  const art = ALL_MOB_ART.find((a) => a.key === def.spriteKey)
  if (!art) throw new Error(`No art for ${def.spriteKey}`)
  const sprite = group.create(x, y, art.key, 0) as Phaser.Physics.Arcade.Sprite
  sprite.setOrigin(0.5, art.anchorY).setScale(PX).setCollideWorldBounds(true).setPushable(false)
  const body = sprite.body as Phaser.Physics.Arcade.Body
  body.setSize(art.body.w, art.body.h).setOffset(art.body.ox, art.body.oy)
  sprite.play(`${art.key}-idle`)
  return {
    sprite,
    def,
    art,
    hp: def.maxHp,
    nextAttackAt: 0,
    nextHealAt: 0,
    secondHitAt: 0,
    knockUntil: 0,
    windupAt: 0,
    attackAnimUntil: 0,
    alerted: instability >= 1,
    homeX: x,
    homeY: y,
    wanderUntil: 0,
    wanderTarget: null,
    nav: new NavAgent(grid, navId, { halfWidth: Math.min(20, Math.max(10, def.size * 0.6)) }),
    dead: false,
  }
}

/** Picks idle, walk or the running attack animation from what the monster is doing. */
export function animateMob(mob: Mob, time: number) {
  if (time < mob.attackAnimUntil) return
  const body = mob.sprite.body as Phaser.Physics.Arcade.Body
  const moving = Math.hypot(body.velocity.x, body.velocity.y) > 8
  mob.sprite.anims.play(`${mob.art.key}-${moving ? 'walk' : 'idle'}`, true)
}

export function startMobAttack(mob: Mob, time: number) {
  const b = mob.def.behavior
  const windup = b?.ranged?.windupMs ?? b?.windupMs ?? 230
  mob.windupAt = time + windup
  mob.attackAnimUntil = time + windup + 150
  mob.nextAttackAt = time + mob.def.attackCooldownMs
  mob.sprite.setVelocity(0, 0)
  mob.sprite.anims.play(`${mob.art.key}-attack`, false)
  mob.sprite.setTint(0xffc0a8)
  mob.sprite.scene.time.delayedCall(Math.max(200, windup - 30), () => mob.sprite.active && mob.sprite.clearTint())
}

/** Slow wandering around the spawn point while the monster has not noticed anyone. */
/** Idle strolling around the spawn point. Uses the same pathfinding as chasing, so it never presses into trees. */
export function wanderMob(mob: Mob, time: number, rng: () => number, budget?: { left: number }) {
  const s = mob.sprite
  if (time >= mob.wanderUntil) {
    mob.wanderUntil = time + 1500 + rng() * 2500
    const farFromHome = Math.hypot(s.x - mob.homeX, s.y - mob.homeY) > 150
    if (farFromHome) mob.wanderTarget = { x: mob.homeX, y: mob.homeY }
    else if (rng() < 0.4) mob.wanderTarget = null
    else {
      const a = rng() * Math.PI * 2
      const d = 50 + rng() * 90
      mob.wanderTarget = { x: mob.homeX + Math.cos(a) * d, y: mob.homeY + Math.sin(a) * d }
    }
  }
  const target = mob.wanderTarget
  if (!target || Math.hypot(target.x - s.x, target.y - s.y) < 18) {
    mob.wanderTarget = null
    s.setVelocity(0, 0)
    return
  }
  const steer = mob.nav.steer(time, { x: s.x, y: s.y }, target, mob.def.speed * 0.34, budget)
  s.setVelocity(steer.vx, steer.vy)
  if (steer.vx !== 0) s.setFlipX(steer.vx < 0)
}

export function killMobVisual(scene: Phaser.Scene, mob: Mob) {
  mob.dead = true
  const { sprite } = mob
  const { x, y } = sprite
  ;(sprite.body as Phaser.Physics.Arcade.Body).enable = false
  sprite.anims.stop()
  sprite.setTintFill(0xffffff)
  deathBurst(scene, x, y, DEATH_TINT[mob.def.id] ?? 0xffffff)
  scene.tweens.add({
    targets: sprite,
    alpha: 0,
    scaleY: PX * 0.35,
    scaleX: PX * 1.15,
    y: y + 4,
    duration: 420,
    ease: 'Quad.easeIn',
    onComplete: () => sprite.destroy(),
  })
}

// ---------------------------------------------------------------- Loot on the ground

export interface Bag {
  /** What lies on the ground: the item's own sprite for a single drop, otherwise a bag or chest. */
  image: Phaser.GameObjects.Image
  /** The best item's sprite, floating over a bag or chest. */
  icon?: Phaser.GameObjects.Image
  glow: Phaser.GameObjects.Image
  beam?: Phaser.GameObjects.Rectangle
  items: ItemStack[]
  nextTryAt: number
}

export function createBag(scene: Phaser.Scene, x: number, y: number, items: ItemStack[], chest: boolean, pop: boolean): Bag {
  const bestStack = items.reduce((acc, s) => (RARITY_RANK[getItem(s.itemId).rarity] > RARITY_RANK[getItem(acc.itemId).rarity] ? s : acc), items[0])
  const best = getItem(bestStack.itemId).rarity
  const tint = RARITY_TINT[best]
  const single = !chest && items.length === 1

  let image: Phaser.GameObjects.Image
  let icon: Phaser.GameObjects.Image | undefined
  let restScale = PX
  if (single) {
    // One item: show the item itself, drawn from the same artwork as the inventory.
    restScale = PX * 1.5
    image = scene.add.image(x, y, itemTextureKey(bestStack.itemId)).setOrigin(0.5, 0.8).setScale(restScale).setDepth(y)
  } else {
    const key = chest ? 'chest' : 'loot-bag'
    const art = ART_BY_KEY.get(key)
    if (!art) throw new Error(`Missing art ${key}`)
    image = scene.add.image(x, y, key).setOrigin(0.5, art.baseY / art.h).setScale(PX).setDepth(y)
    icon = scene.add
      .image(x, y - (chest ? 50 : 40), itemTextureKey(bestStack.itemId))
      .setScale(PX)
      .setDepth(DEPTH.lights - 10)
    scene.tweens.add({ targets: icon, y: icon.y - 5, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }
  const glow = scene.add
    .image(x, y - 6, 'glow')
    .setTint(tint)
    .setScale(chest ? 2.4 : 1.7)
    .setAlpha(0.5)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.lights)
  scene.tweens.add({ targets: glow, alpha: 0.25, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })

  let beam: Phaser.GameObjects.Rectangle | undefined
  if (RARITY_RANK[best] >= 2) {
    beam = scene.add.rectangle(x, y - 42, 5, 84, tint, 0.3).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.lights)
    scene.tweens.add({ targets: beam, alpha: 0.12, duration: 900, yoyo: true, repeat: -1 })
  }

  const startBob = () => {
    if (single && image.active) scene.tweens.add({ targets: image, y: y - 4, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }
  if (pop) {
    image.setScale(restScale * 0.3).setY(y - 18)
    scene.tweens.add({ targets: image, scale: restScale, y, duration: 420, ease: 'Bounce.easeOut', onComplete: startBob })
  } else {
    startBob()
  }
  return { image, icon, glow, beam, items, nextTryAt: 0 }
}

export function destroyBag(scene: Phaser.Scene, bag: Bag) {
  scene.tweens.killTweensOf([bag.image, bag.glow, ...(bag.icon ? [bag.icon] : []), ...(bag.beam ? [bag.beam] : [])])
  bag.image.destroy()
  bag.icon?.destroy()
  bag.glow.destroy()
  bag.beam?.destroy()
}
