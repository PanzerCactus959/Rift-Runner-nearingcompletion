/**
 * Phase 4 rule tests (no browser, no Phaser). Run with: bun run test:game
 * Covers monster pathfinding and stuck recovery, Secure Inventory overflow and pending
 * rewards, carried supplies versus loot, death and extraction rules, refresh handling,
 * and the Ancient Treant config, telegraph and damage consistency.
 */
import assert from 'node:assert/strict'
import type { ItemStack, Profile } from '../src/game/types'

const memory = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
  },
})
const SAVE_KEY = 'rift-runners:profile:v2'

const { getRift } = await import('../src/game/data/rifts')
const { generateRiftMap, TILE } = await import('../src/game/systems/map')
const { createRng } = await import('../src/game/systems/rng')
const nav = await import('../src/game/systems/pathfinding')
const boss = await import('../src/game/systems/boss')
const bossConfig = await import('../src/game/data/bossConfig')
const inv = await import('../src/game/systems/inventory')
const exp = await import('../src/game/systems/expedition')
const { computeStats, createHunter } = await import('../src/game/systems/character')
const { leadHero } = await import('../src/game/systems/heroes')
const { defaultProfile } = await import('../src/game/systems/saveMigration')
const { isInArc } = await import('../src/game/systems/combat')
const { STARTER_EQUIPMENT } = await import('../src/game/data/items')

type Store = typeof import('../src/game/state/store')
let storeCount = 0
async function loadStore(): Promise<Store> {
  const specifier = `../src/game/state/store.ts?instance${++storeCount}`
  return (await import(specifier)) as Store
}
/** Fresh store with an optional edited profile, as if the page just loaded. */
async function freshStore(edit?: (p: Profile) => Profile): Promise<Store> {
  memory.clear()
  if (edit) {
    const base = (await loadStore()).getState().profile
    memory.set(SAVE_KEY, JSON.stringify(edit(base)))
  }
  return loadStore()
}
const count = (items: ItemStack[], id: string) => items.filter((s) => s.itemId === id).reduce((n, s) => n + s.qty, 0)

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

// ---------------------------------------------------------------- Pathfinding

function gridFrom(rows: string[]): import('../src/game/systems/pathfinding').NavGrid {
  return { solid: rows.flatMap((r) => [...r].map((c) => c === '#')), width: rows[0].length, height: rows.length, tile: 32 }
}
const center = (tx: number, ty: number) => ({ x: tx * 32 + 16, y: ty * 32 + 16 })

interface SimResult {
  reached: boolean
  seconds: number
  bumps: number
  enteredSolid: boolean
  agent: import('../src/game/systems/pathfinding').NavAgent
  positions: { x: number; y: number }[]
}

/** Walks an agent with simple box collision against the grid and any extra invisible blockers. */
function simulate(
  grid: import('../src/game/systems/pathfinding').NavGrid,
  from: { x: number; y: number },
  to: { x: number; y: number },
  extraBlocked: (x: number, y: number) => boolean = () => false,
  maxSeconds = 60,
  speed = 110,
): SimResult {
  const agent = new nav.NavAgent(grid, 1)
  const half = 10
  const solidAt = (x: number, y: number) => {
    for (const [ox, oy] of [[-half, -half], [half, -half], [-half, half], [half, half]]) {
      if (nav.isSolid(grid, Math.floor((x + ox) / grid.tile), Math.floor((y + oy) / grid.tile))) return true
      if (extraBlocked(x + ox, y + oy)) return true
    }
    return false
  }
  let pos = { ...from }
  let time = 0
  let bumps = 0
  let enteredSolid = false
  const dt = 1 / 30
  const positions: { x: number; y: number }[] = []
  while (time < maxSeconds) {
    if (Math.hypot(to.x - pos.x, to.y - pos.y) < 24) return { reached: true, seconds: time, bumps, enteredSolid, agent, positions }
    const v = agent.steer(time * 1000, pos, to, speed, { left: 3 })
    const nx = pos.x + v.vx * dt
    const ny = pos.y + v.vy * dt
    if (!solidAt(nx, pos.y)) pos.x = nx
    else if (v.vx !== 0) bumps++
    if (!solidAt(pos.x, ny)) pos.y = ny
    else if (v.vy !== 0) bumps++
    if (nav.isSolid(grid, Math.floor(pos.x / grid.tile), Math.floor(pos.y / grid.tile))) enteredSolid = true
    if (positions.length < 4000) positions.push({ ...pos })
    time += dt
  }
  return { reached: false, seconds: time, bumps, enteredSolid, agent, positions }
}

