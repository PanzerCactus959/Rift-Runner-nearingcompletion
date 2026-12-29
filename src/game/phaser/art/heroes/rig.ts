import { line, rect, type Ctx } from '../draw'
import type { Look, Pose } from './types'
import { drawShield, drawSkillFx, drawWeapon, handsFor } from './weapons'

/**
 * Draws one hero frame on a 24x24 body grid. `ox` is the left edge of the grid, `oy` the row of
 * the head top at rest. Front, back and side views share one skeleton, so every class has the
 * same proportions, pivot and feet line.
 */

const isMetal = (look: Look) => look.torso === 'plate' || look.torso === 'heavy'

function legs(ctx: Ctx, ox: number, oy: number, look: Look, p: Pose) {
  const pal = look.pal
  const legColor = look.torso === 'robe' ? pal.armorLo : look.torso === 'plate' ? pal.armorLo : look.torso === 'heavy' ? pal.armorLo : pal.armorLo
  const crouch = p.crouch
  const list: [number, number][] =
    p.view === 'side'
      ? [[8 - p.stride, p.liftL], [12 + p.stride, p.liftR]]
      : [[8, p.liftL], [13, p.liftR]]
  for (const [x, lift] of list) {
    const legH = Math.max(1, 3 - lift - (crouch > 0 ? 2 : 0))
    const top = oy + 17 + crouch
    const w = p.view === 'side' ? 5 : 4
    rect(ctx, ox + x, top, 3, legH, legColor)
    const bx = p.view === 'side' ? x : x - (x === 8 ? 1 : 0)
    rect(ctx, ox + bx, top + legH, w, Math.min(2, 21 + oy - (top + legH) + 1), pal.boot)
    rect(ctx, ox + bx, top + legH, w, 1, pal.bootHi)
    if (look.torso === 'plate' || look.torso === 'heavy') rect(ctx, ox + bx, top + legH, w, 1, pal.metalLo)
  }
}

function backPiece(ctx: Ctx, ox: number, by: number, look: Look, p: Pose) {
  const pal = look.pal
  const l = p.lean
  const sw = p.sway
  if (p.view === 'back') {
    if (look.back === 'cape' || look.back === 'cloak' || look.back === 'quiver') {
      const hem = look.back === 'cloak' ? 17 : 19
      rect(ctx, ox + 6, by + 9, 12, hem - 8, pal.cloth)
      rect(ctx, ox + 6 + sw, by + hem - 1, 12, 2, pal.cloth)
      rect(ctx, ox + 6, by + 9, 1, hem - 8, pal.clothLo)
      rect(ctx, ox + 17, by + 9, 1, hem - 8, pal.clothLo)
      rect(ctx, ox + 11, by + 11, 2, hem - 10, pal.clothLo)
      rect(ctx, ox + 6 + sw, by + hem + 1, 12, 1, pal.clothLo)
      if (look.back === 'cloak') for (const x of [7, 10, 13, 16]) rect(ctx, ox + x + sw, by + hem + 1, 1, 1, pal.clothLo)
    }
    if (look.back === 'quiver') {
      line(ctx, ox + 8, by + 9, ox + 15, by + 17, pal.leather, 1)
      rect(ctx, ox + 14, by + 5, 4, 10, pal.leather)
      rect(ctx, ox + 14, by + 5, 1, 10, pal.trim)
      for (const x of [14, 16]) rect(ctx, ox + x, by + 3, 1, 3, pal.plume)
      rect(ctx, ox + 15, by + 4, 1, 2, pal.metalHi)
    }
    if (look.back === 'tabard') {
      rect(ctx, ox + 8, by + 10, 8, 12, pal.cloth)
      rect(ctx, ox + 8, by + 10, 1, 12, pal.clothLo)
      rect(ctx, ox + 15, by + 10, 1, 12, pal.clothLo)
      rect(ctx, ox + 8, by + 21, 8, 1, pal.trim)
      rect(ctx, ox + 11, by + 12, 2, 6, pal.trim)
    }
    if (look.back === 'robe') {
      rect(ctx, ox + 6, by + 9, 12, 13, pal.cloth)
      rect(ctx, ox + 5 + sw, by + 15, 14, 7, pal.cloth)
      rect(ctx, ox + 11, by + 10, 2, 11, pal.clothLo)
      rect(ctx, ox + 5 + sw, by + 21, 14, 1, pal.trim)
    }
    return
  }
  if (p.view === 'side') {
    if (look.back === 'cape' || look.back === 'cloak') {
      rect(ctx, ox + 6 + l + sw, by + 10, 5, 9, pal.cloth)
      rect(ctx, ox + 5 + l + sw * 2, by + 16, 4, look.back === 'cloak' ? 2 : 4, pal.cloth)
      rect(ctx, ox + 6 + l + sw, by + 10, 1, 9, pal.clothLo)
    }
    if (look.back === 'quiver') {
      rect(ctx, ox + 6 + l, by + 7, 3, 10, pal.leather)
      rect(ctx, ox + 6 + l, by + 7, 1, 10, pal.trim)
      for (const x of [6, 8]) rect(ctx, ox + x + l, by + 5, 1, 3, pal.plume)
      rect(ctx, ox + 5 + l + sw, by + 10, 3, 8, pal.cloth)
    }
    if (look.back === 'tabard') {
      rect(ctx, ox + 7 + l + sw, by + 10, 3, 11, pal.cloth)
      rect(ctx, ox + 7 + l + sw, by + 20, 3, 1, pal.trim)
    }
    if (look.back === 'robe') {
      rect(ctx, ox + 6 + l + sw, by + 10, 5, 12, pal.cloth)
      rect(ctx, ox + 5 + l + sw * 2, by + 18, 5, 4, pal.cloth)
    }
  }
}

