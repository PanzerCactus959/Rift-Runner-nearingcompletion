import * as Phaser from 'phaser'
import type { MonsterDef, ProjectileKind, Vec2 } from '../types'
import type { NavGrid } from '../systems/pathfinding'
import { PX } from './sprites'
import { DEPTH } from './world'

const GLOW: Record<ProjectileKind, number> = { petal: 0xff9ad0, fire: 0xffa040, curse: 0xb06aff, frost: 0x8fe8ff }

interface Shot {
  sprite: Phaser.GameObjects.Image
  glow: Phaser.GameObjects.Image
  vx: number
  vy: number
  radius: number
  expiresAt: number
  owner: MonsterDef
}

/**
 * Slow, visible enemy projectiles. They fly straight at where you stood when they were fired (no homing),
 * stop at solid tiles, and pass harmlessly through you while you are dashing or still invulnerable.
 */
export class ProjectileSystem {
  private shots: Shot[] = []

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly grid: NavGrid,
    /** Return true when the hit landed (the shot is used up). False means the player was untouchable. */
    private readonly onPlayerHit: (owner: MonsterDef, time: number) => boolean,
  ) {}

  get count() {
    return this.shots.length
  }

  fire(from: Vec2, to: Vec2, kind: ProjectileKind, speed: number, radius: number, owner: MonsterDef, time: number) {
    const angle = Math.atan2(to.y - from.y, to.x - from.x)
    const dist = Math.hypot(to.x - from.x, to.y - from.y)
    const sprite = this.scene.add.image(from.x, from.y, `proj-${kind}`).setScale(PX).setDepth(DEPTH.lights - 1).setRotation(kind === 'frost' ? angle + Math.PI / 2 : 0)
    const glow = this.scene.add
      .image(from.x, from.y, 'glow')
      .setTint(GLOW[kind])
      .setScale(1.1)
      .setAlpha(0.7)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.lights)
    const life = ((dist + 260) / speed) * 1000
    this.shots.push({ sprite, glow, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius, expiresAt: time + life, owner })
  }

  update(time: number, dt: number, player: Vec2) {
    for (const s of [...this.shots]) {
      s.sprite.x += s.vx * dt
      s.sprite.y += s.vy * dt
      s.glow.setPosition(s.sprite.x, s.sprite.y)
      s.sprite.rotation += s.sprite.texture.key === 'proj-petal' ? dt * 8 : 0
      const tx = Math.floor(s.sprite.x / this.grid.tile)
      const ty = Math.floor(s.sprite.y / this.grid.tile)
      const blocked = tx < 0 || ty < 0 || tx >= this.grid.width || ty >= this.grid.height || this.grid.solid[ty * this.grid.width + tx]
      if (blocked || time > s.expiresAt) {
        this.remove(s)
        continue
      }
      // The player's body centre sits about 16 px above the feet position.
      if (Math.hypot(s.sprite.x - player.x, s.sprite.y - (player.y - 16)) <= s.radius + 10 && this.onPlayerHit(s.owner, time)) this.remove(s)
    }
  }

  clear() {
    for (const s of [...this.shots]) this.remove(s)
  }

  private remove(s: Shot) {
    this.shots = this.shots.filter((x) => x !== s)
    s.sprite.destroy()
    s.glow.destroy()
  }
}