console.log('Monster pathfinding')
const wallGrid = gridFrom([
  '....................',
  '.........#..........',
  '.........#..........',
  '.........#..........',
  '.........#..........',
  '.........#..........',
  '....................',
  '.........#..........',
  '.........#..........',
  '.........#..........',
])
await test('A* routes around a wall through its gap and never crosses a solid tile', () => {
  const path = nav.findPath(wallGrid, center(2, 3), center(17, 3))
  assert.ok(path, 'no path')
  assert.ok(path.length >= 2)
  for (const p of path) assert.equal(nav.isSolid(wallGrid, Math.floor(p.x / 32), Math.floor(p.y / 32)), false)
  const through = path.filter((p) => Math.floor(p.x / 32) === 9)
  assert.ok(through.length > 0 && through.every((p) => [0, 6].includes(Math.floor(p.y / 32))), 'must cross the wall column through a gap')
})
await test('paths never cut diagonally between two touching solid tiles', () => {
  const g = gridFrom(['.....', '..#..', '.#...', '.....', '.....'])
  const path = nav.findPath(g, center(0, 0), center(3, 3))
  assert.ok(path)
  let prev = center(0, 0)
  for (const p of path) {
    assert.ok(nav.corridorClear(g, prev, p, 0), 'segment crosses a solid tile')
    prev = p
  }
})
await test('unreachable targets return no path instead of looping', () => {
  const g = gridFrom(['..#..', '..#..', '..#..'])
  assert.equal(nav.findPath(g, center(0, 1), center(4, 1)), null)
})
await test('smoothing removes needless waypoints in open ground', () => {
  const g = gridFrom(['..........', '..........', '..........', '..........'])
  const raw = nav.findPath(g, center(0, 0), center(9, 3)) ?? []
  const smooth = nav.smoothPath(g, center(0, 0), raw, 12)
  assert.ok(smooth.length < raw.length && smooth.length <= 2)
})
await test('monsters reach targets around a wall without entering solid tiles', () => {
  const r = simulate(wallGrid, center(2, 3), center(17, 3))
  assert.ok(r.reached, `did not arrive in ${r.seconds.toFixed(1)}s`)
  assert.equal(r.enteredSolid, false)
  assert.ok(r.bumps < 8, `pressed into obstacles ${r.bumps} times`)
})

const rift = getRift('forgotten-forest')
const map = generateRiftMap(rift, 4242)
const gridOf = (m: typeof map) => ({ solid: m.solid, width: m.width, height: m.height, tile: TILE })

