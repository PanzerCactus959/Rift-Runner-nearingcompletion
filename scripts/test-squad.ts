/**
 * Stage 3 tests: Hero ownership, the four-slot squad, Squad Power, save migration and old-save
 * compatibility. Run with: bun run test:squad (also part of bun run test:game)
 */
import assert from 'node:assert/strict'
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

const H = await import('../src/game/systems/heroes')
const P = await import('../src/game/systems/power')
const M = await import('../src/game/systems/saveMigration')
const E = await import('../src/game/systems/expedition')
const { computeStats } = await import('../src/game/systems/character')
const { POWER_CONFIG } = await import('../src/game/data/powerConfig')
const { TEST_DEFAULT_HEROES, STARTER_HERO_ID } = await import('../src/game/data/heroDefaults')
const { ITEMS, STARTER_EQUIPMENT, getItem } = await import('../src/game/data/items')
const { HUNTER_CLASSES } = await import('../src/game/data/hunters')
const { PLAYER_COMBAT } = await import('../src/game/systems/combat')
const { createRng } = await import('../src/game/systems/rng')
type Profile = import('../src/game/types').Profile
type Rarity = import('../src/game/types').Rarity
type HunterClassId = import('../src/game/types').HunterClassId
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

const V1 = 'rift-runners:profile:v1'
const V2 = 'rift-runners:profile:v2'
let n = 0
/** Loads the store as a fresh page would, with whatever is in `memory`. */
async function loadStore(): Promise<Store> {
  const specifier = `../src/game/state/store.ts?squad${++n}`
  return (await import(specifier)) as Store
}
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T
const total = (items: { itemId: string; qty: number }[], id: string) => items.filter((s) => s.itemId === id).reduce((a, s) => a + s.qty, 0)

/** A real v1 save, exactly as Phases 1 to 4 wrote it. */
const v1Save = (over: Record<string, unknown> = {}) => ({
  hunter: { classId: 'warrior', level: 1, xp: 0 },
  stash: [{ itemId: 'healing-draught', qty: 3 }, { itemId: 'worn-boots', qty: 1 }, { itemId: 'iron-cap', qty: 1 }],
  equipment: { weapon: 'rusted-longsword', armor: 'padded-jerkin' },
  stats: { runs: 0, extractions: 0, deaths: 0, kills: 0, bossKills: 0 },
  pending: [] as unknown[],
  processedExpeditions: [] as string[],
  ...over,
})
const midGame = () =>
  v1Save({
    hunter: { classId: 'warrior', level: 6, xp: 123 },
    stash: [
      { itemId: 'healing-draught', qty: 5 },
      { itemId: 'rift-shard', qty: 7 },
      { itemId: 'riftforged-blade', qty: 1 },
      { itemId: 'treant-heartwood', qty: 2 },
    ],
    equipment: { weapon: 'hollow-greataxe', armor: 'treantbark-armor', helm: 'wardens-helm', boots: 'mistwalker-boots', trinket: 'emberheart-ring' },
    stats: { runs: 9, extractions: 6, deaths: 3, kills: 120, bossKills: 2 },
    processedExpeditions: ['exp-a', 'exp-b'],
    lastExpedition: { id: 'exp-b', riftId: 'forgotten-forest', outcome: 'extracted', kills: 14, xp: 400, bossDefeated: true, value: 300, pendingStacks: 0, at: 5 },
  })

const grant = (p: Profile, classId: HunterClassId, rarity: Rarity = 'common') => H.grantHero(p, classId, rarity, 1)

