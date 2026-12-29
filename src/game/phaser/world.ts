import * as Phaser from 'phaser'
import type { RiftMap, RuinPiece } from '../systems/map'
import { SEASON_PALETTES } from './art/seasons/palettes'
import { seasonKey } from './art/seasons'
import { ART_BY_KEY, PX, bakeGroundTexture } from './sprites'

/** Depth layers shared with the scene so lights and overlays sit above the world. */
export const DEPTH = {
  ground: 0,
  floor: 2,
  night: 80000,
  lights: 85000,
  bars: 94000,
  text: 95000,
  vignette: 99999,
} as const

export interface World {
  blockers: Phaser.Physics.Arcade.StaticGroup
  vortex: Phaser.GameObjects.Sprite
  portalGlow: Phaser.GameObjects.Image
  /** Every light so the scene can pulse them together. */
  lights: Phaser.GameObjects.Image[]
}

const TREE_BLOCK: Record<number, [number, number]> = { 0: [16, 12], 1: [12, 10], 2: [12, 10], 3: [26, 14] }

function ruinKey(r: RuinPiece): string {
  switch (r.kind) {
    case 'wall':
      return 'ruin-wall'
    case 'wall-broken':
      return 'ruin-wall-broken'
    case 'pillar':
      return r.variant === 1 ? 'ruin-pillar-broken' : 'ruin-pillar'
    case 'rubble':
      return 'ruin-rubble'
    case 'grave':
      return `grave-${r.variant % 2}`
  }
}