await test('on the real Forgotten Forest map, monsters route to 30 targets whose straight line is blocked', () => {
  const grid = gridOf(map)
  const rng = createRng(77)
  // Reachable tiles from the start, so every chosen pair is truly connected.
  const seen = new Set<number>()
  const queue = [Math.floor(map.playerStart.y / TILE) * map.width + Math.floor(map.playerStart.x / TILE)]
  seen.add(queue[0])
  while (queue.length) {
    const cur = queue.shift() as number
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = (cur % map.width) + dx
      const ny = Math.floor(cur / map.width) + dy
      const i = ny * map.width + nx
      if (nx < 0 || ny < 0 || nx >= map.width || ny >= map.height || seen.has(i) || map.solid[i]) continue
      seen.add(i)
      queue.push(i)
    }
  }
  const tiles = [...seen]
  let tested = 0
  let blockedLines = 0
  let failures: string[] = []
  for (let n = 0; n < 4000 && tested < 30; n++) {
    const a = tiles[Math.floor(rng() * tiles.length)]
    const b = tiles[Math.floor(rng() * tiles.length)]
    const from = center(a % map.width, Math.floor(a / map.width))
    const to = center(b % map.width, Math.floor(b / map.width))
    const d = Math.hypot(from.x - to.x, from.y - to.y)
    if (d < 400 || d > 1100) continue
    if (nav.corridorClear(grid, from, to, 12)) continue // only the interesting, obstructed cases
    blockedLines++
    tested++
    const r = simulate(grid, from, to, () => false, 60)
    if (!r.reached || r.enteredSolid) failures.push(`${a}->${b} reached=${r.reached} solid=${r.enteredSolid}`)
  }
  assert.equal(tested, 30, `only found ${tested} obstructed pairs`)
  assert.ok(blockedLines >= 30)
  assert.deepEqual(failures, [])
})

await test('stuck recovery: an obstacle the grid does not know about is walked around', () => {
  const open = gridFrom(Array.from({ length: 16 }, () => '..............................'))
  // Invisible wall at tile column 15, rows 4..11. Grid says everything is open.
  const hidden = (x: number, y: number) => x >= 15 * 32 && x < 16 * 32 && y >= 4 * 32 && y < 12 * 32
  const r = simulate(open, center(2, 8), center(27, 8), hidden, 90)
  assert.ok(r.reached, `still stuck after ${r.seconds.toFixed(0)}s`)
  assert.ok(r.agent.stuckEvents >= 1, 'recovery should have triggered')
})
await test('stuck detector fires only when a moving body stays put', () => {
  const d = new nav.StuckDetector(600, 7)
  let t = 0
  for (let i = 0; i < 30; i++) assert.equal(d.update((t += 50), i * 5, 0, true), false, 'walking is not stuck')
  let fired = false
  for (let i = 0; i < 30; i++) fired = d.update((t += 50), 150, 0, true) || fired
  assert.ok(fired, 'standing still while wanting to move is stuck')
  const idle = new nav.StuckDetector(600, 7)
  for (let i = 0; i < 40; i++) assert.equal(idle.update(i * 50, 0, 0, false), false, 'not wanting to move is never stuck')
})
await test('monsters do not stack: separation pushes apart even identical positions', () => {
  const same = nav.separationVector({ x: 100, y: 100 }, [{ x: 100, y: 100 }])
  assert.ok(Math.hypot(same.x, same.y) > 0.5)
  assert.deepEqual(nav.separationVector({ x: 0, y: 0 }, [{ x: 300, y: 0 }]), { x: 0, y: 0 })
  const away = nav.separationVector({ x: 10, y: 0 }, [{ x: 0, y: 0 }])
  assert.ok(away.x > 0)
  // Six chasers sent to one target keep their distance from each other.
  const grid = gridFrom(Array.from({ length: 12 }, () => '....................'))
  const agents = Array.from({ length: 6 }, (_, i) => ({ agent: new nav.NavAgent(grid, i), x: 40 + (i % 2) * 6, y: 160 + i * 4 }))
  const target = { x: 500, y: 190 }
  for (let step = 0; step < 600; step++) {
    for (const a of agents) {
      const v = a.agent.steer(step * 33, a, target, 90, { left: 6 })
      const sep = nav.separationVector(a, agents.filter((o) => o !== a), 36)
      const dist = Math.hypot(target.x - a.x, target.y - a.y)
      if (dist > 40) {
        a.x += (v.vx + sep.x * 70) / 30
        a.y += (v.vy + sep.y * 70) / 30
      } else {
        a.x += (sep.x * 70) / 30
        a.y += (sep.y * 70) / 30
      }
    }
  }
  for (let i = 0; i < agents.length; i++)
    for (let j = i + 1; j < agents.length; j++) assert.ok(Math.hypot(agents[i].x - agents[j].x, agents[i].y - agents[j].y) > 14, 'two monsters share a position')
})
await test('path searches are rate limited by the repath interval and the per-frame budget', () => {
  const grid = gridOf(map)
  const agent = new nav.NavAgent(grid, 3)
  const from = { x: map.playerStart.x, y: map.playerStart.y }
  let target = { x: map.boss!.x - 400, y: map.boss!.y - 200 }
  for (let t = 0; t < 3000; t += 33) {
    target = { x: target.x + 3, y: target.y } // a moving player
    agent.steer(t, from, target, 100, { left: 3 })
  }
  assert.ok(agent.plans <= 9, `${agent.plans} searches in 3 seconds`)
  const spent = { left: 0 }
  const second = new nav.NavAgent(grid, 4)
  second.steer(0, from, target, 100, spent)
  assert.ok(second.plans <= 1)
})