function torso(ctx: Ctx, ox: number, by: number, look: Look, p: Pose) {
  const pal = look.pal
  const side = p.view === 'side'
  const back = p.view === 'back'
  const l = side ? p.lean : 0
  const wide = look.torso === 'heavy'
  const x = (side ? 9 : wide ? 6 : 7) + l
  const w = side ? (wide ? 8 : 7) : wide ? 12 : 10
  if (look.torso === 'robe') {
    // Flared robe: shoulders, waist and a wide hem.
    const sx = side ? 8 + l : 6
    const sw = side ? 9 : 12
    const swing = p.view === 'back' ? 0 : p.sway
    rect(ctx, ox + sx, by + 9, sw, 7, pal.armor)
    rect(ctx, ox + sx - 1 + swing, by + 15, sw + 2, 7, pal.armor)
    if (!back) {
      rect(ctx, ox + sx + 1, by + 10, 3, 5, pal.armorHi)
      rect(ctx, ox + sx + (side ? 6 : 8), by + 10, 3, 5, pal.armorLo)
      rect(ctx, ox + (side ? 12 + l : 11), by + 9, 2, 13, pal.trim)
    } else rect(ctx, ox + 11, by + 10, 2, 11, pal.armorLo)
    rect(ctx, ox + sx, by + 14, sw, 2, pal.trim)
    rect(ctx, ox + sx - 1 + swing, by + 21, sw + 2, 1, pal.trim)
    rect(ctx, ox + sx - 1 + swing, by + 15, 1, 6, pal.armorLo)
    return
  }
  rect(ctx, ox + x, by + 9, w, 9, pal.armor)
  if (!back) {
    rect(ctx, ox + x + 1, by + 10, 3, 5, pal.armorHi)
    rect(ctx, ox + x + w - 4, by + 10, 3, 5, pal.armorLo)
  } else rect(ctx, ox + x + 1, by + 10, w - 2, 7, pal.armorLo)
  switch (look.torso) {
    case 'plate':
      if (!back) rect(ctx, ox + (side ? 13 + l : 11), by + 10, 2, 5, pal.trim)
      rect(ctx, ox + x, by + 16, w, 2, pal.leather)
      rect(ctx, ox + (side ? 13 + l : 11), by + 16, 2, 2, pal.trim)
      rect(ctx, ox + (side ? 9 + l : 8), by + 18, side ? 6 : 3, 2, pal.armorLo)
      if (!side) rect(ctx, ox + 13, by + 18, 3, 2, pal.armorLo)
      break
    case 'leather':
      if (!back) {
        line(ctx, ox + x + 1, by + 10, ox + x + w - 2, by + 16, pal.trim, 1)
        line(ctx, ox + x + w - 2, by + 10, ox + x + 1, by + 16, pal.trimLo, 1)
      }
      rect(ctx, ox + x, by + 16, w, 2, pal.leather)
      rect(ctx, ox + x + Math.floor(w / 2) - 1, by + 16, 2, 2, pal.accent)
      rect(ctx, ox + x, by + 18, w, 2, pal.armorLo)
      for (const dx of [0, 3, 6]) if (dx < w) rect(ctx, ox + x + dx, by + 20, 2, 1, pal.armorLo)
      break
    case 'tunic':
      if (!back) rect(ctx, ox + x + Math.floor(w / 2) - 1, by + 9, 2, 4, pal.armorLo)
      rect(ctx, ox + x, by + 15, w, 2, pal.leather)
      rect(ctx, ox + x + Math.floor(w / 2) - 1, by + 15, 2, 2, pal.trim)
      rect(ctx, ox + x, by + 17, w, 3, pal.armor)
      rect(ctx, ox + x, by + 19, w, 1, pal.armorLo)
      line(ctx, ox + x + 1, by + 11, ox + x + w - 2, by + 14, pal.armorLo, 1)
      break
    case 'heavy':
      if (!back) {
        rect(ctx, ox + x + 4, by + 9, w - 8, 12, pal.cloth)
        rect(ctx, ox + x + 4, by + 9, 1, 12, pal.clothLo)
        rect(ctx, ox + x + 4, by + 20, w - 8, 1, pal.trim)
        rect(ctx, ox + x + Math.floor(w / 2) - 1, by + 11, 2, 4, pal.trim)
        rect(ctx, ox + x + Math.floor(w / 2) - 2, by + 12, 4, 1, pal.trim)
      }
      rect(ctx, ox + x, by + 16, w, 2, pal.leather)
      rect(ctx, ox + x, by + 18, w, 2, pal.armorLo)
      break
  }
}

