/**
 * Game rule tests (no browser, no Phaser). Run with: bun run test:game
 * Covers the Forgotten Forest map, Ancient Treant rules, one-time boss rewards,
 * extraction rules, death penalties and save persistence.
 */
import assert from 'node:assert/strict'
import type { Profile } from '../src/game/types'

// The store reads localStorage at import time, so provide an in-memory one first.
const memory = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
  },
})

const { getRift } = await import('../src/game/data/rifts')
const { getMonster } = await import('../src/game/data/monsters')
const { getItem } = await import('../src/game/data/items')
const { generateRiftMap, TILE } = await import('../src/game/systems/map')
const boss = await import('../src/game/systems/boss')
const { createRng } = await import('../src/game/systems/rng')
const { tickExtraction, initialExtraction, EXTRACTION_HOLD_MS } = await import('../src/game/systems/extraction')
const { applyXp } = await import('../src/game/systems/progression')
const { leadHero } = await import('../src/game/systems/heroes')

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

const rift = getRift('forgotten-forest')
const map = generateRiftMap(rift, 4242)
const tileOf = (p: { x: number; y: number }) => ({ x: Math.floor(p.x / TILE), y: Math.floor(p.y / TILE) })

function reachable(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
  const seen = new Set<number>()
  const queue = [from.y * map.width + from.x]
  seen.add(queue[0])
  const goal = to.y * map.width + to.x
  while (queue.length) {
    const cur = queue.shift() as number
    if (cur === goal) return true
    const x = cur % map.width
    const y = Math.floor(cur / map.width)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx
      const ny = y + dy
      const i = ny * map.width + nx
      if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height || seen.has(i) || map.solid[i]) continue
      seen.add(i)
      queue.push(i)
    }
  }
  return false
}

console.log('Forgotten Forest map')
await test('first Rift is named Forgotten Forest and has a boss', () => {
  assert.equal(rift.name, 'Forgotten Forest')
  assert.equal(rift.bossId, 'ancient-treant')
  assert.ok(map.boss)
})
await test('map is large (at least 70x50 tiles)', () => {
  assert.ok(map.width >= 70 && map.height >= 50)
})
await test('boss arena is central and the portal is far from it', () => {
  assert.ok(map.boss)
  const d = Math.hypot(map.extraction.x - map.boss.x, map.extraction.y - map.boss.y) / TILE
  assert.ok(d > 25, `portal only ${d.toFixed(1)} tiles from arena`)
  assert.ok(Math.abs(map.boss.x - map.pixelWidth / 2) < TILE * 2)
})
await test('has distinct areas, landmarks and several monster spawn zones', () => {
  assert.ok(map.zones.length >= 8, `zones ${map.zones.length}`)
  assert.ok(map.landmarks.length >= 6)
  assert.ok(map.spawnZones.length >= 5)
  assert.ok(map.monsters.length >= 24, `monsters ${map.monsters.length}`)
  for (const name of ['Sunken Bog', 'Moonlit Grove', 'Goblin Camp', 'The Hollow Heart', 'Whispering Glade']) {
    assert.ok(map.zones.some((z) => z.name === name), `missing zone ${name}`)
  }
})
await test('start, arena centre and portal are all reachable on foot', () => {
  assert.ok(map.boss)
  assert.ok(reachable(tileOf(map.playerStart), tileOf(map.boss)), 'arena unreachable')
  assert.ok(reachable(tileOf(map.playerStart), tileOf(map.extraction)), 'portal unreachable')
})
await test('arena walls block line of sight, open ground does not', () => {
  assert.ok(map.boss)
  const { arena } = map.boss
  const wall = map.ruins.find((r) => (r.kind === 'wall' || r.kind === 'wall-broken') && Math.abs(Math.hypot(r.x - arena.x, r.y - arena.y) - 8 * TILE) < TILE * 1.5)
  assert.ok(wall, 'no arena wall found')
  const outside = { x: arena.x + (wall.x - arena.x) * 1.5, y: arena.y + (wall.y - arena.y) * 1.5 }
  assert.equal(boss.hasLineOfSight(map.solid, map.width, TILE, arena.x, arena.y, outside.x, outside.y), false)
  assert.equal(boss.hasLineOfSight(map.solid, map.width, TILE, arena.x - 60, arena.y, arena.x + 60, arena.y), true)
})
await test('map generation is deterministic per seed', () => {
  const again = generateRiftMap(rift, 4242)
  assert.deepEqual(again.monsters, map.monsters)
  assert.deepEqual(again.extraction, map.extraction)
})