// ---------------------------------------------------------------- Inventory and expedition rules

console.log('Secure Inventory overflow and pending rewards')
const fullStash = (p: Profile): Profile => ({
  ...p,
  stash: [
    ...p.stash.filter((s) => s.itemId === 'healing-draught'),
    ...Array.from({ length: inv.STASH_SLOTS - p.stash.filter((s) => s.itemId === 'healing-draught').length }, () => ({ itemId: 'iron-cap', qty: 1 })),
  ],
})

await test('capacity is checked before transfer and nothing is dropped', () => {
  const stash: ItemStack[] = Array.from({ length: inv.STASH_SLOTS - 1 }, () => ({ itemId: 'iron-cap', qty: 1 }))
  const incoming: ItemStack[] = [
    { itemId: 'wolf-fang', qty: 4 },
    { itemId: 'iron-cap', qty: 3 },
  ]
  const plan = inv.planTransfer(stash, incoming, inv.STASH_SLOTS)
  const total = (l: ItemStack[]) => l.reduce((n, s) => n + s.qty, 0)
  assert.equal(total(plan.transferred) + total(plan.overflow), total(incoming))
  assert.ok(plan.overflow.length > 0)
  assert.ok(plan.items.length <= inv.STASH_SLOTS)
})
await test('extracting into a full Secure Inventory holds the extra items as pending and persists them', async () => {
  const s = await freshStore(fullStash)
  s.gameActions.startRun(11)
  s.gameActions.pickUp('treant-heartwood', 2)
  s.gameActions.pickUp('rift-shard', 3)
  s.gameActions.endRun('extracted')
  const { run, profile } = s.getState()
  assert.ok(run.settlement && run.settlement.pending.length > 0, 'overflow must be reported')
  assert.equal(profile.stash.length <= inv.STASH_SLOTS, true)
  assert.equal(count(profile.pending, 'treant-heartwood') + count(profile.stash, 'treant-heartwood'), 2, 'no item may disappear')
  assert.equal(count(profile.pending, 'rift-shard') + count(profile.stash, 'rift-shard'), 3)
  const saved = JSON.parse(memory.get(SAVE_KEY) ?? 'null') as Profile
  assert.deepEqual(saved.pending, profile.pending, 'pending must be saved')
  const reloaded = await loadStore()
  assert.deepEqual(reloaded.getState().profile.pending, profile.pending, 'pending must survive a reload')
})
await test('pending items can be claimed after freeing space, exactly once', async () => {
  const s = await freshStore(fullStash)
  s.gameActions.startRun(12)
  s.gameActions.pickUp('treant-heartwood', 2)
  s.gameActions.endRun('extracted')
  s.gameActions.closeRun()
  assert.equal(s.gameActions.claimPending().length, 0, 'still full: nothing can move')
  assert.equal(count(s.getState().profile.pending, 'treant-heartwood'), 2)
  assert.ok(s.gameActions.discardItem('iron-cap', 1), 'free one slot')
  const claimed = s.gameActions.claimPending()
  assert.equal(count(claimed, 'treant-heartwood'), 2)
  assert.equal(s.getState().profile.pending.length, 0)
  assert.equal(count(s.getState().profile.stash, 'treant-heartwood'), 2)
  assert.equal(s.gameActions.claimPending().length, 0, 'a second claim must change nothing')
  assert.equal(count(s.getState().profile.stash, 'treant-heartwood'), 2)
})
await test('claiming is partial when only some items fit and the rest stay pending', () => {
  const profile: Profile = {
    ...createBase(),
    stash: Array.from({ length: inv.STASH_SLOTS - 1 }, () => ({ itemId: 'iron-cap', qty: 1 })),
    pending: [{ id: 'p1', itemId: 'padded-jerkin', qty: 1, fromExpedition: 'x', at: 0 }, { id: 'p2', itemId: 'worn-boots', qty: 1, fromExpedition: 'x', at: 0 }],
  }
  const res = exp.claimPending(profile)
  assert.equal(res.claimed.length, 1)
  assert.equal(res.profile.pending.length, 1)
  assert.equal(res.profile.stash.length, inv.STASH_SLOTS)
})
function createBase(): Profile {
  return { ...defaultProfile(), stash: [] }
}