console.log('Hero ownership')
await test('a new profile owns only the Warrior, in squad slot 0, with the starter kit', () => {
  const p = M.defaultProfile()
  assert.equal(p.version, 2)
  assert.deepEqual(p.heroes.map((h) => h.classId), ['warrior'])
  assert.equal(p.heroes[0].id, STARTER_HERO_ID)
  assert.equal(p.heroes[0].source, 'starter')
  assert.deepEqual(p.heroes[0].equipment, STARTER_EQUIPMENT)
  assert.deepEqual(p.squad, [STARTER_HERO_ID, null, null, null])
  assert.equal(TEST_DEFAULT_HEROES.length, 0, 'no extra Heroes are owned unless explicitly configured')
  assert.deepEqual(H.validateProfile(p), [])
})
await test('the other four Heroes are not owned and not in the squad until added', async () => {
  memory.clear()
  const store = await loadStore()
  const owned = new Set(store.getState().profile.heroes.map((h) => h.classId))
  for (const id of ['assassin', 'mage', 'ranger', 'guardian'] as const) assert.ok(!owned.has(id), id)
})
await test('the collection can hold several Heroes, including copies of a class, each with its own id', () => {
  let p = M.defaultProfile()
  for (const c of ['mage', 'mage', 'ranger', 'warrior'] as const) p = grant(p, c).profile
  assert.equal(p.heroes.length, 5)
  assert.equal(new Set(p.heroes.map((h) => h.id)).size, 5)
  assert.ok(p.heroes.some((h) => h.id === 'hero-mage-2'))
  assert.equal(H.heroName(p.heroes.find((h) => h.id === 'hero-mage-2') as never), 'Mage 2')
  assert.deepEqual(H.validateProfile(p), [])
})
await test('each Hero has its own gear and level; the Secure Inventory is shared', () => {
  let p = M.defaultProfile()
  const g = grant(p, 'mage', 'rare')
  p = { ...g.profile, stash: [...g.profile.stash, { itemId: 'apprentice-staff', qty: 1 }] }
  const eq = H.equipOnHero(p, g.hero.id, 'apprentice-staff')
  assert.ok(eq.ok)
  if (!eq.ok) return
  assert.equal(H.findHero(eq.profile, g.hero.id)?.equipment.weapon, 'apprentice-staff')
  assert.equal(H.findHero(eq.profile, STARTER_HERO_ID)?.equipment.weapon, 'rusted-longsword', 'the Warrior keeps its own weapon')
  assert.equal(total(eq.profile.stash, 'apprentice-staff'), 0, 'the item left the shared stash')
  const off = H.unequipFromHero(eq.profile, g.hero.id, 'weapon')
  assert.ok(off.ok && total(off.profile.stash, 'apprentice-staff') === 1)
})
await test('class rules: shields and weapons must suit the class; all original Warrior gear still fits', () => {
  const p = M.defaultProfile()
  const warrior = H.leadHero(p)
  for (const item of ITEMS.filter((i) => !i.devOnly && i.kind === 'equipment')) assert.equal(H.equipBlocker(warrior, item), null, `${item.id} must stay equippable by the Warrior`)
  const mage = H.createHero('m', 'mage')
  const ranger = H.createHero('r', 'ranger')
  const guardian = H.createHero('g', 'guardian')
  assert.match(H.equipBlocker(warrior, getItem('hunters-bow')) ?? '', /cannot use bows/)
  assert.match(H.equipBlocker(mage, getItem('oak-buckler')) ?? '', /cannot carry shields/)
  assert.match(H.equipBlocker(mage, getItem('rusted-longsword')) ?? '', /swords/)
  assert.equal(H.equipBlocker(mage, getItem('riftwood-staff')), null)
  assert.equal(H.equipBlocker(ranger, getItem('wardens-longbow')), null)
  assert.equal(H.equipBlocker(guardian, getItem('wardens-bulwark')), null)
  assert.equal(H.equipBlocker(warrior, getItem('plate-cuirass')), null, 'armor has no class rule')
})