function shoulders(ctx: Ctx, ox: number, by: number, look: Look, p: Pose) {
  if (look.shoulders === 0) return
  const pal = look.pal
  const big = look.shoulders === 2
  const hi = isMetal(look) ? pal.metalHi : pal.armorHi
  const mid = isMetal(look) ? pal.metal : pal.armor
  const lo = isMetal(look) ? pal.metalLo : pal.armorLo
  const size = big ? 5 : 4
  const xs = p.view === 'side' ? [10 + p.lean - (big ? 1 : 0)] : big ? [2, 17] : [4, 16]
  for (const x of xs) {
    rect(ctx, ox + x, by + (big ? 8 : 9), size, size, mid)
    rect(ctx, ox + x, by + (big ? 8 : 9), size, 1, hi)
    rect(ctx, ox + x, by + (big ? 8 : 9) + size - 1, size, 1, lo)
    if (big) rect(ctx, ox + x + 2, by + 10, 1, 2, pal.trim)
  }
}

function arms(ctx: Ctx, ox: number, by: number, look: Look, p: Pose) {
  const pal = look.pal
  const h = handsFor(look.weapon, p.view, p.arm)
  const sleeve = look.torso === 'robe' ? pal.armor : pal.armorLo
  const glove = isMetal(look) ? pal.metalLo : look.torso === 'leather' ? pal.armorLo : pal.skin
  if (p.view === 'side') {
    rect(ctx, ox + 9 + p.lean, by + 12, 2, 5, sleeve)
    const [hx, hy] = h.m
    line(ctx, ox + 13 + p.lean, by + 11, ox + hx + p.lean, by + hy, sleeve, 2)
    rect(ctx, ox + hx + p.lean - 1, by + hy - 1, 2, 2, glove)
    if (h.o && look.weapon === 'bow') line(ctx, ox + 12 + p.lean, by + 11, ox + h.o[0] + p.lean, by + h.o[1], sleeve, 2)
    return
  }
  const mine = p.view === 'front' ? 18 : 5
  const other = p.view === 'front' ? 5 : 18
  const [hx, hy] = h.m
  if (look.weapon === 'bow') {
    // The bow arm reaches out; the other hand pulls the string when drawn.
    line(ctx, ox + other, by + 12, ox + hx, by + hy, sleeve, 2)
    rect(ctx, ox + hx - 1, by + hy - 1, 2, 2, glove)
    if (h.o) line(ctx, ox + mine, by + 12, ox + h.o[0], by + h.o[1], sleeve, 2)
    else rect(ctx, ox + mine, by + 13, 2, 5, sleeve)
    return
  }
  line(ctx, ox + mine, by + 12, ox + hx, by + hy, sleeve, 2)
  rect(ctx, ox + hx - 1, by + hy - 1, 2, 2, glove)
  if (h.o) {
    line(ctx, ox + other, by + 12, ox + h.o[0], by + h.o[1], sleeve, 2)
    rect(ctx, ox + h.o[0] - 1, by + h.o[1] - 1, 2, 2, glove)
  } else if (!look.shield) {
    rect(ctx, ox + other, by + 13, 2, 5, sleeve)
    rect(ctx, ox + other, by + 17, 2, 2, glove)
  } else {
    rect(ctx, ox + other, by + 13, 2, 5, sleeve)
  }
}