console.log('Carried supplies, loot and death rules')
const potionsProfile = (n: number) => (p: Profile): Profile => ({
  ...p,
  stash: [...p.stash.filter((s) => s.itemId !== 'healing-draught'), { itemId: 'healing-draught', qty: n }],
})
await test('three healing draughts are lent; the rest stay in the Secure Inventory', async () => {
  const s = await freshStore(potionsProfile(5))
  s.gameActions.startRun(21)
  assert.equal(count(s.getState().run.carried, 'healing-draught'), 3)
  assert.equal(count(s.getState().profile.stash, 'healing-draught'), 2)
  assert.equal(count(s.getState().run.backpack, 'healing-draught'), 0, 'supplies are not loot')
})
await test('drinking uses exactly one item and spends loot before carried supplies', async () => {
  const s = await freshStore(potionsProfile(3))
  s.gameActions.startRun(22)
  s.gameActions.pickUp('healing-draught', 1)
  assert.ok(s.gameActions.consumeHealing() > 0)
  assert.equal(count(s.getState().run.backpack, 'healing-draught'), 0)
  assert.equal(count(s.getState().run.carried, 'healing-draught'), 3, 'loot potion goes first')
  assert.ok(s.gameActions.consumeHealing() > 0)
  assert.equal(count(s.getState().run.carried, 'healing-draught'), 2)
})
await test('death loses loot only: unused supplies and equipment come back, nothing is duplicated', async () => {
  const s = await freshStore(potionsProfile(5))
  const before = s.getState().profile
  s.gameActions.startRun(23)
  s.gameActions.pickUp('treant-heartwood', 2)
  s.gameActions.pickUp('healing-draught', 1)
  s.gameActions.consumeHealing() // spends the loot potion
  s.gameActions.consumeHealing() // spends one carried potion
  s.gameActions.endRun('dead')
  const after = s.getState().profile
  assert.deepEqual(leadHero(after).equipment, leadHero(before).equipment)
  assert.equal(count(after.stash, 'treant-heartwood'), 0, 'loot is lost')
  assert.equal(count(after.stash, 'healing-draught'), 5 - 1, 'only the one carried potion that was drunk is gone')
  assert.equal(after.pending.length, 0)
  assert.equal(count(s.getState().run.settlement?.returned ?? [], 'healing-draught'), 2)
})
await test('extraction transfers loot and supplies exactly once', async () => {
  const s = await freshStore(potionsProfile(3))
  s.gameActions.startRun(24)
  s.gameActions.pickUp('rift-shard', 4)
  s.gameActions.recordKill('Dire Wolf', 30)
  s.gameActions.endRun('extracted')
  const first = s.getState().profile
  s.gameActions.endRun('extracted')
  s.gameActions.endRun('dead')
  assert.deepEqual(s.getState().profile, first, 'a second settlement must change nothing')
  assert.equal(count(first.stash, 'rift-shard'), 4)
  assert.equal(count(first.stash, 'healing-draught'), 3)
  const record = { id: 'dup', riftId: 'r', seed: 1, carried: [], loot: [{ itemId: 'rift-shard', qty: 2 }], kills: 1, xp: 50, bossDefeated: false, startedAt: 0 }
  const a = exp.settleExpedition(createBase(), record, 'extracted', 1)
  const b = exp.settleExpedition(a.profile, record, 'extracted', 2)
  assert.equal(b.settlement.duplicate, true)
  assert.deepEqual(b.profile, a.profile)
  assert.equal(leadHero(a.profile).xp + leadHero(a.profile).level * 1000, leadHero(b.profile).xp + leadHero(b.profile).level * 1000, 'XP applied once')
})