console.log('Squad rules')
const withAll = () => {
  let p = M.defaultProfile()
  for (const c of ['assassin', 'mage', 'ranger', 'guardian', 'mage'] as const) p = grant(p, c).profile
  return p
}
await test('four slots: the lead plus three supports can be filled', () => {
  let p = withAll()
  assert.equal(p.squad.length, 4)
  for (const [slot, id] of [[1, 'hero-assassin-1'], [2, 'hero-mage-1'], [3, 'hero-ranger-1']] as const) {
    const r = H.assignSquadSlot(p, slot, id)
    assert.ok(r.ok, `${id}: ${!r.ok ? r.reason : ''}`)
    if (r.ok) p = r.profile
  }
  assert.deepEqual(p.squad, [STARTER_HERO_ID, 'hero-assassin-1', 'hero-mage-1', 'hero-ranger-1'])
  assert.deepEqual(H.validateProfile(p), [])
  assert.equal(H.squadHeroes(p).length, 4)
  const bad = H.assignSquadSlot(p, 4, 'hero-guardian-1')
  assert.ok(!bad.ok)
})
await test('the lead slot must hold a playable Hero and can never be empty', () => {
  const p = withAll()
  const r = H.assignSquadSlot(p, 0, 'hero-mage-1')
  assert.ok(!r.ok && /cannot lead yet/.test(r.reason))
  const c = H.clearSquadSlot(p, 0)
  assert.ok(!c.ok)
  assert.ok(H.clearSquadSlot(H.assignSquadSlot(p, 1, 'hero-mage-1').ok ? (H.assignSquadSlot(p, 1, 'hero-mage-1') as { profile: Profile }).profile : p, 1).ok)
})
await test('the same Hero can never fill two slots: moving it swaps places', () => {
  let p = withAll()
  p = (H.assignSquadSlot(p, 1, 'hero-assassin-1') as { profile: Profile }).profile
  p = (H.assignSquadSlot(p, 2, 'hero-mage-1') as { profile: Profile }).profile
  const moved = H.assignSquadSlot(p, 2, 'hero-assassin-1')
  assert.ok(moved.ok)
  if (!moved.ok) return
  assert.deepEqual(moved.profile.squad.slice(1, 3), ['hero-mage-1', 'hero-assassin-1'])
  assert.equal(new Set(moved.profile.squad.filter(Boolean)).size, moved.profile.squad.filter(Boolean).length)
})
await test('two Heroes of one class cannot be in the squad together', () => {
  let p = withAll()
  p = (H.assignSquadSlot(p, 1, 'hero-mage-1') as { profile: Profile }).profile
  const second = H.assignSquadSlot(p, 2, 'hero-mage-2')
  assert.ok(!second.ok && /one of each class/i.test(second.reason))
  const replace = H.assignSquadSlot(p, 1, 'hero-mage-2')
  assert.ok(replace.ok, 'replacing the same-class Hero in its own slot is allowed')
  const dupWarrior = grant(p, 'warrior').profile
  assert.ok(!H.assignSquadSlot(dupWarrior, 1, 'hero-warrior-1').ok, 'a second Warrior cannot join the Warrior lead')
})
await test('no sequence of squad edits can break the rules (500 random edits)', () => {
  const rng = createRng(2024)
  let p = withAll()
  for (let i = 0; i < 500; i++) {
    const slot = Math.floor(rng() * 5) - (rng() < 0.05 ? 0 : 0)
    const hero = p.heroes[Math.floor(rng() * p.heroes.length)]
    const r = rng() < 0.2 ? H.clearSquadSlot(p, slot) : H.assignSquadSlot(p, slot, hero.id)
    if (r.ok) p = r.profile
    assert.deepEqual(H.validateProfile(p), [], `after edit ${i}`)
  }
})
await test('validation reports every kind of broken squad', () => {
  const base = withAll()
  const bad = (squad: (string | null)[]): string[] => H.validateProfile({ ...base, squad })
  assert.ok(bad([STARTER_HERO_ID, STARTER_HERO_ID, null, null]).some((e) => /twice/.test(e)))
  assert.ok(bad([STARTER_HERO_ID, 'hero-mage-1', 'hero-mage-2', null]).some((e) => /two mage/.test(e)))
  assert.ok(bad([null, 'hero-mage-1', null, null]).some((e) => /lead slot is empty/.test(e)))
  assert.ok(bad(['hero-mage-1', null, null, null]).some((e) => /not playable/.test(e)))
  assert.ok(bad([STARTER_HERO_ID, 'ghost', null, null]).some((e) => /unknown Hero/.test(e)))
  assert.ok(bad([STARTER_HERO_ID, null, null]).some((e) => /4 slots/.test(e)))
  assert.ok(H.validateProfile({ ...base, heroes: base.heroes.map((h, i) => (i === 0 ? { ...h, level: 99 } : h)) }).some((e) => /level/.test(e)))
})
await test('the squad is locked while a Rift is active, and editing works after', async () => {
  memory.clear()
  const store = await loadStore()
  const { gameActions, getState } = store
  gameActions.grantDevHero('mage', 'common')
  assert.ok(gameActions.setSquadSlot(1, 'hero-mage-1').ok)
  gameActions.startRun(5)
  assert.ok(!gameActions.setSquadSlot(2, 'hero-mage-1').ok)
  assert.ok(!gameActions.clearSquadSlot(1).ok)
  assert.equal(gameActions.grantDevHero('ranger', 'common'), null, 'no Hero grants during a Rift')
  gameActions.endRun('dead')
  gameActions.closeRun()
  assert.ok(gameActions.clearSquadSlot(1).ok)
  assert.deepEqual(getState().profile.squad.slice(1), [null, null, null])
})

