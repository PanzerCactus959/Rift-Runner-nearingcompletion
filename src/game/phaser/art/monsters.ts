import { disc, ellipse, line, outline, rect, type Ctx } from './draw'

/** Every monster sheet has 9 frames: idle 0-1, walk 2-5, attack 6-8. */
export const MOB_FRAMES = 9
export const MOB_ANIMS = {
  idle: { start: 0, end: 1, frameRate: 3, repeat: -1 },
  walk: { start: 2, end: 5, frameRate: 9, repeat: -1 },
  attack: { start: 6, end: 8, frameRate: 11, repeat: 0 },
} as const

export interface MobArt {
  key: string
  cellW: number
  cellH: number
  /** Feet row inside the cell, as a fraction of height (used as sprite origin y). */
  anchorY: number
  /** Arcade body in logical px: size and offset inside the cell. */
  body: { w: number; h: number; ox: number; oy: number }
  draw: (ctx: Ctx, ox: number, k: number) => void
}

// ---------------------------------------------------------------- Dire wolf (side view, faces right)

const W = {
  fur: '#4b5266',
  hi: '#6d768d',
  lo: '#2f3548',
  belly: '#8a91a6',
  eye: '#f06a55',
  fang: '#f0ece0',
  nose: '#14161f',
  mouth: '#7e2d2b',
}

function drawWolf(ctx: Ctx, ox: number, k: number) {
  let bob = 0
  let jaw = 0
  let lunge = 0
  let crouch = 0
  let phase = -1
  if (k < 2) bob = k
  else if (k < 6) {
    phase = k - 2
    bob = phase % 2 === 0 ? 1 : 0
  } else {
    const a = k - 6
    jaw = [0, 2, 1][a]
    lunge = [-2, 3, 2][a]
    crouch = [1, 0, 0][a]
  }
  const sw = phase < 0 ? [0, 0, 0, 0] : [[2, -2, -2, 2], [0, 0, 0, 0], [-2, 2, 2, -2], [0, 0, 0, 0]][phase]
  const lift = (o: number) => (phase >= 0 && o === 0 ? 1 : 0)
  const y = bob + crouch

  // Tail
  line(ctx, ox + 8, 12 + y, ox + 3, 8 + y + (k >= 6 ? 1 : 0), W.fur, 2)
  rect(ctx, ox + 2, 7 + y, 2, 2, W.hi)
  // Far legs (darker), then body, then near legs.
  const legs: [number, number, number, string][] = [
    [11, sw[0], 0, W.lo],
    [23 + lunge, sw[2], lunge, W.lo],
  ]
  for (const [hx, off, lx, col] of legs) {
    line(ctx, ox + hx, 15 + y, ox + hx + off, 21 - lift(off), col, 2)
    rect(ctx, ox + hx + off - 1 + (lx > 0 ? 1 : 0), 21 - lift(off), 3, 1, col)
  }
  ellipse(ctx, ox + 16, 12 + y, 9, 5, W.fur)
  ellipse(ctx, ox + 16, 10 + y, 8, 3, W.hi)
  ellipse(ctx, ox + 16, 15 + y, 7, 2, W.belly)
  ellipse(ctx, ox + 23 + lunge, 12 + y, 5, 5, W.fur)
  ellipse(ctx, ox + 23 + lunge, 10 + y, 4, 3, W.hi)
  const near: [number, number, number, string][] = [
    [13, sw[1], 0, W.fur],
    [25 + lunge, sw[3], lunge, W.fur],
  ]
  for (const [hx, off, lx, col] of near) {
    line(ctx, ox + hx, 15 + y, ox + hx + off, 21 - lift(off), col, 2)
    rect(ctx, ox + hx + off - 1 + (lx > 0 ? 1 : 0), 21 - lift(off), 3, 1, W.hi)
  }
  // Head
  const hx = ox + 27 + lunge
  const hy = 6 + y + crouch
  rect(ctx, hx, hy, 6, 6, W.fur)
  rect(ctx, hx, hy, 6, 1, W.hi)
  rect(ctx, hx + 5, hy + 2, 5, 3, W.hi)
  rect(ctx, hx + 9, hy + 2, 1, 2, W.nose)
  // Jaw
  if (jaw > 0) {
    rect(ctx, hx + 5, hy + 5, 5, jaw + 1, W.mouth)
    rect(ctx, hx + 5, hy + 5 + jaw, 5, 1, W.fur)
    rect(ctx, hx + 7, hy + 5, 1, 2, W.fang)
    rect(ctx, hx + 9, hy + 5, 1, 2, W.fang)
  } else {
    rect(ctx, hx + 5, hy + 5, 5, 1, W.lo)
    rect(ctx, hx + 8, hy + 5, 1, 1, W.fang)
  }
  // Ears and eye
  rect(ctx, hx, hy - 2, 2, 3, W.lo)
  rect(ctx, hx + 3, hy - 2, 2, 3, W.fur)
  rect(ctx, hx + 4, hy + 1, 2, 1, W.eye)
}