console.log('Ancient Treant rules')
const treant = getMonster('ancient-treant')
await test('boss definition: large, boss-flagged, rewards not from a normal loot roll', () => {
  assert.ok(treant.boss)
  assert.ok(treant.maxHp >= 400 && treant.size >= 30)
  assert.equal(treant.loot.length, 0)
})
await test('phase 2 starts at or below 50% health', () => {
  assert.equal(boss.bossPhase(treant.maxHp, treant.maxHp, 0.5), 1)
  assert.equal(boss.bossPhase(treant.maxHp * 0.51, treant.maxHp, 0.5), 1)
  assert.equal(boss.bossPhase(treant.maxHp * 0.5, treant.maxHp, 0.5), 2)
})
await test('every attack telegraphs for at least 700ms and leaves a recovery window', () => {
  for (const spec of Object.values(boss.BOSS_ATTACKS)) {
    for (const phase of [1, 2] as const) {
      assert.ok(spec.telegraphMs[phase] >= boss.MIN_TELEGRAPH_MS, `${spec.label} p${phase}`)
      assert.ok(spec.recoveryMs[phase] >= 600)
    }
  }
})
await test('phase 1 never uses ground slam; phase 2 can', () => {
  const rng = createRng(1)
  const seen1 = new Set<string>()
  const seen2 = new Set<string>()
  for (let i = 0; i < 400; i++) {
    const d = 60 + (i % 5) * 40
    const a1 = boss.chooseAttack(1, d, null, 0, rng)
    const a2 = boss.chooseAttack(2, d, null, 0, rng)
    if (a1) seen1.add(a1)
    if (a2) seen2.add(a2)
  }
  assert.ok(!seen1.has('slam'))
  assert.ok(seen1.has('swing') && seen1.has('root-strike'))
  assert.ok(seen2.has('slam'))
})
await test('boss does not attack a player who is far out of range, and never repeats one attack more than twice', () => {
  const rng = createRng(2)
  assert.equal(boss.chooseAttack(1, 900, null, 0, rng), null)
  for (let i = 0; i < 100; i++) assert.notEqual(boss.chooseAttack(1, 100, 'swing', 2, rng), 'swing')
})
await test('attack geometry: swing cone, root and slam circles', () => {
  assert.equal(boss.swingHit(0, 0, 0, 100, 0), true)
  assert.equal(boss.swingHit(0, 0, 0, -100, 0), false)
  assert.equal(boss.swingHit(0, 0, 0, 200, 0), false)
  assert.equal(boss.circleHit(10, 10, 0, 0, boss.BOSS_GEOMETRY.rootRadius), true)
  assert.equal(boss.circleHit(200, 0, 0, 0, boss.BOSS_GEOMETRY.slamRadius), false)
})
await test('phase 2 fires three root strikes, all inside the arena', () => {
  const arena = { x: 500, y: 500, r: 250 }
  const t1 = boss.rootTargets({ x: 500, y: 500 }, 1, arena, createRng(3))
  const t2 = boss.rootTargets({ x: 700, y: 500 }, 2, arena, createRng(3))
  assert.equal(t1.length, 1)
  assert.equal(t2.length, 3)
  for (const t of t2) assert.ok(boss.inArena(t.x, t.y, arena))
})
await test('boss is clamped inside the arena', () => {
  const arena = { x: 0, y: 0, r: 200 }
  const p = boss.clampToArena(900, 0, arena, 56)
  assert.ok(Math.hypot(p.x, p.y) <= 200 - 56 + 0.001)
})
await test('boss damage scales from the attack stat', () => {
  assert.equal(boss.bossDamage(24, 'swing'), 24)
  assert.equal(boss.bossDamage(24, 'slam'), 30)
  assert.equal(boss.bossDamage(24, 'root-strike'), 18)
})