console.log('Squad Power')
const hero = (classId: HunterClassId, level = 1, rarity: Rarity = 'common', equipment = {}) => H.createHero(`t-${classId}`, classId, { level, rarity, equipment })
await test('the baseline Hero scores exactly 100 and the calibration table is reproduced', () => {
  const baseline = H.createHero('b', 'warrior', { equipment: STARTER_EQUIPMENT })
  assert.equal(P.heroPower(baseline), 100)
  assert.equal(POWER_CONFIG.baselinePower, 100)
  const starter = (lv: number) => P.heroPower(hero('warrior', lv, 'common', STARTER_EQUIPMENT))
  assert.deepEqual([3, 5, 8, 10, 20, 30].map(starter), [133, 174, 263, 325, 506, 688])
  const bare = (c: HunterClassId) => P.heroPower(hero(c))
  assert.deepEqual((['assassin', 'mage', 'ranger', 'guardian'] as const).map(bare), [61, 65, 67, 80])
  let p = M.defaultProfile()
  for (const c of ['assassin', 'mage', 'ranger'] as const) {
    const g = grant(p, c)
    p = (H.assignSquadSlot(g.profile, p.squad.indexOf(null), g.hero.id) as { profile: Profile }).profile
  }
  assert.equal(P.squadPower(p), 170, 'the lead with the aura of three bare L1 supports')
  assert.equal(P.squadPower(p), P.powerOfStats(P.expeditionStats(p)))
})
await test('power grows with level, with rarity and with gear, for every class', () => {
  for (const c of HUNTER_CLASSES) {
    let last = 0
    for (let lv = 1; lv <= 30; lv++) {
      const v = P.heroPower(hero(c.id, lv))
      assert.ok(v >= last, `${c.id} level ${lv}`)
      last = v
    }
    const byRarity = (['common', 'uncommon', 'rare', 'epic', 'legendary'] as const).map((r) => P.heroPower(hero(c.id, 10, r)))
    for (let i = 1; i < byRarity.length; i++) assert.ok(byRarity[i] > byRarity[i - 1], `${c.id} rarity ${i}: ${byRarity.join(',')}`)
  }
  for (const item of ITEMS.filter((i) => i.kind === 'equipment' && i.slot)) {
    const s = item.stats ?? {}
    if (!((s.attack ?? 0) > 0 || (s.maxHp ?? 0) > 0 || (s.defense ?? 0) > 0 || (s.critChance ?? 0) > 0)) continue
    const eq = { [item.slot as string]: item.id }
    const before = P.heroPower(hero('warrior', 10))
    const after = P.heroPower(hero('warrior', 10, 'common', eq))
    // Items that trade speed for attack never lose power: speed is not part of it.
    assert.ok(after >= before, `${item.id}: ${before} -> ${after}`)
  }
})
await test("an item's marginal power equals the power with it minus the power without it", () => {
  const h = hero('warrior', 8, 'rare', { weapon: 'riftforged-blade', armor: 'thornweave-mail', helm: 'wardens-helm', trinket: 'bone-charm', boots: 'mistwalker-boots' })
  const b = P.heroPowerBreakdown(h)
  assert.equal(b.power, P.heroPower(h))
  assert.equal(b.items.length, 5)
  for (const it of b.items) {
    const without = { ...h.equipment }
    delete without[it.slot]
    assert.equal(it.marginal, b.power - P.heroPower({ ...h, equipment: without }), it.slot)
    assert.ok(it.marginal >= 0)
  }
  // The breakdown parts add up to the final stats.
  for (const k of ['attack', 'maxHp', 'defense', 'maxStamina'] as const) {
    assert.equal(Math.round(b.parts.base[k] + b.parts.growth[k] + b.parts.rarity[k] + b.parts.equipment[k]), b.parts.final[k], k)
  }
  assert.equal(b.parts.final.attack, computeStats(h, h.equipment, 'rare').attack)
})
await test('only Heroes in the squad count: owning more Heroes or reserves never changes Squad Power', () => {
  const p0 = M.defaultProfile()
  const base = P.squadPower(p0)
  let p = p0
  for (const c of ['assassin', 'mage', 'ranger', 'guardian', 'warrior', 'mage'] as const) p = grant(p, c, 'legendary').profile
  assert.equal(P.squadPower(p), base, 'six legendary Heroes in reserve add nothing')
  const slot = H.assignSquadSlot(p, 1, 'hero-mage-1')
  assert.ok(slot.ok)
  if (!slot.ok) return
  const withSupport = P.squadPower(slot.profile)
  assert.ok(withSupport > base, 'a support raises Squad Power')
  assert.equal(withSupport, P.powerOfStats(P.expeditionStats(slot.profile)), 'Squad Power is the power of the lead with the aura')
  const out = H.clearSquadSlot(slot.profile, 1)
  assert.ok(out.ok && P.squadPower(out.profile) === base, 'removing the support removes its power')
  const b = P.squadPowerBreakdown(slot.profile)
  assert.equal(b.slots[0].role, 'lead')
  assert.equal(b.leadPower, base)
  assert.equal(b.supportBonus, withSupport - base)
  assert.equal(b.slots[1].contribution, withSupport - base, 'with one support its contribution is the whole bonus')
  assert.ok(b.slots[1].aura.attack > 0 && b.slots[1].aura.maxHp > 0)
  assert.equal(b.slots[2].heroId, null)
  assert.equal(b.slots[2].contribution, 0)
  assert.equal(b.total, P.squadPower(slot.profile))
  assert.equal(b.ratio, b.total / 100)
})
await test('power recalculates at once: equipping, levelling and changing the squad all change the number', async () => {
  memory.clear()
  const store = await loadStore()
  const { gameActions, getState } = store
  const power = () => P.squadPower(getState().profile)
  const start = power()
  assert.equal(start, 100)
  gameActions.grantDevItem('plate-cuirass', 1)
  gameActions.equip('plate-cuirass')
  const geared = power()
  assert.ok(geared > start, `${start} -> ${geared}`)
  gameActions.grantDevHero('guardian', 'epic')
  assert.ok(gameActions.setSquadSlot(1, 'hero-guardian-1').ok)
  assert.ok(power() > geared)
  gameActions.startRun(1)
  gameActions.recordKill('Ancient Treant', 2000)
  gameActions.endRun('dead')
  assert.ok(power() > geared, 'XP from the run levelled the squad up')
  gameActions.closeRun()
  const level = H.leadHero(getState().profile).level
  assert.ok(level > 1)
})
await test('Squad Power has one source: only systems/power.ts holds the formula, and the UI reads the same function', () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f)
      return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') || p.endsWith('.tsx') ? [p] : []
    })
  const files = [...walk('src/game'), ...walk('src/components'), ...walk('src/pages')].filter((f) => !f.includes('/phaser/art/'))
  const users = (needle: string) => files.filter((f) => readFileSync(f, 'utf8').includes(needle)).map((f) => f.replace('src/', '')).sort()
  // seasonBalance.ts reads the crit multiplier for expected damage in its combat model. It scores power only through power.ts.
  assert.deepEqual(users('critMultiplier'), ['game/data/powerConfig.ts', 'game/systems/power.ts', 'game/systems/seasonBalance.ts'])
  assert.deepEqual(users('effectiveHpOf'), ['game/systems/power.ts'])
  assert.deepEqual(users('POWER_SCALE'), ['game/systems/power.ts'])
  assert.ok(readFileSync('src/game/state/hooks.ts', 'utf8').includes('squadPowerBreakdown'))
  const p = withAll()
  assert.equal(P.squadPowerBreakdown(p).total, P.squadPower(p))
  assert.equal(POWER_CONFIG.critMultiplier, 1.75)
  assert.equal(PLAYER_COMBAT.attackCooldownMs > 0, true)
})
await test('combat link: Squad Power is the power of the stats the lead fights with, for any squad', () => {
  const squads: [HunterClassId, Rarity][][] = [
    [['assassin', 'common'], ['mage', 'common'], ['ranger', 'common']],
    [['guardian', 'rare'], ['mage', 'epic']],
    [['ranger', 'legendary'], ['guardian', 'legendary'], ['assassin', 'legendary']],
    [],
  ]
  for (const level of [1, 10, 20]) {
    for (const supports of squads) {
      let p: Profile = M.defaultProfile()
      p = { ...p, heroes: p.heroes.map((h) => ({ ...h, level })) }
      supports.forEach(([c, r], i) => {
        const g = H.grantHero(p, c, r, 1)
        const withLevel = { ...g.profile, heroes: g.profile.heroes.map((h) => (h.id === g.hero.id ? { ...h, level } : h)) }
        p = (H.assignSquadSlot(withLevel, i + 1, g.hero.id) as { profile: Profile }).profile
      })
      const combat = P.powerOfStats(P.expeditionStats(p))
      assert.equal(P.squadPower(p), combat, `level ${level}, ${supports.length} supports`)
      assert.ok(P.squadPower(p) >= P.heroPower(H.leadHero(p)), 'supports never lower the lead')
    }
  }
})
await test('with no supports the Warrior fights with exactly its old stats (Forgotten Forest is unchanged)', () => {
  const p = M.defaultProfile()
  assert.deepEqual(P.expeditionStats(p), computeStats({ classId: 'warrior', level: 1, xp: 0 }, STARTER_EQUIPMENT))
  assert.deepEqual(P.supportAura(p), { attack: 0, maxHp: 0, defense: 0 })
  assert.equal(P.expeditionStats(p).maxHp, 130)
  assert.equal(P.expeditionStats(p).attack, 17)
})
await test('supports add their share to the lead in a Rift and the run starts with those stats', async () => {
  memory.clear()
  const { gameActions, getState } = await loadStore()
  gameActions.grantDevHero('guardian', 'common')
  assert.ok(gameActions.setSquadSlot(1, 'hero-guardian-1').ok)
  const aura = P.supportAura(getState().profile)
  assert.ok(aura.maxHp > 0 && aura.defense > 0)
  gameActions.startRun(3)
  assert.equal(getState().run.maxHp, 130 + aura.maxHp)
  assert.deepEqual(getState().run.heroIds, [STARTER_HERO_ID, 'hero-guardian-1'])
})
await test('XP is shared: the lead gets all of it, supports get half, reserves get none, and it is applied once', async () => {
  memory.clear()
  const { gameActions, getState } = await loadStore()
  gameActions.grantDevHero('mage', 'common')
  gameActions.grantDevHero('ranger', 'common')
  assert.ok(gameActions.setSquadSlot(1, 'hero-mage-1').ok)
  gameActions.startRun(8)
  gameActions.recordKill('Test', 30)
  gameActions.endRun('extracted')
  const p = getState().profile
  const xpOf = (id: string) => (H.findHero(p, id) as { level: number; xp: number })
  assert.equal(xpOf(STARTER_HERO_ID).xp, 30)
  assert.equal(xpOf('hero-mage-1').xp, 15)
  assert.equal(xpOf('hero-ranger-1').xp, 0, 'a reserve Hero earns nothing')
  assert.deepEqual(getState().run.settlement?.heroXp.map((g) => [g.heroId, g.gained]), [[STARTER_HERO_ID, 30], ['hero-mage-1', 15]])
  gameActions.endRun('extracted')
  assert.equal(xpOf(STARTER_HERO_ID).xp, 30, 'a second settlement changes nothing')
  const record = { id: 'dup', riftId: 'forgotten-forest', seed: 1, carried: [], loot: [], kills: 0, xp: 40, bossDefeated: false, startedAt: 0, heroIds: [STARTER_HERO_ID, 'hero-mage-1'] }
  const a = E.settleExpedition(p, record, 'dead', 5)
  const b = E.settleExpedition(a.profile, record, 'dead', 6)
  assert.deepEqual(b.profile, a.profile)
})

