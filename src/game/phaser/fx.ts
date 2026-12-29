import * as Phaser from 'phaser'

const FONT = '"Pixelify Sans", monospace'

export function floatText(scene: Phaser.Scene, x: number, y: number, text: string, color: string, size = 16) {
  const t = scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: `${size}px`, color, stroke: '#080b13', strokeThickness: 4 })
    .setOrigin(0.5)
    .setDepth(95000)
  scene.tweens.add({ targets: t, y: y - 28, alpha: 0, duration: 800, ease: 'Cubic.easeOut', onComplete: () => t.destroy() })
}

/** Crescent swing in front of the Warrior. Angle is in radians. */
export function slashFx(scene: Phaser.Scene, x: number, y: number, angle: number) {
  const slash = scene.add
    .image(x, y - 18, 'slash')
    .setOrigin(0.08, 0.5)
    .setRotation(angle)
    .setDepth(y + 60)
    .setScale(0.85)
    .setAlpha(0.95)
  scene.tweens.add({ targets: slash, alpha: 0, scale: 1.1, duration: 190, ease: 'Quad.easeOut', onComplete: () => slash.destroy() })
}

export function hitSpark(scene: Phaser.Scene, x: number, y: number, color = 0xffffff) {
  const emitter = scene.add.particles(x, y, 'spark', {
    speed: { min: 60, max: 140 },
    lifespan: 260,
    scale: { start: 1.2, end: 0 },
    alpha: { start: 1, end: 0 },
    tint: color,
    blendMode: 'ADD',
    emitting: false,
  })
  emitter.setDepth(94500)
  emitter.explode(8)
  scene.time.delayedCall(450, () => emitter.destroy())
}

/** Puff and soul-wisps released when a monster dies. */
export function deathBurst(scene: Phaser.Scene, x: number, y: number, tint: number) {
  const emitter = scene.add.particles(x, y - 10, 'spark', {
    speed: { min: 40, max: 120 },
    angle: { min: 0, max: 360 },
    lifespan: 700,
    scale: { start: 1.6, end: 0 },
    alpha: { start: 0.9, end: 0 },
    tint,
    blendMode: 'ADD',
    gravityY: -50,
    emitting: false,
  })
  emitter.setDepth(94500)
  emitter.explode(16)
  scene.time.delayedCall(900, () => emitter.destroy())

  const puff = scene.add.image(x, y - 6, 'glow').setTint(0x8c97b0).setAlpha(0.5).setScale(0.4).setDepth(94400)
  scene.tweens.add({ targets: puff, scale: 1.8, alpha: 0, duration: 420, ease: 'Quad.easeOut', onComplete: () => puff.destroy() })
}

/** Afterimage left behind during a dash. */
export function ghostTrail(
  scene: Phaser.Scene,
  x: number,
  y: number,
  texture: string,
  frame: string | number,
  originY: number,
  scale: number,
) {
  const g = scene.add
    .image(x, y, texture, frame)
    .setOrigin(0.5, originY)
    .setScale(scale)
    .setTint(0x7fd7e8)
    .setAlpha(0.45)
    .setDepth(y - 1)
  scene.tweens.add({ targets: g, alpha: 0, duration: 240, onComplete: () => g.destroy() })
}

/** Screen-fixed announcement that fades in and out (area names, boss events). */
export function banner(scene: Phaser.Scene, title: string, subtitle = '', color = '#e0c488', big = false) {
  const cx = scene.scale.width / 2
  const baseY = big ? 130 : 78
  const items: Phaser.GameObjects.Text[] = [
    scene.add
      .text(cx, baseY, title, { fontFamily: FONT, fontSize: big ? '36px' : '22px', color, stroke: '#080b13', strokeThickness: 6 })
      .setOrigin(0.5),
  ]
  if (subtitle) {
    items.push(
      scene.add
        .text(cx, baseY + (big ? 36 : 26), subtitle, { fontFamily: FONT, fontSize: '16px', color: '#cfd6e6', stroke: '#080b13', strokeThickness: 4 })
        .setOrigin(0.5),
    )
  }
  items.forEach((t) => t.setScrollFactor(0).setDepth(100002).setAlpha(0))
  scene.tweens.add({
    targets: items,
    alpha: 1,
    duration: 260,
    hold: big ? 2200 : 1400,
    yoyo: true,
    onComplete: () => items.forEach((t) => t.destroy()),
  })
}

/** Expanding ring on the ground, used for slam shockwaves. */
export function shockwave(scene: Phaser.Scene, x: number, y: number, radius: number, color: number) {
  const ring = scene.add.graphics().setDepth(5)
  const state = { r: 10, a: 0.9 }
  scene.tweens.add({
    targets: state,
    r: radius,
    a: 0,
    duration: 420,
    ease: 'Quad.easeOut',
    onUpdate: () => {
      ring.clear()
      ring.lineStyle(6, color, state.a)
      ring.strokeCircle(x, y, state.r)
    },
    onComplete: () => ring.destroy(),
  })
}