/** Builds the static forest: ground, trees, ruins, props, portal and their collision. */
export function buildWorld(scene: Phaser.Scene, map: RiftMap): World {
  const blockers = scene.physics.add.staticGroup()
  const lights: Phaser.GameObjects.Image[] = []
  const theme = map.biome

  scene.add.image(0, 0, bakeGroundTexture(scene, map)).setOrigin(0).setScale(PX).setDepth(DEPTH.ground)

  const place = (key: string, x: number, y: number, depthOffset = 0) => {
    const art = ART_BY_KEY.get(key)
    if (!art) throw new Error(`Missing art: ${key}`)
    return scene.add
      .image(x, y, key)
      .setOrigin(0.5, art.baseY / art.h)
      .setScale(PX)
      .setDepth(y + depthOffset)
  }
  const block = (x: number, y: number, w: number, h: number) => {
    const b = blockers.create(x, y, 'blocker') as Phaser.Physics.Arcade.Sprite
    b.setScale(w / 32, h / 32).refreshBody()
    b.setAlpha(0)
  }
  const addLight = (x: number, y: number, tint: number, scale: number, alpha: number) => {
    const light = scene.add
      .image(x, y, 'glow')
      .setTint(tint)
      .setScale(scale)
      .setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.lights)
    lights.push(light)
    return light
  }

  for (const t of map.trees) {
    if (theme) {
      place(seasonKey(theme, 'tree', t.variant), t.x, t.y + 8)
      block(t.x, t.y + 4, 14, 10)
      continue
    }
    place(`tree-${t.variant}`, t.x, t.y + 8)
    const [w, h] = TREE_BLOCK[t.variant] ?? [16, 12]
    block(t.x, t.y + 4, w, h)
  }
  for (const b of map.bushes) place(theme ? seasonKey(theme, 'bush', b.variant) : `bush-${b.variant}`, b.x, b.y)
  for (const r of map.rocks) {
    if (theme) {
      place(seasonKey(theme, 'rock', r.variant), r.x, r.y)
      if (r.variant % 2 === 1) block(r.x, r.y - 4, 24, 14)
      continue
    }
    place(`rock-${r.variant}`, r.x, r.y)
    if (r.variant === 1) block(r.x, r.y - 4, 18, 12)
    if (r.variant === 2) block(r.x, r.y - 6, 28, 16)
  }

  for (const r of map.ruins) {
    place(ruinKey(r), r.x, r.y + 14)
    if (r.kind === 'wall' || r.kind === 'wall-broken' || r.kind === 'pillar') block(r.x, r.y + 4, 32, 24)
  }

  for (const p of map.props) {
    if (theme && p.kind.startsWith('feature-')) {
      const letter = p.kind.slice(-1)
      const glow = SEASON_PALETTES[theme].glow
      if (letter === 'd') {
        place(`${theme}-prop-d`, p.x, p.y + 8)
        const light = addLight(p.x, p.y - 6, glow, 2.6, 0.38)
        scene.tweens.add({ targets: light, alpha: 0.2, scale: 2.2, duration: 700 + (Math.abs(p.x) % 9) * 90, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
      } else {
        place(`${theme}-prop-${letter}`, p.x, p.y + 14)
        block(p.x, p.y + 6, letter === 'a' ? 28 : 22, 14)
        if (letter === 'a') addLight(p.x, p.y - 12, glow, 3, 0.22)
      }
      continue
    }
    if (p.kind === 'brazier') {
      const sprite = scene.add.sprite(p.x, p.y + 10, 'brazier').setOrigin(0.5, 21 / 22).setScale(PX).setDepth(p.y + 10)
      sprite.play({ key: 'brazier-burn', startFrame: Math.floor(Math.abs(p.x) % 3) })
      block(p.x, p.y + 6, 14, 10)
      const light = addLight(p.x, p.y - 8, 0xff9a3a, 4.2, 0.5)
      scene.tweens.add({ targets: light, alpha: 0.32, scale: 3.7, duration: 240 + (p.x % 7) * 20, yoyo: true, repeat: -1 })
    } else if (p.kind === 'obelisk') {
      place('obelisk', p.x, p.y + 12)
      block(p.x, p.y + 8, 14, 10)
      const light = addLight(p.x, p.y - 10, 0x7fd7e8, 2.4, 0.28)
      scene.tweens.add({ targets: light, alpha: 0.12, duration: 1500, yoyo: true, repeat: -1, delay: (p.x % 5) * 200 })
    } else if (p.kind === 'campfire') {
      const fire = scene.add.sprite(p.x, p.y + 10, 'campfire').setOrigin(0.5, 20 / 22).setScale(PX).setDepth(p.y + 10)
      fire.play('campfire-burn')
      const light = addLight(p.x, p.y - 6, 0xff9a3a, 5, 0.5)
      scene.tweens.add({ targets: light, alpha: 0.3, scale: 4.4, duration: 260, yoyo: true, repeat: -1 })
    } else if (p.kind === 'tent') {
      place('tent', p.x, p.y + 12)
      block(p.x, p.y + 6, 44, 20)
    } else if (p.kind === 'well') {
      place('well', p.x, p.y + 12)
      block(p.x, p.y + 6, 30, 16)
    } else if (p.kind === 'statue') {
      place('statue', p.x, p.y + 14)
      block(p.x, p.y + 8, 24, 14)
    } else if (p.kind === 'standing-stone') {
      place(`standing-stone-${p.variant % 2}`, p.x, p.y + 12)
      block(p.x, p.y + 8, 16, 12)
      addLight(p.x, p.y - 10, 0x7fd7e8, 1.6, 0.18)
    } else if (p.kind === 'log') {
      place('log', p.x, p.y + 8)
      block(p.x, p.y + 4, 30, 12)
    } else if (p.kind === 'mushrooms') {
      place(`mushrooms-${p.variant % 2}`, p.x, p.y + 8)
      if (p.variant % 2 === 0) addLight(p.x, p.y, 0x7fd7e8, 0.9, 0.22)
    } else {
      place('stump', p.x, p.y + 8)
    }
  }

  // Extraction portal: stone ring on the floor, animated vortex, light and rising motes.
  const { x: ex, y: ey } = map.extraction
  scene.add.image(ex, ey, 'portal-base').setScale(PX).setDepth(DEPTH.floor)
  const portalGlow = addLight(ex, ey - 24, 0x7fd7e8, 8, 0.5)
  scene.tweens.add({ targets: portalGlow, alpha: 0.3, scale: 7, duration: 1300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  const vortex = scene.add.sprite(ex, ey - 6, 'portal-vortex').setOrigin(0.5, 52 / 60).setScale(PX).setDepth(ey - 2)
  vortex.play('portal-spin')
  scene.tweens.add({ targets: vortex, scaleY: PX * 1.05, scaleX: PX * 0.97, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  scene.add
    .particles(ex, ey - 10, 'spark', {
      lifespan: 1700,
      speedY: { min: -60, max: -25 },
      speedX: { min: -14, max: 14 },
      scale: { start: 1.3, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0x7fd7e8, 0xa8ecf7, 0xffffff],
      blendMode: 'ADD',
      frequency: 80,
      emitZone: { type: 'random', source: new Phaser.Geom.Circle(0, 20, 46), quantity: 1 },
    })
    .setDepth(DEPTH.lights)

  return { blockers, vortex, portalGlow, lights }
}