console.log('Save migration')
const itemTotals = (p: Profile) => {
  const t = new Map<string, number>()
  const add = (id: string, q: number) => t.set(id, (t.get(id) ?? 0) + q)
  p.stash.forEach((s) => add(s.itemId, s.qty))
  p.pending.forEach((s) => add(s.itemId, s.qty))
  p.heroes.forEach((h) => Object.values(h.equipment).forEach((id) => add(id, 1)))
  return Object.fromEntries([...t.entries()].sort())
}
const v1Totals = (v1: ReturnType<typeof v1Save>) => {
  const t = new Map<string, number>()
  const add = (id: string, q: number) => t.set(id, (t.get(id) ?? 0) + q)
  v1.stash.forEach((s) => add(s.itemId, s.qty))
  ;(v1.pending as { itemId: string; qty: number }[]).forEach((s) => add(s.itemId, s.qty))
  Object.values(v1.equipment as Record<string, string>).forEach((id) => add(id, 1))
  return Object.fromEntries([...t.entries()].sort())
}
const fixtures: [string, ReturnType<typeof v1Save>][] = [
  ['a fresh profile', v1Save()],
  ['a mid-game profile', midGame()],
  [
    'a full stash with pending items',
    v1Save({
      stash: Array.from({ length: 80 }, (_, i) => ({ itemId: i % 2 ? 'iron-cap' : 'padded-jerkin', qty: 1 })),
      pending: [{ id: 'p1', itemId: 'rift-shard', qty: 4, fromExpedition: 'exp-x', at: 3 }],
    }),
  ],
  ['a profile at max level', v1Save({ hunter: { classId: 'warrior', level: 30, xp: 0 } })],
  ['a Stage 1 save wearing dev gear', v1Save({ equipment: { weapon: 'hunters-bow', offhand: 'oak-buckler', armor: 'plate-cuirass' }, stash: [{ itemId: 'hatchet', qty: 1 }] })],
]