console.log('Expedition results, refresh and persistence')
await test('boss victory then death: XP and boss kill are kept, rewards are lost', async () => {
  const s = await freshStore()
  s.gameActions.startRun(31)
  assert.equal(s.gameActions.recordBossDefeat('Ancient Treant'), true)
  s.gameActions.recordKill('Ancient Treant', 400)
  for (const r of boss.rollBossRewards(createRng(1))) s.gameActions.pickUp(r.itemId, r.qty)
  s.gameActions.endRun('dead')
  const p = s.getState().profile
  assert.equal(p.stats.bossKills, 1)
  assert.equal(count(p.stash, 'treant-heartwood'), 0)
  assert.ok(leadHero(p).level > 1 || leadHero(p).xp > 0)
  assert.equal(p.lastExpedition?.bossDefeated, true)
  assert.equal(s.getState().run.settlement?.outcome, 'dead')
})
await test('boss victory then extraction with a full Secure Inventory keeps the rewards as pending', async () => {
  const s = await freshStore(fullStash)
  s.gameActions.startRun(32)
  s.gameActions.recordBossDefeat('Ancient Treant')
  for (const r of boss.rollBossRewards(createRng(1))) s.gameActions.pickUp(r.itemId, r.qty)
  s.gameActions.endRun('extracted')
  const p = s.getState().profile
  assert.ok(count(p.pending, 'treant-heartwood') >= 2)
  assert.equal(p.stats.bossKills, 1)
  assert.equal(p.stats.extractions, 1)
})
await test('refresh after extraction: results persist and nothing is applied twice', async () => {
  const s = await freshStore(potionsProfile(3))
  s.gameActions.startRun(33)
  s.gameActions.pickUp('treant-heartwood', 2)
  s.gameActions.recordKill('Dire Wolf', 30)
  s.gameActions.endRun('extracted')
  const before = s.getState().profile
  const again = await loadStore()
  assert.deepEqual(again.getState().profile, before)
  assert.equal(again.getState().notice, null, 'a finished expedition needs no recovery')
  const third = await loadStore()
  assert.deepEqual(third.getState().profile, before)
  assert.equal(count(third.getState().profile.stash, 'treant-heartwood'), 2)
})
await test('refresh during an expedition settles it once: loot lost, supplies returned, XP kept', async () => {
  const s = await freshStore(potionsProfile(5))
  const before = s.getState().profile
  s.gameActions.startRun(34)
  s.gameActions.pickUp('treant-heartwood', 2)
  s.gameActions.recordKill('Dire Wolf', 30)
  s.gameActions.consumeHealing()
  // The page is refreshed here: the run state is gone, only the save remains.
  const afterRefresh = await loadStore()
  const p = afterRefresh.getState().profile
  assert.equal(afterRefresh.getState().run.status, 'idle')
  assert.ok(afterRefresh.getState().notice, 'the player is told what happened')
  assert.equal(count(p.stash, 'treant-heartwood'), 0)
  assert.equal(count(p.stash, 'healing-draught'), 5 - 1, 'one carried draught was drunk, the unused ones returned')
  assert.equal(p.lastExpedition?.outcome, 'abandoned')
  assert.ok(leadHero(p).xp > leadHero(before).xp || leadHero(p).level > leadHero(before).level, 'XP is kept')
  assert.deepEqual(leadHero(p).equipment, leadHero(before).equipment)
  assert.equal(p.stats.runs, before.stats.runs + 1)
  // Refreshing again must not settle it a second time.
  const twice = await loadStore()
  assert.deepEqual(twice.getState().profile, p)
  assert.equal(twice.getState().notice, null)
})

