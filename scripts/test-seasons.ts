/**
 * Stage 4A tests: the four seasonal maps, their monsters and loot, status effects, balance-derived
 * recommendations, unlock progression, completion tracking, art, and proof that Forgotten Forest and the
 * Ancient Treant are unchanged. Run with: bun run ./scripts/test-seasons.ts (also part of bun run test:game)
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const memory = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
    key: (i: number) => [...memory.keys()][i] ?? null,
    get length() {
      return memory.size
    },
  },
})

const { generateRiftMap } = await import('../src/game/systems/map')
const { RIFTS, getRift } = await import('../src/game/data/rifts')
const { SEASON_MAPS, SEASON_BY_ID } = await import('../src/game/data/seasons')
const { SEASON_MONSTERS } = await import('../src/game/data/seasonMonsters')
const { MONSTERS, getMonster } = await import('../src/game/data/monsters')
const { ITEMS, getItem } = await import('../src/game/data/items')
const { SEASON_PROGRESSION } = await import('../src/game/data/seasonConfig')
const B = await import('../src/game/systems/seasonBalance')
const U = await import('../src/game/systems/mapProgress')
const S = await import('../src/game/systems/status')
const E = await import('../src/game/systems/expedition')
const H = await import('../src/game/systems/heroes')
const P = await import('../src/game/systems/power')
const M = await import('../src/game/systems/saveMigration')
const V = await import('../src/game/systems/seasonView')
const { hasLineOfSight } = await import('../src/game/systems/boss')
const { createRng } = await import('../src/game/systems/rng')
type Profile = import('../src/game/types').Profile
type MonsterDef = import('../src/game/types').MonsterDef
type Store = typeof import('../src/game/state/store')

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

let n = 0
async function loadStore(): Promise<Store> {
  const specifier = `../src/game/state/store.ts?season${++n}`
  return (await import(specifier)) as Store
}
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const IDS = SEASON_MAPS.map((m) => m.id)
const base = (): Profile => M.defaultProfile()
const withLead = (p: Profile, patch: Partial<import('../src/game/types').HeroInstance>): Profile => ({
  ...p,
  heroes: p.heroes.map((h) => (h.id === H.leadHero(p).id ? { ...h, ...patch } : h)),
})
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') || p.endsWith('.tsx') ? [p] : []
  })

// ================================================================ maps
await test('all four maps load for many seeds: reachable portal, reachable monsters, valid tables', () => {
  for (const id of IDS) {
    const def = SEASON_BY_ID.get(id)!
    for (let seed = 1; seed <= 12; seed++) {
      const m = generateRiftMap(getRift(id), seed)
      assert.equal(m.riftId, id)
      assert.equal(m.biome, def.theme)
      assert.equal(m.boss, null)
      assert.equal(m.width * m.height, m.solid.length)
      assert.equal(m.tiles.length, m.solid.length)
      const q = [[Math.floor(m.playerStart.x / 32), Math.floor(m.playerStart.y / 32)]]
      const seen = new Set(q.map(([x, y]) => y * m.width + x))
      while (q.length) {
        const [x, y] = q.shift()!
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy
          if (nx < 0 || ny < 0 || nx >= m.width || ny >= m.height) continue
          const i = ny * m.width + nx
          if (seen.has(i) || m.solid[i]) continue
          seen.add(i)
          q.push([nx, ny])
        }
      }
      const reach = (p: { x: number; y: number }) => seen.has(Math.floor(p.y / 32) * m.width + Math.floor(p.x / 32))
      assert.ok(reach(m.extraction), `${id}/${seed}: portal unreachable`)
      assert.ok(m.monsters.every(reach), `${id}/${seed}: monster spawned somewhere unreachable`)
      assert.ok(m.monsters.length >= def.monsterCount - 6 && m.monsters.length <= def.monsterCount + 4, `${id}/${seed}: ${m.monsters.length} monsters`)
      assert.ok(m.monsters.every((s) => def.monsters.includes(s.monsterId)), `${id}: foreign monster`)
      assert.equal(m.zones.length, def.zones.length)
      assert.equal(m.landmarks.length, 3)
      assert.ok(m.spawnZones.length >= 3)
      assert.ok(m.groundLoot.length >= 8)
    }
  }
})

await test('maps are deterministic per seed and differ between seeds and seasons', () => {
  const a = generateRiftMap(getRift('hollow-harvest'), 5)
  assert.deepEqual(a, generateRiftMap(getRift('hollow-harvest'), 5))
  assert.notDeepEqual(a.trees, generateRiftMap(getRift('hollow-harvest'), 6).trees)
  const sizes = IDS.map((id) => `${getRift(id).width}x${getRift(id).height}`)
  assert.equal(new Set(sizes).size, 4, 'every map has its own size')
  assert.deepEqual(IDS.map((id) => generateRiftMap(getRift(id), 1).biome), ['spring', 'summer', 'autumn', 'winter'])
})

await test('every map is big enough to explore and its portal is far from the start', () => {
  for (const id of IDS) {
    const m = generateRiftMap(getRift(id), 3)
    assert.ok(m.pixelWidth >= 1700 && m.pixelHeight >= 1300)
    assert.ok(Math.hypot(m.extraction.x - m.playerStart.x, m.extraction.y - m.playerStart.y) > 1100)
    assert.ok(m.monsters.every((s) => Math.hypot(s.x - m.playerStart.x, s.y - m.playerStart.y) >= 32 * 10))
  }
})

await test('the seasonal Rifts exist, carry a theme and are free to enter', () => {
  const seasonal = RIFTS.filter((r) => r.theme)
  assert.deepEqual(seasonal.map((r) => r.id), IDS)
  assert.deepEqual(seasonal.map((r) => r.theme), ['spring', 'summer', 'autumn', 'winter'])
  for (const src of ['src/game/data/seasons.ts', 'src/game/data/seasonConfig.ts', 'src/game/data/seasonMonsters.ts']) {
    assert.ok(!/usdc|price|fee|wager|stake|\$\d/i.test(readFileSync(src, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), `${src} must not mention money`)
  }
})

// ================================================================ monsters and loot
const MAP_MONSTERS = Object.fromEntries(SEASON_MAPS.map((m) => [m.id, m.monsters])) as Record<string, string[]>
const MATERIALS = SEASON_MAPS.flatMap((m) => m.materials)

await test('twelve unique monsters: three per map, each with art, stats and a loot table', () => {
  assert.equal(SEASON_MONSTERS.length, 12)
  assert.equal(new Set(SEASON_MONSTERS.map((m) => m.id)).size, 12)
  assert.equal(new Set(SEASON_MONSTERS.map((m) => m.spriteKey)).size, 12)
  for (const [id, list] of Object.entries(MAP_MONSTERS)) {
    assert.equal(list.length, 3, id)
    for (const mid of list) {
      const m = getMonster(mid)
      assert.ok(m.maxHp > 0 && m.attack > 0 && m.speed > 0 && m.xp > 0 && m.attackCooldownMs > 0, mid)
      assert.ok(m.loot.length >= 2, `${mid} needs a loot table`)
    }
  }
  assert.deepEqual(MAP_MONSTERS['blooming-wilds'], ['forest-slime', 'thorn-wolf', 'bloom-sprite'])
  assert.deepEqual(MAP_MONSTERS['sunscorched-expanse'], ['flame-beetle', 'sand-raider', 'fire-wisp'])
  assert.deepEqual(MAP_MONSTERS['hollow-harvest'], ['cursed-stag', 'hollow-knight', 'rot-witch'])
  assert.deepEqual(MAP_MONSTERS['frostbound-reach'], ['ice-golem', 'frost-wraith', 'snow-reaper'])
})

await test('monster health, damage and rewards rise with map progression', () => {
  const avg = (id: string, f: (m: MonsterDef) => number) => MAP_MONSTERS[id].reduce((s, m) => s + f(getMonster(m)), 0) / 3
  for (const f of [(m: MonsterDef) => m.maxHp, (m: MonsterDef) => m.attack, (m: MonsterDef) => m.xp]) {
    const v = IDS.map((id) => avg(id, f))
    assert.ok(v[0] < v[1] && v[1] < v[2] && v[2] < v[3], `not increasing: ${v.join(', ')}`)
  }
})

await test('loot tables: real items, valid chances, and each map drops its own two materials', () => {
  for (const m of SEASON_MONSTERS) {
    for (const e of m.loot) {
      assert.ok(e.chance > 0 && e.chance <= 1 && e.min >= 1 && e.max >= e.min, m.id)
      assert.equal(getItem(e.itemId).devOnly, undefined, `${m.id} drops a Dev Armory item`)
    }
  }
  for (const def of SEASON_MAPS) {
    const drops = new Set(MAP_MONSTERS[def.id].flatMap((id) => getMonster(id).loot.map((l) => l.itemId)))
    for (const mat of def.materials) assert.ok(drops.has(mat), `${def.id} never drops ${mat}`)
    for (const other of SEASON_MAPS.filter((o) => o.id !== def.id)) for (const mat of other.materials) assert.ok(!drops.has(mat), `${def.id} drops ${mat} from ${other.id}`)
  }
  assert.deepEqual(MATERIALS, ['bloom-essence', 'living-wood', 'sun-crystal', 'ember-core', 'cursed-amber', 'ancient-bone', 'frost-core', 'frozen-ore'])
  for (const id of MATERIALS) {
    const item = getItem(id)
    assert.equal(item.kind, 'material')
    assert.ok(item.source.length > 10 && item.description.length > 10)
    assert.ok(!item.devOnly)
  }
})

await test('Forest monsters drop none of the new materials (Forgotten Forest loot is unchanged)', () => {
  for (const m of MONSTERS) for (const l of m.loot) assert.ok(!MATERIALS.includes(l.itemId), `${m.id} drops ${l.itemId}`)
  for (const id of ['forgotten-forest']) {
    const mp = generateRiftMap(getRift(id), 2)
    assert.ok(mp.groundLoot.every((g) => !MATERIALS.includes(g.itemId)))
  }
})

await test('mechanics match the brief: spring poison/healing/slow, summer burn/fast/fire, autumn curse/armor, winter freeze/slow/damage', () => {
  const effects = (id: string) => new Set(MAP_MONSTERS[id].flatMap((m) => (getMonster(m).onHit ?? []).map((h) => h.effect)))
  assert.ok(effects('blooming-wilds').has('poison') && effects('blooming-wilds').has('slow'))
  assert.ok(getMonster('bloom-sprite').behavior?.healAura)
  assert.ok(effects('sunscorched-expanse').has('burn'))
  assert.equal(getMonster('sand-raider').behavior?.doubleStrike, true)
  assert.ok(getMonster('sand-raider').attackCooldownMs < 700, 'fast attacks')
  assert.equal(getMonster('fire-wisp').behavior?.ranged?.kind, 'fire')
  assert.ok(effects('hollow-harvest').has('curse') && effects('hollow-harvest').has('armor-break'))
  assert.ok(getMonster('hollow-knight').defense >= 10, 'armor')
  assert.ok(effects('frostbound-reach').has('chill'))
  assert.ok(getMonster('snow-reaper').attack > 2 * getMonster('hollow-knight').attack - 5, 'high damage')
  const ranged = SEASON_MONSTERS.filter((m) => m.behavior?.ranged).map((m) => m.id).sort()
  assert.deepEqual(ranged, ['bloom-sprite', 'fire-wisp', 'frost-wraith', 'rot-witch'])
  for (const m of SEASON_MONSTERS.filter((m) => m.behavior?.ranged)) assert.ok(m.behavior!.ranged!.windupMs >= 300, `${m.id} must telegraph its shot`)
  assert.deepEqual(SEASON_MONSTERS.filter((m) => m.behavior?.healAura).map((m) => m.id), ['bloom-sprite'])
})

// ================================================================ balance and unlocks
await test('recommended power is derived from the monsters, anchored on Forgotten Forest', () => {
  assert.equal(B.recommendedPower(B.FOREST_TABLE), 100, 'Forest is the anchor')
  const rec = IDS.map((id) => U.mapRecommendedPower(id))
  assert.ok(rec[0] < rec[1] && rec[1] < rec[2] && rec[2] < rec[3], rec.join(','))
  const near = (v: number, lo: number, hi: number) => assert.ok(v >= lo && v <= hi, `${v} not in ${lo}-${hi}`)
  near(rec[0], 90, 130)
  near(rec[1], 190, 250)
  near(rec[2], 330, 420)
  near(rec[3], 540, 650)
})

await test('changing a monster changes the recommendation, so it is not a hard-coded number', () => {
  const def = SEASON_BY_ID.get('hollow-harvest')!
  const before = B.recommendedPower(def.spawnTable)
  const knight = SEASON_MONSTERS.find((m) => m.id === 'hollow-knight')!
  const saved = { hp: knight.maxHp, atk: knight.attack }
  knight.maxHp *= 2
  knight.attack *= 2
  const after = B.recommendedPower(def.spawnTable)
  knight.maxHp = saved.hp
  knight.attack = saved.atk
  assert.ok(after > before * 1.2, `${before} -> ${after}`)
  assert.equal(B.recommendedPower(def.spawnTable), before)
})

await test('unlock power is a share of the derived recommendation and the config is complete', () => {
  assert.equal(SEASON_PROGRESSION.rules.length, 4)
  for (const id of IDS) {
    assert.equal(U.mapUnlockPower(id), Math.floor(U.mapRecommendedPower(id) * SEASON_PROGRESSION.powerGateShare))
    const r = U.ruleFor(id)
    assert.ok(r.minLeadLevel >= 1 && r.recommendedLevel >= r.minLeadLevel)
  }
  assert.deepEqual(IDS.map((id) => U.ruleFor(id).requiresCompleted), [[], ['blooming-wilds'], ['sunscorched-expanse'], ['hollow-harvest']])
  assert.ok(SEASON_PROGRESSION.rules.every((r) => Array.isArray(r.requiresBossDefeated)), 'boss gates are configurable')
})

await test('a new player can enter Spring only; the rest list exact shortfalls', () => {
  const p = base()
  assert.equal(U.evaluateUnlock('blooming-wilds', p).unlocked, true)
  const summer = U.evaluateUnlock('sunscorched-expanse', p)
  assert.equal(summer.unlocked, false)
  const lvl = summer.checks.find((c) => c.kind === 'level')!
  assert.deepEqual([lvl.current, lvl.required, lvl.deficit], [1, 6, 5])
  const pw = summer.checks.find((c) => c.kind === 'power')!
  assert.equal(pw.current, 100)
  assert.equal(pw.deficit, Math.max(0, U.mapUnlockPower('sunscorched-expanse') - 100))
  assert.equal(summer.checks.find((c) => c.kind === 'completed')!.met, false)
  const lines = V.recommendation(summer)
  assert.ok(lines.length >= 2 && lines.some((l) => l.includes('level 6')) && lines.some((l) => l.includes(String(pw.deficit))))
  assert.equal(V.recommendation(U.evaluateUnlock('blooming-wilds', p)).length, 0)
})

await test('rarity alone cannot skip progress: a legendary level 5 lead has the power but is blocked by level and by the previous map', () => {
  const p = withLead(base(), { rarity: 'legendary', level: 5 })
  assert.ok(P.squadPower(p) >= U.mapUnlockPower('sunscorched-expanse'), 'power alone would pass')
  const s = U.evaluateUnlock('sunscorched-expanse', p)
  assert.equal(s.unlocked, false)
  assert.equal(s.checks.find((c) => c.kind === 'power')!.met, true)
  assert.equal(s.checks.find((c) => c.kind === 'level')!.met, false)
  assert.equal(s.checks.find((c) => c.kind === 'completed')!.met, false)
  const deep = U.evaluateUnlock('frostbound-reach', p)
  assert.equal(deep.unlocked, false)
  assert.ok(deep.checks.filter((c) => !c.met).length >= 2)
  // A mythic-grade Hero is a later stage; today even four legendary supports cannot buy the chain.
  let big = p
  for (const cls of ['assassin', 'mage', 'ranger'] as const) {
    const g = H.grantHero(big, cls, 'legendary', 1)
    const placed = H.assignSquadSlot(g.profile, big.squad.indexOf(null), g.hero.id)
    assert.ok(placed.ok)
    big = placed.ok ? placed.profile : g.profile
  }
  assert.equal(U.evaluateUnlock('hollow-harvest', big).unlocked, false)
})

await test('owning many Heroes does not open maps: reserve Heroes add nothing', () => {
  let p = base()
  for (const cls of ['assassin', 'mage', 'ranger', 'guardian'] as const) for (let i = 0; i < 4; i++) p = H.grantHero(p, cls, 'legendary', 1).profile
  assert.equal(P.squadPower(p), 100, 'only squad Heroes count')
  assert.equal(U.evaluateUnlock('sunscorched-expanse', p).unlocked, false)
})

await test('the chain opens one map at a time: level, power and completion are all required', () => {
  let p = withLead(base(), { level: 30 })
  assert.ok(P.squadPower(p) > 600)
  assert.equal(U.evaluateUnlock('sunscorched-expanse', p).unlocked, false, 'Spring not completed yet')
  p = { ...p, mapProgress: U.recordMapResult(p.mapProgress, 'blooming-wilds', true, false) }
  assert.equal(U.evaluateUnlock('sunscorched-expanse', p).unlocked, true)
  assert.equal(U.evaluateUnlock('hollow-harvest', p).unlocked, false, 'Summer not completed yet')
  assert.equal(U.evaluateUnlock('frostbound-reach', p).unlocked, false)
  for (const id of ['sunscorched-expanse', 'hollow-harvest']) p = { ...p, mapProgress: U.recordMapResult(p.mapProgress, id, true, false) }
  assert.equal(U.evaluateUnlock('frostbound-reach', p).unlocked, true)
  const low = withLead(p, { level: 2 })
  assert.equal(U.evaluateUnlock('frostbound-reach', low).unlocked, false, 'completion alone is not enough')
})

await test('boss completion gates work when configured and are off by default', () => {
  const rule = SEASON_PROGRESSION.rules[1] as { requiresBossDefeated: string[] }
  let p = withLead(base(), { level: 30 })
  p = { ...p, mapProgress: U.recordMapResult(p.mapProgress, 'blooming-wilds', true, false) }
  assert.equal(U.evaluateUnlock('sunscorched-expanse', p).unlocked, true)
  rule.requiresBossDefeated = ['blooming-wilds']
  try {
    const locked = U.evaluateUnlock('sunscorched-expanse', p)
    assert.equal(locked.unlocked, false)
    assert.ok(locked.checks.some((c) => c.kind === 'boss' && !c.met))
    p = { ...p, mapProgress: U.recordMapResult(p.mapProgress, 'blooming-wilds', false, true) }
    assert.equal(U.evaluateUnlock('sunscorched-expanse', p).unlocked, true)
  } finally {
    rule.requiresBossDefeated = []
  }
})

await test('the local test switch opens maps but the real checks stay visible', () => {
  const p: Profile = { ...base(), devFlags: { unlockAllMaps: true } }
  const u = U.evaluateUnlock('frostbound-reach', p)
  assert.equal(u.unlocked, true)
  assert.equal(u.openedByDevSwitch, true)
  assert.ok(u.checks.some((c) => !c.met))
  assert.equal(U.evaluateUnlock('frostbound-reach', base()).unlocked, false)
})

// ================================================================ store gating and completion
await test('the store refuses to start a locked seasonal map and explains why', async () => {
  memory.clear()
  const store = await loadStore()
  store.gameActions.selectRift('sunscorched-expanse')
  assert.equal(store.getState().selectedRiftId, 'forgotten-forest', 'locked maps cannot even be selected')
  store.gameActions.selectRift('blooming-wilds')
  assert.equal(store.getState().selectedRiftId, 'blooming-wilds')
  store.gameActions.setDevUnlockAllMaps(true)
  store.gameActions.selectRift('hollow-harvest')
  store.gameActions.setDevUnlockAllMaps(false)
  assert.equal(store.getState().selectedRiftId, 'hollow-harvest')
  assert.equal(store.gameActions.startRun(5), false, 'locked now that the switch is off')
  assert.equal(store.getState().run.status, 'idle')
  assert.match(store.getState().notice ?? '', /locked/i)
  store.gameActions.selectRift('blooming-wilds')
  assert.equal(store.gameActions.startRun(5), true)
  assert.equal(store.getState().run.riftId, 'blooming-wilds')
})

await test('Forgotten Forest and the placeholder Rift start exactly as before', async () => {
  memory.clear()
  const store = await loadStore()
  assert.equal(store.gameActions.startRun(9), true)
  assert.equal(store.getState().run.riftId, 'forgotten-forest')
  assert.equal(RIFTS.find((r) => r.id === 'gloamwood-depths')?.status, 'locked')
})

await test('completion counts once per extraction, never on death, and survives a reload', async () => {
  memory.clear()
  const store = await loadStore()
  store.gameActions.selectRift('blooming-wilds')
  store.gameActions.startRun(1)
  store.gameActions.recordKill('Slime', 12)
  store.gameActions.endRun('dead')
  assert.equal(store.getState().profile.mapProgress['blooming-wilds']?.completions ?? 0, 0)
  store.gameActions.closeRun()
  store.gameActions.startRun(2)
  store.gameActions.endRun('extracted')
  assert.equal(store.getState().profile.mapProgress['blooming-wilds'].completions, 1)
  store.gameActions.endRun('extracted')
  assert.equal(store.getState().profile.mapProgress['blooming-wilds'].completions, 1, 'a finished run cannot be settled twice')
  const again = await loadStore()
  assert.equal(again.getState().profile.mapProgress['blooming-wilds'].completions, 1)
  assert.equal(U.evaluateUnlock('sunscorched-expanse', again.getState().profile).checks.find((c) => c.kind === 'completed')!.met, true)
})

await test('settling the same expedition twice records one completion', () => {
  const p = base()
  const begun = E.beginExpedition(p, 'blooming-wilds', 3, 1000)
  const once = E.settleExpedition(begun.profile, begun.record, 'extracted', 2000)
  const twice = E.settleExpedition(once.profile, begun.record, 'extracted', 3000)
  assert.equal(once.profile.mapProgress['blooming-wilds'].completions, 1)
  assert.equal(twice.profile.mapProgress['blooming-wilds'].completions, 1)
  const dead = E.settleExpedition(E.beginExpedition(p, 'hollow-harvest', 4, 1000).profile, E.beginExpedition(p, 'hollow-harvest', 4, 1000).record, 'dead', 2000)
  assert.equal(dead.profile.mapProgress['hollow-harvest']?.completions ?? 0, 0)
})

await test('extraction and death rules are the same on seasonal maps: loot kept or lost, supplies returned', async () => {
  memory.clear()
  const store = await loadStore()
  store.gameActions.selectRift('blooming-wilds')
  const before = clone(store.getState().profile.stash)
  store.gameActions.startRun(7)
  store.gameActions.pickUp('bloom-essence', 3)
  store.gameActions.pickUp('living-wood', 2)
  store.gameActions.endRun('dead')
  const afterDeath = store.getState().profile.stash
  const sum = (items: { itemId: string; qty: number }[]) => Object.fromEntries(items.map((i) => [i.itemId, i.qty]))
  assert.deepEqual(sum(afterDeath), sum(before), 'death loses the loot and returns the carried draughts')
  store.gameActions.closeRun()
  store.gameActions.startRun(8)
  store.gameActions.pickUp('bloom-essence', 3)
  store.gameActions.pickUp('living-wood', 2)
  store.gameActions.endRun('extracted')
  const stash = store.getState().profile.stash
  assert.equal(stash.find((s) => s.itemId === 'bloom-essence')?.qty, 3)
  assert.equal(stash.find((s) => s.itemId === 'living-wood')?.qty, 2)
})

await test('old saves without map progress load with an empty record', () => {
  const v1 = { hunter: { classId: 'warrior', level: 4, xp: 10 }, stash: [{ itemId: 'healing-draught', qty: 2 }], equipment: { weapon: 'rusted-longsword' }, stats: { runs: 3, extractions: 1, deaths: 2, kills: 9, bossKills: 0 }, pending: [], processedExpeditions: [] }
  const { profile } = M.parseSave(v1)
  assert.deepEqual(profile.mapProgress, {})
  assert.equal(H.leadHero(profile).level, 4)
  const v2 = clone(profile) as unknown as Record<string, unknown>
  delete v2.mapProgress
  assert.deepEqual(M.parseSave(v2).profile.mapProgress, {})
  v2.mapProgress = { 'hollow-harvest': { completions: 2, bossDefeated: false }, junk: 'x', neg: { completions: -5 } }
  const clean = M.parseSave(v2).profile.mapProgress
  assert.deepEqual(clean['hollow-harvest'], { completions: 2, bossDefeated: false })
  assert.equal(clean.neg.completions, 0)
})

// ================================================================ status effects
await test('poison ticks, stacks to three, and can never kill', () => {
  const t = new S.StatusTracker()
  t.apply('poison', 0)
  assert.deepEqual(t.tick(1000), { lethal: 0, soft: 3 })
  t.apply('poison', 1000)
  t.apply('poison', 1000)
  t.apply('poison', 1000)
  assert.equal(t.stacks('poison', 1000), 3)
  assert.equal(t.tick(2000).soft, 9)
  assert.equal(t.tick(2000).soft, 0, 'a tick is paid once')
  assert.equal(S.STATUS_DEFS.poison.lethal, false)
  assert.equal(t.tick(20000).soft, 0, 'expired')
})

await test('burning is lethal fire damage and dashing puts it out', () => {
  const t = new S.StatusTracker()
  t.apply('burn', 0)
  const d = t.tick(1000)
  assert.equal(d.soft, 0)
  assert.equal(d.lethal, 6, 'two ticks of 3')
  t.extinguish()
  assert.equal(t.has('burn', 1000), false)
  assert.equal(t.tick(2000).lethal, 0)
})

await test('slow, curse and armor break change speed, damage taken and defense, and expire', () => {
  const t = new S.StatusTracker()
  assert.deepEqual(t.modifiers(0), { speedMult: 1, defenseMult: 1, damageTakenMult: 1, rooted: false })
  t.apply('slow', 0)
  t.apply('curse', 0)
  for (let i = 0; i < 5; i++) t.apply('armor-break', 0)
  const m = t.modifiers(100)
  assert.equal(m.speedMult, 0.6)
  assert.equal(m.damageTakenMult, 1.2)
  assert.ok(Math.abs(m.defenseMult - 0.88 ** 3) < 1e-9, 'armor break caps at three stacks')
  assert.deepEqual(t.modifiers(10000), { speedMult: 1, defenseMult: 1, damageTakenMult: 1, rooted: false })
  t.apply('slow', 20000)
  t.apply('slow', 21000)
  assert.equal(t.view(21000)[0].remainingMs, 2500, 're-applying refreshes the timer')
})

await test('three chills freeze for 1.2 seconds, then a 4 second guard stops freeze lock', () => {
  const t = new S.StatusTracker()
  assert.equal(t.apply('chill', 0), 'chill')
  assert.ok(Math.abs(t.modifiers(10).speedMult - 0.85) < 1e-9)
  t.apply('chill', 100)
  assert.ok(Math.abs(t.modifiers(110).speedMult - 0.85 ** 2) < 1e-9)
  assert.equal(t.apply('chill', 200), 'freeze')
  assert.equal(t.modifiers(300).rooted, true)
  assert.equal(t.stacks('chill', 300), 0, 'chill is consumed')
  assert.equal(t.modifiers(200 + 1200 - 1).rooted, true)
  assert.equal(t.modifiers(200 + 1200 + 1).rooted, false, 'the freeze ends')
  for (let i = 0; i < 6; i++) t.apply('chill', 1500 + i)
  assert.equal(t.has('freeze', 1600), false, 'no second freeze inside the guard window')
  assert.equal(t.modifiers(1600).rooted, false)
  const later = 200 + 1200 + 4000 + 10
  const results = [0, 1, 2].map((i) => t.apply('chill', later + i))
  assert.ok(results.includes('freeze'), 'can freeze again after the guard')
})

await test('status rolls follow their chance and a seeded roll is repeatable', () => {
  const onHit = [{ effect: 'poison' as const, chance: 0.4 }, { effect: 'slow' as const, chance: 1 }]
  assert.deepEqual(S.rollStatuses(onHit, () => 0.99), ['slow'])
  assert.deepEqual(S.rollStatuses(onHit, () => 0), ['poison', 'slow'])
  assert.deepEqual(S.rollStatuses(undefined, () => 0), [])
  const a = createRng(5), b = createRng(5)
  assert.deepEqual(S.rollStatuses(onHit, a), S.rollStatuses(onHit, b))
  let hits = 0
  const r = createRng(11)
  for (let i = 0; i < 4000; i++) if (S.rollStatuses([{ effect: 'burn', chance: 0.4 }], r).length) hits++
  assert.ok(Math.abs(hits / 4000 - 0.4) < 0.03)
})

await test('line of sight blocks ranged shots behind solid tiles', () => {
  const m = generateRiftMap(getRift('blooming-wilds'), 3)
  const idx = m.solid.findIndex((s, i) => s && !m.solid[i + 1] && !m.solid[i - 1] && i % m.width > 3 && i % m.width < m.width - 3)
  const x = (idx % m.width) * 32 + 16, y = Math.floor(idx / m.width) * 32 + 16
  assert.equal(hasLineOfSight(m.solid, m.width, 32, x - 64, y, x + 64, y), false)
  assert.equal(hasLineOfSight(m.solid, m.width, 32, m.playerStart.x, m.playerStart.y, m.playerStart.x + 20, m.playerStart.y), true)
})

// ================================================================ art, Forest unchanged, UI
const canvasLib = await import('@napi-rs/canvas').catch(() => null)
const { drawMobSheet, MOB_FRAMES, MOB_ART } = await import('../src/game/phaser/art/monsters')
const { SEASON_MOB_ART } = await import('../src/game/phaser/art/seasons/monsters')
const { OBJECT_ART, drawObjectSheet } = await import('../src/game/phaser/art/objects')
const { SEASON_OBJECT_ART, seasonKey } = await import('../src/game/phaser/art/seasons')
const { drawGround, LT } = await import('../src/game/phaser/art/ground')
const { drawTreantSheet } = await import('../src/game/phaser/art/treant')

type Ctx = import('../src/game/phaser/art/draw').Ctx
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex').slice(0, 16)
const pixels = (w: number, h: number, draw: (ctx: Ctx) => void) => {
  const c = canvasLib!.createCanvas(w, h)
  const ctx = c.getContext('2d') as unknown as Ctx
  draw(ctx)
  return Buffer.from((c.getContext('2d') as unknown as CanvasRenderingContext2D).getImageData(0, 0, w, h).data)
}
const opaque = (buf: Buffer, w: number, x0: number, y0: number, cw: number, ch: number) => {
  let count = 0
  for (let y = y0; y < y0 + ch; y++) for (let x = x0; x < x0 + cw; x++) if (buf[(y * w + x) * 4 + 3] > 0) count++
  return count
}

if (!canvasLib) console.warn('  skip  pixel tests (@napi-rs/canvas is not installed)')
else {
  await test('every seasonal monster sheet has nine real, animated frames with no clipped art', () => {
    assert.equal(SEASON_MOB_ART.length, 12)
    const hashes = new Set<string>()
    for (const art of SEASON_MOB_ART) {
      const w = art.cellW * MOB_FRAMES
      const buf = pixels(w, art.cellH, (ctx) => drawMobSheet(ctx, art))
      hashes.add(sha(buf))
      const frameHashes = new Set<string>()
      for (let f = 0; f < MOB_FRAMES; f++) {
        const count = opaque(buf, w, f * art.cellW, 0, art.cellW, art.cellH)
        assert.ok(count >= 60, `${art.key} frame ${f} is nearly empty (${count})`)
        // The outermost ring of each cell may only hold outline colour, never art.
        const edge: string[] = []
        for (let i = 0; i < art.cellW; i++) for (const y of [0, art.cellH - 1]) {
          const o = ((y * w) + f * art.cellW + i) * 4
          if (buf[o + 3] > 0 && !(buf[o] === 8 && buf[o + 1] === 11 && buf[o + 2] === 19)) edge.push(`${i},${y}`)
        }
        assert.equal(edge.length, 0, `${art.key} f${f} touches the top or bottom edge: ${edge.slice(0, 4).join(' ')}`)
        frameHashes.add(sha(buf.subarray((f * art.cellW) * 4, (f * art.cellW) * 4 + 4)) + count)
      }
      assert.ok(frameHashes.size >= 5, `${art.key} frames barely change`)
      assert.ok(art.anchorY > 0.6 && art.anchorY < 1, art.key)
      assert.ok(art.body.ox + art.body.w <= art.cellW && art.body.oy + art.body.h <= art.cellH, `${art.key} body box`)
    }
    assert.equal(hashes.size, 12, 'every monster looks different')
  })

  await test('each season has its own world art: trees, bushes, rocks and four landmark props', () => {
    for (const theme of ['spring', 'summer', 'autumn', 'winter'] as const) {
      const own = SEASON_OBJECT_ART.filter((a) => a.key.startsWith(`${theme}-`))
      assert.equal(own.length, 11, theme)
      for (const kind of ['tree', 'bush', 'rock'] as const) for (let v = 0; v < 3; v++) assert.ok(SEASON_OBJECT_ART.some((a) => a.key === seasonKey(theme, kind, v)), `${theme} ${kind} ${v}`)
      for (const letter of 'abcd') assert.ok(own.some((a) => a.key === `${theme}-prop-${letter}`), `${theme} prop ${letter}`)
      for (const art of own) {
        const buf = pixels(art.w * art.frames, art.h, (ctx) => drawObjectSheet(ctx, art))
        assert.ok(opaque(buf, art.w * art.frames, 0, 0, art.w, art.h) > 60, art.key)
        assert.ok(art.baseY > 0 && art.baseY <= art.h, art.key)
      }
    }
    const keys = SEASON_OBJECT_ART.map((a) => a.key)
    assert.equal(new Set(keys).size, keys.length)
    assert.equal(keys.length, 44)
  })

  await test('each season paints a different ground and the maps use only art that exists', () => {
    const shots = IDS.map((id) => {
      const m = generateRiftMap(getRift(id), 4)
      const w = m.width * LT, h = m.height * LT
      const buf = pixels(w, h, (ctx) => drawGround(ctx, m))
      assert.ok(opaque(buf, w, 0, 0, w, h) === w * h, `${id} ground has holes`)
      const keys = new Set(SEASON_OBJECT_ART.map((a) => a.key))
      const theme = m.biome!
      for (const t of m.trees) assert.ok(keys.has(seasonKey(theme, 'tree', t.variant)))
      for (const b of m.bushes) assert.ok(keys.has(seasonKey(theme, 'bush', b.variant)))
      for (const r of m.rocks) assert.ok(keys.has(seasonKey(theme, 'rock', r.variant)))
      for (const p of m.props) assert.ok(keys.has(`${theme}-prop-${p.kind.slice(-1)}`), p.kind)
      return sha(buf)
    })
    assert.equal(new Set(shots).size, 4)
  })

  await test('FORGOTTEN FOREST IS UNCHANGED: map data, ground, every world sprite, every monster and the Ancient Treant match their pre-season fingerprints', () => {
    const PINNED: Record<string, string> = {
  'map-1': '265c88d9fb907e09',
  'map-2': '205e139ffa38702b',
  'map-3': '216183337dbb0e2d',
  'map-7': '8600682f01ecd1d3',
  'map-42': '7706363fa21ff842',
  'ground-5': 'bd2cfe358aba5e91',
  'obj-tree-0': '9f52c647eed8da26',
  'obj-tree-1': 'b7f0c729e05821a2',
  'obj-tree-2': 'c36d61acfaaee8cc',
  'obj-tree-3': '6cc48ccc8098e0b4',
  'obj-bush-0': '27315e1a2f571e09',
  'obj-bush-1': '10f7dd14b667a7d3',
  'obj-bush-2': 'b56149507551e3dc',
  'obj-rock-0': '06a570cd4451d2de',
  'obj-rock-1': '40ffcab5d40a35d8',
  'obj-rock-2': 'e7232dd0250ad8c9',
  'obj-ruin-wall': 'f200770822afd935',
  'obj-ruin-wall-broken': '138c0a3657c76720',
  'obj-ruin-pillar': 'e0df831f90e47486',
  'obj-ruin-pillar-broken': '06b2473d615443c4',
  'obj-ruin-rubble': '4faaff79c367bc50',
  'obj-grave-0': 'c6ffb3e26400c65a',
  'obj-grave-1': '7282da0ab3f1d69e',
  'obj-brazier': '30c2afc046196503',
  'obj-obelisk': '4d2f482d89b2e792',
  'obj-stump': '4d51752415fd4609',
  'obj-log': '557af2700b683391',
  'obj-mushrooms-0': 'cf4fb15b0e3a05c9',
  'obj-mushrooms-1': '2a0c916b2486ba10',
  'obj-chest': '3c0b688dbfd8e388',
  'obj-loot-bag': 'f115c54c9978da6f',
  'obj-well': '5e5572eb4cfa89a8',
  'obj-statue': '5fe2f4f82b9abccc',
  'obj-standing-stone-0': 'cdc277fd4c4de96c',
  'obj-standing-stone-1': '19334b831abb3d29',
  'obj-campfire': '0463b0268e5af356',
  'obj-tent': 'ab3273ceabf1115e',
  'obj-root-spike': 'a909d41224b4302d',
  'obj-portal-base': 'e616fb2d87d839a3',
  'obj-portal-vortex': '6c61bc63fdf082cd',
  'mob-mob-wolf': '3490a7ad79c4e651',
  'mob-mob-goblin': '87aae776db1d4809',
  'mob-mob-revenant': 'a1dfe2fa9b359b05',
  'treant-false': '758a4ff3d1eb3144',
  'treant-true': '95fd177ad2bf080a',
    }
    const got: Record<string, string> = {}
    const forest = getRift('forgotten-forest')
    for (const s of [1, 2, 3, 7, 42]) got[`map-${s}`] = sha(Buffer.from(JSON.stringify(generateRiftMap(forest, s))))
    const m = generateRiftMap(forest, 5)
    got['ground-5'] = sha(pixels(m.width * LT, m.height * LT, (ctx) => drawGround(ctx, m)))
    for (const a of OBJECT_ART) got[`obj-${a.key}`] = sha(pixels(a.w * a.frames, a.h, (ctx) => drawObjectSheet(ctx, a)))
    for (const a of MOB_ART) got[`mob-${a.key}`] = sha(pixels(a.cellW * MOB_FRAMES, a.cellH, (ctx) => drawMobSheet(ctx, a)))
    for (const e of [false, true]) got[`treant-${e}`] = sha(pixels(64 * 12, 72, (ctx) => drawTreantSheet(ctx, e)))
    assert.deepEqual(got, PINNED)
  })
}

await test('Ancient Treant data and boss config are untouched, and the Forest Rift entry is exactly as before', () => {
  const treant = MONSTERS.find((m) => m.id === 'ancient-treant')!
  assert.equal(treant.maxHp, 560)
  assert.equal(treant.attack, 24)
  assert.equal(MONSTERS.length, 4, 'the Forest roster is still four monsters')
  const forest = getRift('forgotten-forest')
  assert.equal(forest.theme, undefined)
  assert.equal(forest.bossId, 'ancient-treant')
  assert.deepEqual([forest.width, forest.height, forest.monsterCount, forest.instabilitySeconds], [72, 52, 28, 600])
  assert.ok(generateRiftMap(forest, 1).boss, 'the Forest still has its boss arena')
  assert.equal(generateRiftMap(forest, 1).biome, undefined)
})

await test('every season monster resolves through getMonster and the Forest list was not extended', () => {
  for (const m of SEASON_MONSTERS) assert.equal(getMonster(m.id), m)
  assert.ok(!MONSTERS.some((m) => SEASON_MONSTERS.some((s) => s.id === m.id)))
  assert.equal(ITEMS.filter((i) => MATERIALS.includes(i.id)).length, 8)
})

await test('the World page shows every map with locked and unlocked states, requirements, rewards and monsters', () => {
  const page = readFileSync('src/pages/WorldPage.tsx', 'utf8')
  for (const word of ['useUnlock', 'Unlocked', 'Locked', 'Recommended level', 'Recommended Power', 'Exclusive materials', 'Monsters', 'To unlock', 'Difficulty', 'recommendation(']) assert.ok(page.includes(word), word)
  assert.ok(readFileSync('src/App.tsx', 'utf8').includes('path="world"'))
  assert.ok(readFileSync('src/components/layout/Navbar.tsx', 'utf8').includes("'/world'"))
  assert.ok(readFileSync('src/components/game/ExpeditionControls.tsx', 'utf8').includes('useUnlock'))
})

await test('season modules never touch wallets, payments or the chain', () => {
  const files = walk('src/game').filter((f) => /season|status|mapProgress/i.test(f)).concat(['src/pages/WorldPage.tsx', 'src/game/phaser/projectiles.ts', 'src/game/phaser/atmosphere.ts'])
  for (const f of files) assert.ok(!/wagmi|viem|connectkit|@\/chain|\.\.\/chain|usdc|presale/i.test(readFileSync(f, 'utf8')), f)
})

await test('monster notes and recommendations read from real data', () => {
  assert.deepEqual(V.monsterNotes(getMonster('bloom-sprite')), ['Ranged shots', 'Heals nearby monsters', 'Slowed 50%'])
  assert.ok(V.monsterNotes(getMonster('sand-raider')).includes('Strikes twice'))
  assert.ok(V.monsterNotes(getMonster('hollow-knight')).includes('Heavy armor'))
  assert.deepEqual(V.monsterNotes(getMonster('dire-wolf')), [])
})

console.log(`${passed} tests passed`)