console.log('Rewards, extraction and saves')
await test('boss rewards always include guaranteed items and only known items', () => {
  for (let seed = 0; seed < 50; seed++) {
    const rewards = boss.rollBossRewards(createRng(seed))
    assert.ok(rewards.some((r) => r.itemId === 'treant-heartwood' && r.qty >= 2))
    assert.ok(rewards.some((r) => r.itemId === 'rift-shard'))
    for (const r of rewards) getItem(r.itemId)
  }
})
await test('extraction needs a full uninterrupted 3 second hold', () => {
  let s = initialExtraction
  for (let i = 0; i < 29; i++) s = tickExtraction(s, true, 100)
  assert.equal(s.phase, 'channeling')
  s = tickExtraction(s, false, 16)
  assert.equal(s.phase, 'idle')
  assert.equal(s.progress, 0)
  for (let i = 0; i < EXTRACTION_HOLD_MS / 100 + 1; i++) s = tickExtraction(s, true, 100)
  assert.equal(s.phase, 'complete')
})

const store = await import('../src/game/state/store')
const { gameActions, getState } = store
const SAVE_KEY = 'rift-runners:profile:v2'

await test('boss reward and XP can be claimed only once per expedition', () => {
  gameActions.startRun(4242)
  assert.equal(gameActions.recordBossDefeat('Ancient Treant'), true)
  assert.equal(gameActions.recordBossDefeat('Ancient Treant'), false)
  assert.equal(getState().run.bossDefeated, true)
})
await test('boss victory then extraction banks Field Inventory in the Secure Inventory and saves XP', () => {
  const before = getState().profile
  gameActions.recordKill('Ancient Treant', treant.xp)
  for (const r of boss.rollBossRewards(createRng(9))) gameActions.pickUp(r.itemId, r.qty)
  const carried = getState().run.backpack.length
  assert.ok(carried >= 3)
  gameActions.endRun('extracted')
  const after = getState().profile
  assert.equal(getState().run.settlement?.outcome, 'extracted')
  assert.ok(after.stash.some((s) => s.itemId === 'treant-heartwood' && s.qty >= 2))
  assert.equal(after.stats.bossKills, before.stats.bossKills + 1)
  assert.equal(after.stats.extractions, before.stats.extractions + 1)
  assert.ok(leadHero(after).level > leadHero(before).level || leadHero(after).xp > leadHero(before).xp)
  assert.equal(after.lastExpedition?.bossDefeated, true)
  assert.equal(after.lastExpedition?.outcome, 'extracted')
  assert.deepEqual(leadHero(after).equipment, leadHero(before).equipment)
})
await test('progress is persisted and survives a fresh load of the store', async () => {
  const saved = JSON.parse(memory.get(SAVE_KEY) ?? 'null') as Profile | null
  assert.ok(saved, 'nothing saved')
  assert.ok(saved.stash.some((s) => s.itemId === 'treant-heartwood'))
  assert.equal(saved.stats.bossKills, 1)
  const specifier = '../src/game/state/store.ts?reload'
  const fresh = (await import(specifier)) as typeof store
  assert.ok(fresh.getState().profile.stash.some((s) => s.itemId === 'treant-heartwood'))
  assert.equal(fresh.getState().profile.stats.bossKills, 1)
  assert.equal(leadHero(fresh.getState().profile).level, leadHero(getState().profile).level)
})
await test('death before extraction loses the Field Inventory but keeps gear, stash and XP', () => {
  gameActions.closeRun()
  const before = getState().profile
  gameActions.startRun(77)
  gameActions.pickUp('rift-shard', 4)
  gameActions.recordKill('Dire Wolf', 12)
  gameActions.endRun('dead')
  const after = getState().profile
  assert.equal(getState().run.settlement?.outcome, 'dead')
  assert.ok((getState().run.settlement?.lost.length ?? 0) > 0)
  const shardsBefore = before.stash.find((s) => s.itemId === 'rift-shard')?.qty ?? 0
  const shardsAfter = after.stash.find((s) => s.itemId === 'rift-shard')?.qty ?? 0
  assert.equal(shardsAfter, shardsBefore, 'Field Inventory loot must not reach the stash')
  assert.deepEqual(leadHero(after).equipment, leadHero(before).equipment)
  assert.equal(after.stats.deaths, before.stats.deaths + 1)
  assert.equal(after.stats.bossKills, before.stats.bossKills)
  assert.ok(leadHero(after).xp !== leadHero(before).xp || leadHero(after).level > leadHero(before).level)
})
await test('XP progression still levels up', () => {
  const r = applyXp({ classId: 'warrior', level: 1, xp: 0 }, 1000)
  assert.ok(r.levelsGained >= 2)
})

console.log(`\n${passed} tests passed${process.exitCode ? ', some FAILED' : ''}`)