for (const [label, v1] of fixtures) {
  await test(`v1 -> v2 keeps everything: ${label}`, () => {
    const p = M.migrateV1ToV2(clone(v1))
    assert.equal(p.version, 2)
    assert.deepEqual(p.squad, [STARTER_HERO_ID, null, null, null])
    assert.equal(p.heroes.length, 1)
    const warrior = p.heroes[0]
    assert.equal(warrior.id, STARTER_HERO_ID)
    assert.equal(warrior.classId, 'warrior')
    assert.equal(warrior.rarity, 'common')
    assert.equal(warrior.level, v1.hunter.level)
    assert.equal(warrior.xp, v1.hunter.xp)
    assert.deepEqual(warrior.equipment, v1.equipment, 'equipment is exactly as it was, even gear the class rules would now refuse')
    assert.deepEqual(p.stash, v1.stash)
    assert.deepEqual(p.pending, v1.pending)
    assert.deepEqual(p.stats, v1.stats)
    assert.deepEqual(p.processedExpeditions, v1.processedExpeditions)
    assert.deepEqual(p.lastExpedition, (v1 as { lastExpedition?: unknown }).lastExpedition)
    assert.deepEqual(itemTotals(p), v1Totals(v1), 'every item is still there')
    assert.deepEqual(H.validateProfile(p), [])
    assert.deepEqual(P.expeditionStats(p), computeStats(v1.hunter as never, v1.equipment as never), 'the Warrior fights with the same stats')
  })
}
await test('migration is idempotent and re-reading a v2 save changes nothing', () => {
  for (const [, v1] of fixtures) {
    const once = M.migrateV1ToV2(clone(v1))
    assert.deepEqual(M.migrateV1ToV2(clone(v1)), once, 'same input, same output')
    assert.deepEqual(M.sanitizeV2(clone(once)), once, 'sanitising a v2 profile is a no-op')
    assert.deepEqual(M.parseSave(clone(once)).profile, once)
    assert.deepEqual(M.parseSave(JSON.parse(JSON.stringify(once))).migrated, false)
  }
})
await test('the store migrates on load, writes v2 and never touches the v1 text', async () => {
  memory.clear()
  const text = JSON.stringify(midGame())
  memory.set(V1, text)
  const store = await loadStore()
  const p = store.getState().profile
  assert.equal(H.leadHero(p).level, 6)
  assert.equal(H.leadHero(p).equipment.weapon, 'hollow-greataxe')
  assert.ok(memory.has(V2), 'a v2 save was written')
  assert.equal(memory.get(V1), text, 'v1 is byte-for-byte unchanged')
  assert.match(store.getState().notice ?? '', /upgraded/)
  store.gameActions.grantDevItem('hatchet', 1)
  store.gameActions.startRun(2)
  store.gameActions.endRun('dead')
  assert.equal(memory.get(V1), text, 'still unchanged after playing')
  const again = await loadStore()
  assert.equal(again.getState().profile.stats.runs, p.stats.runs + 1, 'the next load reads v2, not v1 again')
  assert.equal(again.getState().notice, null)
})
await test('v2 wins when both exist, and a reset is not undone by the old v1 save', async () => {
  memory.clear()
  memory.set(V1, JSON.stringify(midGame()))
  const first = await loadStore()
  first.gameActions.resetProfile()
  const after = await loadStore()
  assert.equal(H.leadHero(after.getState().profile).level, 1, 'the reset profile is kept, not re-migrated from v1')
  assert.equal(after.getState().profile.stats.runs, 0)
})
await test('a live expedition in an old save is settled once after migration: loot lost, supplies back, XP kept', async () => {
  memory.clear()
  const v1 = {
    ...v1Save({ stash: [{ itemId: 'healing-draught', qty: 0 + 1 }] }),
    activeExpedition: { id: 'exp-live', riftId: 'forgotten-forest', seed: 7, carried: [{ itemId: 'healing-draught', qty: 2 }], loot: [{ itemId: 'rift-shard', qty: 5 }], kills: 4, xp: 30, bossDefeated: false, startedAt: 1 },
  }
  memory.set(V1, JSON.stringify(v1))
  const a = await loadStore()
  const p = a.getState().profile
  assert.equal(total(p.stash, 'rift-shard'), 0, 'loot is lost')
  assert.equal(total(p.stash, 'healing-draught'), 3, 'the carried draughts came back')
  assert.equal(H.leadHero(p).xp, 30, 'XP is kept on the Warrior')
  assert.equal(p.lastExpedition?.outcome, 'abandoned')
  assert.match(a.getState().notice ?? '', /refreshed/)
  const b = await loadStore()
  assert.equal(H.leadHero(b.getState().profile).xp, 30, 'a second load applies nothing again')
  assert.equal(b.getState().profile.stats.deaths, p.stats.deaths)
})
await test('a live expedition saved by this version settles with the squad that started it', async () => {
  memory.clear()
  const first = await loadStore()
  first.gameActions.grantDevHero('mage', 'common')
  first.gameActions.setSquadSlot(1, 'hero-mage-1')
  first.gameActions.startRun(4)
  first.gameActions.recordKill('Wolf', 30)
  const saved = JSON.parse(memory.get(V2) ?? '{}') as { activeExpedition?: { heroIds?: string[] } }
  assert.deepEqual(saved.activeExpedition?.heroIds, [STARTER_HERO_ID, 'hero-mage-1'])
  const reloaded = await loadStore()
  const p = reloaded.getState().profile
  assert.equal(H.leadHero(p).xp, 30)
  assert.equal(H.findHero(p, 'hero-mage-1')?.xp, 15)
})
await test('unknown fields, bad items and bad numbers do not crash the load and are repaired', () => {
  const messy = {
    ...v1Save(),
    hunter: { classId: 'warrior', level: 999, xp: -5, futureField: 'x' },
    equipment: { weapon: 'rusted-longsword', armor: 'not-an-item', helm: 'riftforged-blade' },
    stash: [{ itemId: 'iron-cap', qty: 2 }, { itemId: 'ghost-item', qty: 1 }, { itemId: 'iron-cap', qty: -3 }, 'junk'],
    futureThing: { nested: true },
    stats: { runs: 'many' },
  }
  const p = M.migrateV1ToV2(messy)
  assert.deepEqual(H.validateProfile(p), [])
  assert.equal(H.leadHero(p).level, 30)
  assert.equal(H.leadHero(p).xp, 0)
  assert.equal(H.leadHero(p).equipment.weapon, 'rusted-longsword')
  assert.equal(H.leadHero(p).equipment.armor, undefined)
  assert.equal(total(p.stash, 'riftforged-blade'), 1, 'a good item that was in the wrong slot is returned to the stash, not lost')
  assert.equal(total(p.stash, 'iron-cap'), 2)
  assert.equal(p.stats.runs, 0)
  assert.ok(!('futureThing' in p))
})
await test('a damaged v2 save is copied aside and the v1 save is used; nothing is deleted', async () => {
  memory.clear()
  const v1Text = JSON.stringify(midGame())
  memory.set(V1, v1Text)
  memory.set(V2, '{"version":2,"heroes":')
  const store = await loadStore()
  assert.equal(H.leadHero(store.getState().profile).level, 6)
  const aside = [...memory.keys()].filter((k) => k.startsWith('rift-runners:profile:corrupt:'))
  assert.equal(aside.length, 1)
  assert.equal(memory.get(aside[0]), '{"version":2,"heroes":')
  assert.equal(memory.get(V1), v1Text)
  assert.match(store.getState().notice ?? '', /could not be read/)
})
await test('with nothing readable the game starts a new profile and keeps a copy of the bad text', async () => {
  memory.clear()
  memory.set(V1, 'not json at all')
  const store = await loadStore()
  assert.equal(store.getState().profile.heroes.length, 1)
  assert.ok([...memory.keys()].some((k) => k.startsWith('rift-runners:profile:corrupt:')))
  assert.equal(memory.get(V1), 'not json at all')
})
await test('a broken v2 squad is repaired on load, never discarded', () => {
  const good = withAll()
  const broken = clone(good)
  broken.squad = ['hero-mage-1', 'hero-mage-1', 'hero-mage-2', 'ghost']
  const fixed = M.sanitizeV2(broken)
  assert.deepEqual(H.validateProfile(fixed), [])
  assert.equal(H.leadHero(fixed).classId, 'warrior', 'a Hero that cannot lead is replaced by one that can')
  assert.equal(fixed.heroes.length, good.heroes.length, 'no Hero was lost')
  const noHeroes = M.sanitizeV2({ version: 2, heroes: [], squad: [], stash: [] })
  assert.deepEqual(H.validateProfile(noHeroes), [])
  assert.equal(noHeroes.heroes[0].classId, 'warrior')
  const dupIds = clone(good)
  dupIds.heroes = [...dupIds.heroes, { ...dupIds.heroes[1] }]
  const unique = M.sanitizeV2(dupIds)
  assert.equal(new Set(unique.heroes.map((h) => h.id)).size, unique.heroes.length)
})
await test('Hero ownership, squad and gear survive a reload', async () => {
  memory.clear()
  const a = await loadStore()
  a.gameActions.grantDevHero('mage', 'epic')
  a.gameActions.grantDevItem('riftwood-staff', 1)
  assert.ok(a.gameActions.equip('riftwood-staff', 'hero-mage-1'))
  assert.ok(a.gameActions.setSquadSlot(2, 'hero-mage-1').ok)
  const b = await loadStore()
  const p = b.getState().profile
  assert.deepEqual(p.squad, [STARTER_HERO_ID, null, 'hero-mage-1', null])
  assert.equal(H.findHero(p, 'hero-mage-1')?.rarity, 'epic')
  assert.equal(H.findHero(p, 'hero-mage-1')?.equipment.weapon, 'riftwood-staff')
  assert.equal(H.leadHero(p).equipment.weapon, 'rusted-longsword')
  assert.equal(P.squadPower(p), P.squadPower(a.getState().profile))
})
await test('equipping a Hero with something it cannot use is refused with a reason and changes nothing', async () => {
  memory.clear()
  const store = await loadStore()
  const { gameActions, getState } = store
  gameActions.grantDevItem('hunters-bow', 1)
  const before = JSON.stringify(getState().profile)
  assert.equal(gameActions.equip('hunters-bow', STARTER_HERO_ID), false)
  assert.match(getState().notice ?? '', /cannot use bows/)
  assert.equal(JSON.stringify({ ...getState().profile }), before)
})
await test('Presale, contracts and payments are untouched by the Hero system', () => {
  for (const f of ['src/game/systems/heroes.ts', 'src/game/systems/power.ts', 'src/game/systems/saveMigration.ts', 'src/game/data/powerConfig.ts', 'src/components/game/DevHeroPanel.tsx']) {
    const src = readFileSync(f, 'utf8')
    assert.ok(!/wagmi|viem|writeContract|presale|usdc|nft/i.test(src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/'[^']*'/g, "''")), `${f} must not touch chain, presale or payments`)
  }
})

console.log(`\n${passed} tests passed${process.exitCode ? ', some FAILED' : ''}`)