// ---------------------------------------------------------------- Boss config and consistency

console.log('Ancient Treant tuning and fairness')
const cfg = bossConfig.ANCIENT_TREANT_CONFIG
await test('the default boss config passes every fairness rule', () => {
  assert.deepEqual(boss.validateBossConfig(), [])
})
await test('unfair settings are rejected: short telegraphs, short recovery, short hit grace', () => {
  const bad = structuredClone(cfg)
  bad.attacks.swing.telegraphMs[1] = 300
  bad.attacks.slam.recoveryMs[2] = 100
  bad.hitGraceMs = 100
  const errors = boss.validateBossConfig(bad)
  assert.ok(errors.some((e) => e.includes('swing') && e.includes('telegraph')))
  assert.ok(errors.some((e) => e.includes('slam') && e.includes('recovery')))
  assert.ok(errors.some((e) => e.includes('hitGraceMs')))
})
await test('health, damage, cooldown, speed, telegraph, recovery and phase threshold are all configurable', () => {
  const tuned = structuredClone(cfg)
  tuned.maxHp = cfg.maxHp * 2
  tuned.attack = cfg.attack + 6
  tuned.decisionGapMs = { 1: 900, 2: 500 }
  tuned.speed = 80
  tuned.attacks.swing.telegraphMs = { 1: 1200, 2: 1000 }
  tuned.attacks.swing.recoveryMs = { 1: 1100, 2: 900 }
  tuned.phase2Threshold = 0.4
  assert.deepEqual(boss.validateBossConfig(tuned), [])
  const player = computeStats(createHunter('warrior'), STARTER_EQUIPMENT)
  const base = boss.bossBalanceReport(player)
  const slower = boss.bossBalanceReport(player, tuned)
  assert.ok(slower.playerHitsToKillBoss > base.playerHitsToKillBoss * 1.9, 'health changes the fight length')
  assert.ok(slower.bossHitDamage.swing > base.bossHitDamage.swing, 'damage changes hits')
  assert.ok(slower.minSecondsBetweenAttacks[1] > base.minSecondsBetweenAttacks[1], 'telegraph, recovery and cooldown change pacing')
  assert.equal(boss.bossPhase(cfg.maxHp * 0.45, cfg.maxHp, tuned.phase2Threshold), 1)
  assert.equal(boss.bossPhase(cfg.maxHp * 0.45, cfg.maxHp, cfg.phase2Threshold), 2)
})
await test('the live boss definition takes its numbers from the config', async () => {
  const { getMonster } = await import('../src/game/data/monsters')
  const def = getMonster('ancient-treant')
  assert.equal(def.maxHp, cfg.maxHp)
  assert.equal(def.attack, cfg.attack)
  assert.equal(def.speed, cfg.speed)
  assert.equal(def.boss?.phase2At, cfg.phase2Threshold)
})
await test('warning shapes and damage shapes are the same: sampled points agree with an independent formula', () => {
  const rng = createRng(5)
  const bossPos = { x: 1000, y: 800 }
  const angle = 0.7
  for (const id of ['swing', 'root-strike', 'slam'] as const) {
    const targets = id === 'root-strike' ? [{ x: 900, y: 760 }, { x: 1100, y: 900 }] : []
    const shapes = boss.attackShapes(id, bossPos, angle, targets)
    for (let i = 0; i < 1500; i++) {
      const px = bossPos.x + (rng() - 0.5) * 700
      const py = bossPos.y + (rng() - 0.5) * 700
      let expected: boolean
      if (id === 'swing') expected = isInArc(bossPos.x, bossPos.y, angle, px, py, boss.BOSS_GEOMETRY.swingRange, boss.BOSS_GEOMETRY.swingHalfArc)
      else if (id === 'slam') expected = Math.hypot(px - bossPos.x, py - bossPos.y) <= boss.BOSS_GEOMETRY.slamRadius
      else expected = targets.some((t) => Math.hypot(px - t.x, py - t.y) <= boss.BOSS_GEOMETRY.rootRadius)
      assert.equal(boss.firstHitShape(shapes, px, py) >= 0, expected, `${id} mismatch at ${px},${py}`)
    }
  }
})
await test('walls shield the player: a solid tile between shape and target prevents the hit', () => {
  const wall = map.solid.findIndex((s) => s)
  assert.ok(wall >= 0)
  const wx = (wall % map.width) * TILE + TILE / 2
  const wy = Math.floor(wall / map.width) * TILE + TILE / 2
  const shapes = boss.attackShapes('slam', { x: wx - 70, y: wy }, 0, [])
  const px = wx + 70
  assert.ok(boss.firstHitShape(shapes, px, wy) >= 0, 'inside the circle')
  const visible = (s: import('../src/game/systems/boss').BossShape) => boss.hasLineOfSight(map.solid, map.width, TILE, s.x, s.y, px, wy)
  assert.equal(boss.firstHitShape(shapes, px, wy, visible), -1, 'the wall must block it')
})
await test('no stun-lock: hits are always at least one grace window and one full attack cycle apart', () => {
  const player = computeStats(createHunter('warrior'), STARTER_EQUIPMENT)
  const r = boss.bossBalanceReport(player)
  for (const phase of [1, 2] as const) {
    assert.ok(r.minSecondsBetweenPlayerHits[phase] * 1000 >= cfg.hitGraceMs)
    assert.ok(r.minSecondsBetweenAttacks[phase] >= 1.3, `phase ${phase} chains attacks faster than ${r.minSecondsBetweenAttacks[phase]}s`)
  }
  assert.ok(r.hitsToKillPlayer >= 5, `the starter Warrior dies in ${r.hitsToKillPlayer} boss hits`)
  console.log(`       balance (starter Warrior): ${JSON.stringify(r)}`)
})
await test('attack choice stays legal: no slam in phase 1, never the same attack three times in a row up close', () => {
  const rng = createRng(3)
  let last: import('../src/game/systems/boss').BossAttackId | null = null
  let repeats = 0
  for (let i = 0; i < 3000; i++) {
    const phase = i % 3 === 0 ? 1 : 2
    const dist = 60 + (i % 70) // always inside swing range, where alternatives exist
    const pick = boss.chooseAttack(phase, dist, last, repeats, rng)
    assert.ok(pick, 'must attack inside swing range')
    if (phase === 1) assert.notEqual(pick, 'slam')
    repeats = pick === last ? repeats + 1 : 1
    assert.ok(repeats <= 2, `${pick} chosen ${repeats} times in a row`)
    last = pick
  }
  assert.equal(boss.chooseAttack(2, 900, null, 0, rng), null, 'far away the boss walks instead of attacking')
})
await test('the boss stays inside its arena and only engages players near it', () => {
  const arena = map.boss!.arena
  const far = boss.clampToArena(arena.x + 5000, arena.y, arena, cfg.geometry.edgeInset)
  assert.ok(Math.hypot(far.x - arena.x, far.y - arena.y) <= arena.r - cfg.geometry.edgeInset + 0.001)
  assert.equal(boss.inArena(arena.x + arena.r + cfg.geometry.engageMargin - 1, arena.y, arena, cfg.geometry.engageMargin), true)
  assert.equal(boss.inArena(arena.x + arena.r + cfg.geometry.leashMargin + 50, arena.y, arena, cfg.geometry.engageMargin), false)
})

console.log(`\n${passed} tests passed${process.exitCode ? ', some FAILED' : ''}`)