// ---------------------------------------------------------------- Rift goblin (front view)

const G = {
  skin: '#5f8a4a',
  hi: '#7fae63',
  lo: '#3f6034',
  tunic: '#6b4a2c',
  tunicLo: '#4a321d',
  belt: '#2a1a14',
  eye: '#f2d24a',
  tooth: '#f0ece0',
  steel: '#b7c0d4',
  hilt: '#8f6f33',
  bone: '#d8d2c0',
}

function drawGoblin(ctx: Ctx, ox: number, k: number) {
  let bob = 0
  let liftL = 0
  let liftR = 0
  let arm: 'rest' | 'raised' | 'stab' = 'rest'
  if (k < 2) bob = k
  else if (k < 6) {
    const w = k - 2
    bob = w % 2 === 0 ? 1 : 0
    liftL = w === 0 ? 1 : 0
    liftR = w === 2 ? 1 : 0
  } else {
    arm = (['raised', 'stab', 'rest'] as const)[k - 6]
    bob = k === 7 ? 1 : 0
  }
  const by = 2 + bob
  // Legs and feet
  for (const [x, lift] of [
    [8, liftL],
    [13, liftR],
  ]) {
    rect(ctx, ox + x, 17, 3, 3 - lift, G.lo)
    rect(ctx, ox + x - 1, 20 - lift, 5, 2, G.tunicLo)
  }
  // Tunic and belt
  rect(ctx, ox + 7, by + 10, 10, 8, G.tunic)
  rect(ctx, ox + 7, by + 10, 10, 1, G.hi === '' ? G.tunic : '#8a6238')
  rect(ctx, ox + 7, by + 15, 10, 1, G.belt)
  rect(ctx, ox + 11, by + 15, 2, 1, G.hilt)
  rect(ctx, ox + 8, by + 18, 3, 2, G.tunicLo)
  rect(ctx, ox + 13, by + 18, 3, 2, G.tunicLo)
  // Bone necklace
  rect(ctx, ox + 9, by + 10, 6, 1, G.bone)
  // Off arm
  rect(ctx, ox + 5, by + 11, 2, 5, G.skin)
  rect(ctx, ox + 5, by + 15, 2, 2, G.hi)
  // Dagger arm
  const handPos = { rest: [18, 15, 19, 20], raised: [18, 7, 19, 1], stab: [19, 17, 20, 23] }[arm]
  line(ctx, ox + 16, by + 11, ox + handPos[0], by + handPos[1] - (arm === 'stab' ? 1 : 0), G.skin, 2)
  line(ctx, ox + handPos[0], by + handPos[1], ox + handPos[2], by + handPos[3] - (arm === 'rest' ? 2 : 0), G.steel, 1)
  rect(ctx, ox + handPos[0] - 1, by + handPos[1], 3, 1, G.hilt)
  // Head with big ears
  rect(ctx, ox + 7, by + 1, 10, 9, G.skin)
  rect(ctx, ox + 7, by + 1, 10, 1, G.hi)
  rect(ctx, ox + 7, by + 8, 10, 2, G.lo)
  rect(ctx, ox + 2, by + 3, 5, 2, G.skin)
  rect(ctx, ox + 1, by + 2, 2, 2, G.skin)
  rect(ctx, ox + 17, by + 3, 5, 2, G.skin)
  rect(ctx, ox + 21, by + 2, 2, 2, G.skin)
  rect(ctx, ox + 3, by + 4, 4, 1, G.lo)
  rect(ctx, ox + 17, by + 4, 4, 1, G.lo)
  // Face
  rect(ctx, ox + 8, by + 4, 3, 2, G.eye)
  rect(ctx, ox + 13, by + 4, 3, 2, G.eye)
  rect(ctx, ox + 9, by + 5, 1, 1, G.belt)
  rect(ctx, ox + 14, by + 5, 1, 1, G.belt)
  rect(ctx, ox + 11, by + 5, 2, 2, G.hi)
  const open = arm === 'stab'
  rect(ctx, ox + 9, by + 8, 6, open ? 2 : 1, G.belt)
  rect(ctx, ox + 9, by + 8, 1, 1, G.tooth)
  rect(ctx, ox + 14, by + 8, 1, 1, G.tooth)
  // Rusty bucket helm on its head
  rect(ctx, ox + 8, by - 1, 8, 3, '#6a6f7c')
  rect(ctx, ox + 8, by - 1, 8, 1, '#9aa1b3')
  rect(ctx, ox + 7, by + 1, 10, 1, '#4c515e')
}