function head(ctx: Ctx, ox: number, by: number, look: Look, p: Pose) {
  const pal = look.pal
  const v = p.view
  const side = v === 'side'
  const l = side ? p.lean : 0
  const hx = (side ? 9 : 8) + l
  switch (look.head) {
    case 'helm': {
      rect(ctx, ox + hx, by + 2, 8, 8, pal.metal)
      rect(ctx, ox + hx, by + 2, 8, 1, pal.metalHi)
      if (v === 'front') {
        rect(ctx, ox + 8, by + 3, 1, 6, pal.metalHi)
        rect(ctx, ox + 15, by + 3, 1, 6, pal.metalLo)
        rect(ctx, ox + 9, by + 6, 6, 2, pal.visor)
        rect(ctx, ox + 10, by + 6, 1, 1, pal.glint)
        rect(ctx, ox + 13, by + 6, 1, 1, pal.glint)
        rect(ctx, ox + 9, by + 9, 6, 1, pal.metalLo)
        rect(ctx, ox + 11, by, 2, 3, pal.plume)
        rect(ctx, ox + 10, by + 1, 1, 2, pal.plumeLo)
        rect(ctx, ox + 13, by + 1, 1, 2, pal.plumeLo)
      } else if (v === 'back') {
        rect(ctx, ox + 11, by + 2, 2, 7, pal.metalHi)
        rect(ctx, ox + 8, by + 3, 1, 6, pal.metalLo)
        rect(ctx, ox + 15, by + 3, 1, 6, pal.metalLo)
        rect(ctx, ox + 9, by + 9, 6, 1, pal.metalLo)
        rect(ctx, ox + 11, by, 2, 3, pal.plume)
        rect(ctx, ox + 11, by + 3, 2, 5, pal.plumeLo)
      } else {
        rect(ctx, ox + 14 + l, by + 3, 2, 1, pal.metalHi)
        rect(ctx, ox + 9 + l, by + 3, 2, 6, pal.metalLo)
        rect(ctx, ox + 14 + l, by + 6, 3, 2, pal.visor)
        rect(ctx, ox + 15 + l, by + 6, 1, 1, pal.glint)
        rect(ctx, ox + 11 + l, by, 2, 3, pal.plume)
        rect(ctx, ox + 7 + l, by + 1, 5, 2, pal.plume)
        rect(ctx, ox + 4 + l + p.sway, by + 2, 4, 2, pal.plumeLo)
      }
      break
    }
    case 'greathelm': {
      rect(ctx, ox + hx - (side ? 0 : 1), by + 1, side ? 9 : 10, 10, pal.metal)
      rect(ctx, ox + hx - (side ? 0 : 1), by + 1, side ? 9 : 10, 1, pal.metalHi)
      rect(ctx, ox + hx - (side ? 0 : 1), by + 10, side ? 9 : 10, 1, pal.metalLo)
      if (v === 'front') {
        rect(ctx, ox + 8, by + 5, 8, 2, pal.visor)
        rect(ctx, ox + 11, by + 5, 2, 5, pal.visor)
        rect(ctx, ox + 9, by + 5, 1, 1, pal.glint)
        rect(ctx, ox + 14, by + 5, 1, 1, pal.glint)
        rect(ctx, ox + 7, by + 2, 1, 7, pal.metalHi)
        rect(ctx, ox + 16, by + 2, 1, 7, pal.metalLo)
      } else if (v === 'back') {
        rect(ctx, ox + 11, by + 1, 2, 9, pal.metalHi)
        rect(ctx, ox + 7, by + 2, 1, 7, pal.metalLo)
        rect(ctx, ox + 16, by + 2, 1, 7, pal.metalLo)
      } else {
        rect(ctx, ox + 14 + l, by + 5, 4, 2, pal.visor)
        rect(ctx, ox + 16 + l, by + 5, 1, 1, pal.glint)
        rect(ctx, ox + 9 + l, by + 2, 2, 7, pal.metalLo)
      }
      rect(ctx, ox + 10 + l, by - 1, 4, 2, pal.plume)
      rect(ctx, ox + 11 + l, by - 2, 2, 1, pal.plume)
      if (side) rect(ctx, ox + 6 + l + p.sway, by, 4, 3, pal.plumeLo)
      break
    }
    case 'hood':
    case 'cowl': {
      const faceShown = look.head === 'cowl'
      rect(ctx, ox + hx, by + 2, 8, 9, pal.cloth)
      rect(ctx, ox + hx + 1, by + 1, 6, 1, pal.cloth)
      rect(ctx, ox + hx, by + 2, 1, 8, pal.clothHi)
      if (v === 'front') {
        rect(ctx, ox + 11, by - 1, 2, 3, pal.cloth)
        if (faceShown) {
          rect(ctx, ox + 10, by + 4, 4, 6, pal.skin)
          rect(ctx, ox + 10, by + 4, 4, 1, pal.skinLo)
          rect(ctx, ox + 10, by + 6, 1, 1, pal.visor)
          rect(ctx, ox + 13, by + 6, 1, 1, pal.visor)
          rect(ctx, ox + 11, by + 8, 2, 1, pal.skinLo)
        } else {
          rect(ctx, ox + 10, by + 4, 4, 4, pal.visor)
          rect(ctx, ox + 10, by + 5, 1, 1, pal.glint)
          rect(ctx, ox + 13, by + 5, 1, 1, pal.glint)
          rect(ctx, ox + 9, by + 8, 6, 3, pal.plume)
          rect(ctx, ox + 9, by + 8, 6, 1, pal.plumeLo)
        }
      } else if (v === 'back') {
        rect(ctx, ox + 11, by - 1, 2, 3, pal.cloth)
        rect(ctx, ox + 11, by + 2, 2, 8, pal.clothLo)
        rect(ctx, ox + 15, by + 2, 1, 8, pal.clothLo)
      } else {
        rect(ctx, ox + 11 + l, by - 1, 3, 2, pal.cloth)
        if (faceShown) {
          rect(ctx, ox + 14 + l, by + 4, 3, 6, pal.skin)
          rect(ctx, ox + 16 + l, by + 6, 1, 1, pal.visor)
          rect(ctx, ox + 17 + l, by + 7, 1, 1, pal.skin)
        } else {
          rect(ctx, ox + 14 + l, by + 4, 3, 3, pal.visor)
          rect(ctx, ox + 15 + l, by + 5, 1, 1, pal.glint)
          rect(ctx, ox + 13 + l, by + 8, 4, 3, pal.plume)
        }
        rect(ctx, ox + 5 + l + p.sway, by + 3, 5, 5, pal.clothLo)
        rect(ctx, ox + 4 + l + p.sway * 2, by + 6, 3, 4, pal.cloth)
      }
      break
    }
    case 'hat': {
      const spans: [number, number, number][] = [[-3, 11, 12], [-2, 10, 13], [-1, 10, 13], [0, 9, 14], [1, 9, 14], [2, 8, 15], [3, 8, 15]]
      const shift = side ? l - 1 : 0
      for (const [y, a, b] of spans) rect(ctx, ox + a + shift, by + y, b - a + 1, 1, pal.cloth)
      rect(ctx, ox + 8 + shift, by + 3, 8, 1, pal.trim)
      rect(ctx, ox + 11 + shift - (side ? 0 : 0), by - 3, 2, 1, pal.clothHi)
      rect(ctx, ox + 5 + shift, by + 4, 14, 2, pal.cloth)
      rect(ctx, ox + 5 + shift, by + 4, 14, 1, pal.clothHi)
      if (v === 'front') {
        rect(ctx, ox + 9, by + 6, 6, 4, pal.skin)
        rect(ctx, ox + 10, by + 7, 1, 1, pal.glint)
        rect(ctx, ox + 13, by + 7, 1, 1, pal.glint)
        rect(ctx, ox + 9, by + 9, 6, 3, '#dfe2ea')
        rect(ctx, ox + 11, by + 12, 2, 2, '#c6cad6')
      } else if (v === 'back') {
        rect(ctx, ox + 9, by + 6, 6, 5, '#dfe2ea')
        rect(ctx, ox + 11, by + 6, 2, 5, '#c6cad6')
      } else {
        rect(ctx, ox + 13 + l, by + 6, 3, 4, pal.skin)
        rect(ctx, ox + 15 + l, by + 7, 1, 1, pal.glint)
        rect(ctx, ox + 12 + l, by + 9, 4, 3, '#dfe2ea')
        rect(ctx, ox + 9 + l, by + 6, 3, 4, '#dfe2ea')
      }
      break
    }
  }
}

export function drawHeroBody(ctx: Ctx, ox: number, oy: number, look: Look, p: Pose) {
  const by = oy + p.bob + p.crouch
  const isBack = p.view === 'back'
  // Bows and daggers are drawn with the arms; the rest after the body.
  legs(ctx, ox, oy, look, p)
  if (isBack && look.weapon !== 'bow' && p.arm !== 'rest') drawWeapon(ctx, ox, by, look, p)
  if (!isBack) backPiece(ctx, ox, by, look, p)
  if (look.shield && p.view !== 'front') drawShield(ctx, ox, by, look, p)
  torso(ctx, ox, by, look, p)
  // Seen from behind, the cape, cloak or quiver hangs over the torso.
  if (isBack) backPiece(ctx, ox, by, look, p)
  shoulders(ctx, ox, by, look, p)
  arms(ctx, ox, by, look, p)
  head(ctx, ox, by, look, p)
  if (look.shield && p.view === 'front') drawShield(ctx, ox, by, look, p)
  if (!(isBack && look.weapon !== 'bow' && p.arm !== 'rest')) drawWeapon(ctx, ox, by, look, p)
  drawSkillFx(ctx, ox, by, look, p)
}
