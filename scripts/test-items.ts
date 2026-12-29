/**
 * Stage 1 tests: item artwork, item data, equipment slots, stamina draughts, the Dev Armory and
 * Forgotten Forest compatibility. Run with: bun run test:items (also part of bun run test:game)
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, existsSync } from 'node:fs'
import { createCanvas } from '@napi-rs/canvas'
import type { Profile } from '../src/game/types'

const memory = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
  },
})

const { ITEMS, getItem, STARTER_EQUIPMENT } = await import('../src/game/data/items')
const { DEV_ITEMS } = await import('../src/game/data/devItems')
const { MONSTERS } = await import('../src/game/data/monsters')
const { getRift } = await import('../src/game/data/rifts')
const { generateRiftMap } = await import('../src/game/systems/map')
const { rollBossRewards } = await import('../src/game/systems/boss')
const { createRng } = await import('../src/game/systems/rng')
const { computeStats } = await import('../src/game/systems/character')
const { leadHero } = await import('../src/game/systems/heroes')
const { ITEM_ART_IDS, ITEM_CELL, drawItem, hasItemArt } = await import('../src/game/phaser/art/items')
const { RAMPS } = await import('../src/game/phaser/art/items/kit')
const { OUTLINE } = await import('../src/game/phaser/art/draw')
const { statRows, typeLine, itemTags } = await import('../src/game/systems/itemView')
const { RARITY_HEX, RARITY_LABEL } = await import('../src/components/ui/rarity')
const { SLOT_LAYOUT } = await import('../src/components/ui/ItemSlot')

// Fingerprint of the Forgotten Forest monster stats and loot tables, taken before Stage 1.
const PINNED_MONSTER_HASH = 'a9552c3d4ebe22214cdb7b9a4d2e0ce5b0e8791e'

let passed = 0
const test = async (name: string, fn: () => void | Promise<void>) => {
  try {
    await fn()
    passed++
    console.log(`  ok   ${name}`)
  } catch (e) {
    console.error(`  FAIL ${name}\n       ${(e as Error).message}`)
    process.exitCode = 1
  }
}

type Store = typeof import('../src/game/state/store')
let n = 0
async function freshStore(seed?: Profile | Record<string, unknown>): Promise<Store> {
  memory.clear()
  if (seed) memory.set('rift-runners:profile:v2', JSON.stringify(seed))
  const specifier = `../src/game/state/store.ts?items${++n}`
  return (await import(specifier)) as Store
}

// ---------------------------------------------------------------- pixels
const sheet = createCanvas(ITEM_CELL * ITEM_ART_IDS.length, ITEM_CELL)
const sctx = sheet.getContext('2d') as unknown as CanvasRenderingContext2D
ITEM_ART_IDS.forEach((id, i) => drawItem(sctx, i * ITEM_CELL, id))
const pixels = (id: string) => {
  const i = ITEM_ART_IDS.indexOf(id)
  return sctx.getImageData(i * ITEM_CELL, 0, ITEM_CELL, ITEM_CELL).data
}
const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`
const PALETTE = new Set<string>([OUTLINE, ...Object.values(RAMPS).flat()].map((c) => c.toLowerCase()))

console.log('Item artwork')
await test('every item has its own artwork, and there is no art for unknown items', () => {
  for (const item of ITEMS) assert.ok(hasItemArt(item.id), `${item.id} has no art`)
  for (const id of ITEM_ART_IDS) assert.ok(ITEMS.some((i) => i.id === id), `art for unknown item ${id}`)
  assert.equal(ITEM_ART_IDS.length, ITEMS.length)
  assert.equal(ITEMS.length, 54) // 20 core + 26 Dev Armory + 8 seasonal materials
})
await test('every sprite is a real drawing: opaque pixels, an outline, and nothing clipped at the cell edge', () => {
  const clipped: string[] = []
  for (const id of ITEM_ART_IDS) {
    const d = pixels(id)
    let opaque = 0
    let outline = 0
    for (let y = 0; y < ITEM_CELL; y++) {
      for (let x = 0; x < ITEM_CELL; x++) {
        const o = (y * ITEM_CELL + x) * 4
        if (d[o + 3] === 0) continue
        assert.equal(d[o + 3], 255, `${id}: semi-transparent pixel at ${x},${y}`)
        opaque++
        const c = hex(d[o], d[o + 1], d[o + 2])
        if (c === OUTLINE) outline++
        else {
          const onEdge = x === 0 || y === 0 || x === ITEM_CELL - 1 || y === ITEM_CELL - 1
          if (onEdge) clipped.push(`${id}@${x},${y}`)
        }
      }
    }
    assert.ok(opaque >= 40, `${id}: only ${opaque} pixels`)
    assert.ok(opaque <= 215, `${id}: ${opaque} pixels is too dense for a 16x16 icon`)
    assert.ok(outline >= 14, `${id}: missing outline (${outline})`)
  }
  assert.deepEqual(clipped, [], `art pixels on the cell edge would lose their outline: ${clipped.join(' ')}`)
})
await test('every sprite uses only the shared palette (consistent colours and shading)', () => {
  for (const id of ITEM_ART_IDS) {
    const d = pixels(id)
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] === 0) continue
      const c = hex(d[i], d[i + 1], d[i + 2])
      assert.ok(PALETTE.has(c), `${id}: colour ${c} is not in the palette`)
    }
  }
})
await test('no two items share the same pixels', () => {
  const seen = new Map<string, string>()
  for (const id of ITEM_ART_IDS) {
    const hash = createHash('sha1').update(Buffer.from(pixels(id))).digest('hex')
    assert.ok(!seen.has(hash), `${id} is identical to ${seen.get(hash)}`)
    seen.set(hash, id)
  }
})
await test('weapons point the same way: every weapon sprite has art in its upper half and its lower half', () => {
  for (const item of ITEMS.filter((i) => i.slot === 'weapon')) {
    const d = pixels(item.id)
    let top = 0
    let bottom = 0
    for (let y = 0; y < ITEM_CELL; y++) {
      for (let x = 0; x < ITEM_CELL; x++) {
        if (!d[(y * ITEM_CELL + x) * 4 + 3]) continue
        if (y < ITEM_CELL / 2) top++
        else bottom++
      }
    }
    assert.ok(top > 8 && bottom > 8, `${item.id} is lopsided (${top}/${bottom})`)
  }
})

console.log('Rarity and layout')
await test('all five rarities have a distinct colour and a label', () => {
  const rarities = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const
  assert.equal(new Set(rarities.map((r) => RARITY_HEX[r])).size, 5)
  for (const r of rarities) assert.ok(RARITY_LABEL[r])
  const used = new Set(ITEMS.map((i) => i.rarity))
  for (const r of rarities) assert.ok(used.has(r), `no item of rarity ${r}`)
})
await test('the quantity badge only overlaps the transparent margin of the art, never the drawing', () => {
  const spriteBottom = (SLOT_LAYOUT.slot - SLOT_LAYOUT.sprite) / 2 + SLOT_LAYOUT.sprite
  const badgeTop = SLOT_LAYOUT.slot + SLOT_LAYOUT.badgeOverhang - SLOT_LAYOUT.badgeHeight
  const overlapY = Math.max(0, spriteBottom - badgeTop)
  assert.ok(overlapY <= SLOT_LAYOUT.artMargin, `badge covers ${overlapY}px of sprite, margin is ${SLOT_LAYOUT.artMargin}px`)
  assert.equal(SLOT_LAYOUT.sprite % ITEM_CELL, 0, 'sprite size must be a whole multiple of the art cell for crisp pixels')
  assert.equal(SLOT_LAYOUT.sprite / ITEM_CELL, SLOT_LAYOUT.artMargin, 'artMargin is one art pixel at the slot scale')
})

console.log('Item data')
await test('every item has a source, a type line and valid stats; no item uses a glyph or emoji icon', () => {
  const emoji = /\p{Extended_Pictographic}/u
  for (const item of ITEMS) {
    assert.ok(item.source.length > 8, `${item.id} has no source`)
    assert.ok(typeLine(item).length > 3)
    assert.ok(!emoji.test(item.name + item.description + item.source), `${item.id} contains an emoji`)
    assert.ok(!('glyph' in item), `${item.id} still has a glyph`)
    if (item.kind === 'equipment') assert.ok(item.slot, `${item.id} is equipment without a slot`)
  }
  const types = readFileSync(new URL('../src/game/types.ts', import.meta.url), 'utf8')
  assert.ok(!/ItemGlyph|glyph/.test(types), 'types still mention glyphs')
})
await test('the item components draw pixel art, not font or vector icons', () => {
  const root = new URL('../src/components/', import.meta.url)
  assert.ok(!existsSync(new URL('ui/ItemIcon.tsx', root)), 'ItemIcon should be deleted')
  for (const file of ['ui/ItemSlot.tsx', 'ui/ItemSprite.tsx', 'game/DevArmory.tsx']) {
    const src = readFileSync(new URL(file, root), 'utf8')
    assert.ok(!/lucide-react/.test(src), `${file} imports an icon library`)
    assert.ok(!/\p{Extended_Pictographic}/u.test(src), `${file} contains an emoji`)
  }
})
await test('new Stage 1 items are Dev Armory only; the starter kit and loot tables only use original items', () => {
  assert.equal(DEV_ITEMS.length, 26)
  for (const item of DEV_ITEMS) assert.equal(item.devOnly, true, item.id)
  const dev = new Set(DEV_ITEMS.map((i) => i.id))
  for (const m of MONSTERS) for (const l of m.loot) assert.ok(!dev.has(l.itemId), `${m.id} drops dev item ${l.itemId}`)
  for (const r of rollBossRewards(createRng(1))) assert.ok(!dev.has(r.itemId))
  const rift = getRift('forgotten-forest')
  for (const seed of [1, 7, 4242, 99]) {
    for (const g of generateRiftMap(rift, seed).groundLoot) assert.ok(!dev.has(g.itemId), `ground loot has dev item ${g.itemId}`)
  }
  for (const id of Object.values(STARTER_EQUIPMENT)) assert.ok(!dev.has(id))
})
await test('Forgotten Forest monster stats and loot tables are unchanged', () => {
  const fingerprint = createHash('sha1')
    .update(JSON.stringify(MONSTERS.map((m) => [m.id, m.maxHp, m.attack, m.defense, m.speed, m.xp, m.loot])))
    .digest('hex')
  assert.equal(fingerprint, PINNED_MONSTER_HASH)
})
await test('existing items keep their original stats', () => {
  assert.deepEqual(getItem('rusted-longsword').stats, { attack: 3 })
  assert.deepEqual(getItem('riftforged-blade').stats, { attack: 8, critChance: 0.04 })
  assert.deepEqual(getItem('treantbark-armor').stats, { defense: 7, maxHp: 45, speed: -4 })
  assert.equal(getItem('healing-draught').heal, 45)
  assert.equal(getItem('emberheart-ring').rarity, 'legendary')
})
await test('stat rows compare an item against the equipped one in the same slot', () => {
  const rows = statRows(getItem('riftforged-blade'), 'rusted-longsword')
  assert.equal(rows.find((r) => r.key === 'attack')?.delta, 5)
  assert.equal(rows.find((r) => r.key === 'critChance')?.delta, 0.04)
  assert.ok(statRows(getItem('riftforged-blade'), 'riftforged-blade').every((r) => r.delta === undefined))
  assert.ok(statRows(getItem('iron-kite-shield')).every((r) => r.delta === undefined))
  assert.ok(itemTags(getItem('hatchet')).includes('Dev Armory'))
  assert.ok(itemTags(getItem('treant-heartwood')).includes('Boss exclusive'))
})

console.log('Equipment, Dev Armory and stamina draughts')
const baseProfile = (await freshStore()).getState().profile

await test('an old save without an off-hand slot loads unchanged', async () => {
  // A genuine pre-Stage-3 save: one `hunter`, one `equipment`, no off-hand key.
  const lead = leadHero(baseProfile)
  const old = { hunter: { classId: 'warrior', level: lead.level, xp: lead.xp }, stash: baseProfile.stash, equipment: { ...lead.equipment }, stats: baseProfile.stats, pending: [], processedExpeditions: [] }
  delete (old.equipment as Record<string, string>).offhand
  memory.clear()
  memory.set('rift-runners:profile:v1', JSON.stringify(old))
  const store = (await import(`../src/game/state/store.ts?items-old${++n}`)) as Store
  assert.deepEqual(leadHero(store.getState().profile).equipment, old.equipment)
  assert.deepEqual(store.getState().profile.stash, old.stash)
  assert.equal(leadHero(store.getState().profile).level, old.hunter.level)
})
await test('Dev Armory grants only dev items, never during a run, never into a full stash', async () => {
  const store = await freshStore()
  const { gameActions, getState } = store
  assert.equal(gameActions.grantDevItem('rusted-longsword', 1), false, 'a normal item cannot be granted')
  assert.equal(gameActions.grantDevItem('oak-buckler', 1), true)
  assert.equal(getState().profile.stash.find((s) => s.itemId === 'oak-buckler')?.qty, 1)
  gameActions.startRun(5)
  assert.equal(gameActions.grantDevItem('hatchet', 1), false, 'locked during a run')
  gameActions.endRun('dead')
  gameActions.closeRun()
  const full = JSON.parse(JSON.stringify(baseProfile)) as Profile
  full.stash = Array.from({ length: 80 }, () => ({ itemId: 'iron-cap', qty: 1 }))
  const fullStore = await freshStore(full)
  assert.equal(fullStore.gameActions.grantDevItem('hatchet', 1), false)
  assert.equal(fullStore.getState().profile.stash.length, 80)
})
await test('shields use the off-hand slot: equip, swap, unequip, and stats count', async () => {
  const store = await freshStore()
  const { gameActions, getState } = store
  gameActions.grantDevItem('oak-buckler', 1)
  gameActions.grantDevItem('iron-kite-shield', 1)
  const before = computeStats(leadHero(getState().profile), leadHero(getState().profile).equipment)
  assert.equal(gameActions.equip('oak-buckler'), true)
  assert.equal(leadHero(getState().profile).equipment.offhand, 'oak-buckler')
  let stats = computeStats(leadHero(getState().profile), leadHero(getState().profile).equipment)
  assert.equal(stats.defense, before.defense + 1)
  assert.equal(stats.maxHp, before.maxHp + 4)
  assert.equal(gameActions.equip('iron-kite-shield'), true)
  assert.equal(leadHero(getState().profile).equipment.offhand, 'iron-kite-shield')
  assert.ok(getState().profile.stash.some((s) => s.itemId === 'oak-buckler'), 'swapped shield returns to the stash')
  stats = computeStats(leadHero(getState().profile), leadHero(getState().profile).equipment)
  assert.equal(stats.defense, before.defense + 3)
  assert.equal(gameActions.unequip('offhand'), true)
  assert.equal(leadHero(getState().profile).equipment.offhand, undefined)
  assert.equal(leadHero(getState().profile).equipment.weapon, STARTER_EQUIPMENT.weapon, 'other slots untouched')
})
await test('equipping dev gear never changes what is saved for the Warrior hunter or XP', async () => {
  const store = await freshStore()
  const { gameActions, getState } = store
  const progress = () => {
    const h = leadHero(getState().profile)
    return JSON.stringify({ classId: h.classId, level: h.level, xp: h.xp })
  }
  const hunter = progress()
  gameActions.grantDevItem('plate-cuirass', 1)
  gameActions.equip('plate-cuirass')
  assert.equal(progress(), hunter)
  const saved = JSON.parse(memory.get('rift-runners:profile:v2') ?? 'null') as Profile
  assert.equal(saved.heroes[0].equipment.armor, 'plate-cuirass')
})
await test('a stamina draught restores stamina and uses exactly one item, loot before carried supplies', async () => {
  const store = await freshStore()
  const { gameActions, getState } = store
  assert.equal(gameActions.consumeStamina(), 0, 'nothing to drink outside a run')
  gameActions.startRun(11)
  assert.equal(gameActions.consumeStamina(), 0, 'no stamina draughts yet')
  gameActions.pickUp('stamina-draught', 2)
  gameActions.pickUp('greater-stamina-draught', 1)
  assert.equal(gameActions.consumeStamina(), 60, 'cheapest first')
  assert.equal(getState().run.backpack.find((s) => s.itemId === 'stamina-draught')?.qty, 1)
  assert.equal(gameActions.consumeStamina(), 60)
  assert.equal(gameActions.consumeStamina(), 120)
  assert.equal(gameActions.consumeStamina(), 0)
  assert.equal(getState().run.backpack.filter((s) => s.itemId.includes('stamina')).length, 0)
  assert.equal(gameActions.consumeHealing() > 0, true, 'healing draughts are unaffected')
  gameActions.endRun('dead')
})
await test('healing draughts still use exactly one item and respect carried supplies', async () => {
  const store = await freshStore()
  const { gameActions, getState } = store
  gameActions.startRun(12)
  const carried = getState().run.carried.find((s) => s.itemId === 'healing-draught')?.qty ?? 0
  assert.equal(carried, 3)
  assert.equal(gameActions.consumeHealing(), 45)
  assert.equal(getState().run.carried.find((s) => s.itemId === 'healing-draught')?.qty, 2)
  gameActions.endRun('dead')
  const back = getState().profile.stash.find((s) => s.itemId === 'healing-draught')?.qty ?? 0
  assert.equal(back, 2, 'unused draughts return; the drunk one is spent')
})
await test('extraction still banks new-style items exactly once and keeps equipment', async () => {
  const store = await freshStore()
  const { gameActions, getState } = store
  gameActions.startRun(13)
  gameActions.pickUp('treant-heartwood', 2)
  gameActions.pickUp('wolf-fang', 3)
  gameActions.endRun('extracted')
  gameActions.endRun('extracted')
  const stash = getState().profile.stash
  assert.equal(stash.find((s) => s.itemId === 'treant-heartwood')?.qty, 2)
  assert.equal(stash.find((s) => s.itemId === 'wolf-fang')?.qty, 3)
  assert.deepEqual(leadHero(getState().profile).equipment, STARTER_EQUIPMENT)
})

console.log(`\n${passed} tests passed${process.exitCode ? ', some FAILED' : ''}`)