// ---------------------------------------------------------------- Hollow revenant (front view, large)

const R = {
  bone: '#cfc9b8',
  boneLo: '#9e987f',
  dark: '#2a3144',
  armor: '#3f4a66',
  armorHi: '#5a6788',
  rust: '#7a4a2a',
  rustHi: '#a86a3a',
  glow: '#7ff0de',
  glowLo: '#2f8f86',
  cape: '#3b2a55',
  capeLo: '#261b3a',
  blade: '#8e96a8',
  bladeHi: '#c9d0de',
}

function drawRevenant(ctx: Ctx, ox: number, k: number) {
  let bob = 0
  let liftL = 0
  let liftR = 0
  let sword: 'rest' | 'raised' | 'slam' = 'rest'
  if (k < 2) bob = k
  else if (k < 6) {
    const w = k - 2
    bob = w % 2 === 0 ? 1 : 0
    liftL = w === 0 ? 1 : 0
    liftR = w === 2 ? 1 : 0
  } else {
    sword = (['raised', 'slam', 'rest'] as const)[k - 6]
    bob = k === 7 ? 1 : 0
  }
  const by = 3 + bob
  const sway = k >= 2 && k < 6 ? [-1, 0, 1, 0][k - 2] : 0
  // Tattered cape
  rect(ctx, ox + 9, by + 11, 18, 18, R.cape)
  for (let i = 0; i < 6; i++) rect(ctx, ox + 9 + i * 3 + sway * (i % 2), by + 28 + (i % 2), 3, 2, R.cape)
  rect(ctx, ox + 9, by + 11, 1, 18, R.capeLo)
  rect(ctx, ox + 26, by + 11, 1, 18, R.capeLo)
  rect(ctx, ox + 17, by + 14, 2, 15, R.capeLo)
  // Legs
  for (const [x, lift] of [
    [13, liftL],
    [20, liftR],
  ]) {
    rect(ctx, ox + x, 24, 3, 6 - lift, R.bone)
    rect(ctx, ox + x - 1, 25, 5, 3, R.armor)
    rect(ctx, ox + x - 1, 28 - lift, 5, 3, R.dark)
    rect(ctx, ox + x - 1, 25, 5, 1, R.armorHi)
  }
  // Torso
  rect(ctx, ox + 11, by + 10, 14, 13, R.armor)
  rect(ctx, ox + 11, by + 10, 14, 2, R.armorHi)
  rect(ctx, ox + 13, by + 13, 10, 1, R.bone)
  rect(ctx, ox + 13, by + 15, 10, 1, R.bone)
  rect(ctx, ox + 13, by + 17, 10, 1, R.boneLo)
  rect(ctx, ox + 17, by + 12, 2, 8, R.dark)
  rect(ctx, ox + 11, by + 21, 14, 2, R.rust)
  rect(ctx, ox + 11, by + 10, 1, 13, R.dark)
  rect(ctx, ox + 24, by + 10, 1, 13, R.dark)
  // Spiked pauldrons
  for (const x of [5, 25]) {
    rect(ctx, ox + x, by + 9, 7, 5, R.armor)
    rect(ctx, ox + x, by + 9, 7, 1, R.armorHi)
    rect(ctx, ox + x, by + 13, 7, 1, R.dark)
    rect(ctx, ox + x + 3, by + 5, 1, 4, R.boneLo)
    rect(ctx, ox + x + 1, by + 7, 1, 2, R.boneLo)
  }
  // Skull and crown
  rect(ctx, ox + 14, by + 1, 8, 8, R.bone)
  rect(ctx, ox + 14, by + 1, 8, 1, '#ece7d6')
  rect(ctx, ox + 14, by + 7, 8, 2, R.boneLo)
  rect(ctx, ox + 15, by + 3, 2, 2, R.dark)
  rect(ctx, ox + 19, by + 3, 2, 2, R.dark)
  rect(ctx, ox + 15, by + 3, 2, 2, R.glow)
  rect(ctx, ox + 19, by + 3, 2, 2, R.glow)
  rect(ctx, ox + 17, by + 5, 2, 2, R.dark)
  for (let i = 0; i < 4; i++) rect(ctx, ox + 14 + i * 2, by + 8, 1, 2, R.dark)
  rect(ctx, ox + 14, by - 1, 8, 2, R.armor)
  for (const x of [14, 17, 20]) rect(ctx, ox + x, by - 3, 2, 3, R.armor)
  rect(ctx, ox + 17, by - 4, 2, 4, R.armorHi)
  // Arms and greatsword
  const hand: Record<typeof sword, [number, number, number, number]> = {
    rest: [28, 22, 28, 7],
    raised: [27, 12, 24, -3],
    slam: [29, 21, 32, 34],
  }
  const [hx, hy, tx, ty] = hand[sword]
  line(ctx, ox + 29, by + 12, ox + hx, by + hy, R.armor, 3)
  line(ctx, ox + 7, by + 14, ox + 9, by + 22, R.armor, 3)
  rect(ctx, ox + 8, by + 22, 3, 3, R.bone)
  line(ctx, ox + hx, by + hy, ox + tx, by + ty, R.blade, 3)
  line(ctx, ox + hx, by + hy, ox + tx, by + ty, R.bladeHi, 1)
  rect(ctx, ox + hx - 3, by + hy - 1, 7, 2, R.rust)
  rect(ctx, ox + hx - 1, by + hy + 1, 3, 3, R.rustHi)
  rect(ctx, ox + hx - 1, by + hy - 1, 3, 3, R.bone)
  disc(ctx, ox + hx, by + hy + 4, 1, R.rust)
}

// ---------------------------------------------------------------- Registry

export const MOB_ART: MobArt[] = [
  { key: 'mob-wolf', cellW: 40, cellH: 24, anchorY: 21 / 24, body: { w: 18, h: 6, ox: 10, oy: 16 }, draw: drawWolf },
  { key: 'mob-goblin', cellW: 24, cellH: 24, anchorY: 22 / 24, body: { w: 8, h: 5, ox: 8, oy: 17 }, draw: drawGoblin },
  { key: 'mob-revenant', cellW: 36, cellH: 36, anchorY: 33 / 36, body: { w: 12, h: 6, ox: 12, oy: 27 }, draw: drawRevenant },
]

export function drawMobSheet(ctx: Ctx, art: MobArt) {
  for (let k = 0; k < MOB_FRAMES; k++) {
    const x = k * art.cellW
    art.draw(ctx, x + (art.cellW === 40 ? 1 : 0), k)
    outline(ctx, x, 0, art.cellW, art.cellH)
  }
}
