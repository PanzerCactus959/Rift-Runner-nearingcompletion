/**
 * Presale supply tests: final 600-Pack allocation, per-tier tracking, sold-out,
 * concurrent purchases and the Hunter NFT lifetime cap. Pure logic only.
 * Run with: bun run ./scripts/test-presale.ts
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PRESALE_CONFIG, type PresaleConfig, type PresaleTierId } from '../src/chain/presaleConfig'
import {
  LocalPresaleLedger,
  createPresaleState,
  presaleNftAllocation,
  presaleSnapshot,
  purchasePacks,
  recordBurn,
  totalPacksSold,
  validatePresaleConfig,
  type PresaleState,
} from '../src/chain/presaleLedger'
import * as ledgerModule from '../src/chain/presaleLedger'
import * as configModule from '../src/chain/presaleConfig'
import { arcServices } from '../src/chain'
import { parseUsdc } from '../src/onchain-money'

const HERE = dirname(fileURLToPath(import.meta.url))
let passed = 0
const failures: string[] = []
async function test(name: string, fn: () => void | Promise<void>) {
  try {
    await fn()
    passed++
  } catch (e) {
    failures.push(`${name}\n    ${(e as Error).message.split('\n').join('\n    ')}`)
  }
}

/** Test-only configuration with sales open. The shipped config is never mutated. */
const OPEN: PresaleConfig = { ...PRESALE_CONFIG, approved: true, salesEnabled: true }
const IDS = PRESALE_CONFIG.tiers.map((t) => t.id)
let seq = 0
const pid = () => `p-${++seq}`
const buy = (s: PresaleState, tierId: PresaleTierId, quantity: number, cfg = OPEN) => purchasePacks(s, { purchaseId: pid(), tierId, quantity }, 1, cfg)

function invariants(s: PresaleState, cfg: PresaleConfig = OPEN) {
  for (const t of cfg.tiers) assert.ok(s.sold[t.id] >= 0 && s.sold[t.id] <= t.allocation, `I1 ${t.id}`)
  assert.ok(totalPacksSold(s) <= cfg.maxPacksLifetime, 'I2')
  const minted = cfg.tiers.reduce((n, t) => n + s.sold[t.id] * t.hunterNftsPerPack, 0)
  assert.equal(s.totalLifetimeMinted, minted, 'I3')
  assert.ok(s.totalLifetimeMinted <= cfg.hunterNftLifetimeCap, 'I4')
  assert.equal(new Set(s.purchases.map((p) => p.purchaseId)).size, s.purchases.length, 'I5')
}

// ---- exact configuration -------------------------------------------------------
await test('final allocation table is exact: 240 / 150 / 100 / 70 / 40 = 600', () => {
  const table = PRESALE_CONFIG.tiers.map((t) => [t.id, t.label, t.allocation])
  assert.deepEqual(table, [
    ['starter', 'Starter', 240],
    ['adventurer', 'Adventurer', 150],
    ['elite', 'Elite', 100],
    ['champion', 'Champion', 70],
    ['founder', 'Founder', 40],
  ])
  assert.equal(PRESALE_CONFIG.tiers.reduce((n, t) => n + t.allocation, 0), 600)
  assert.equal(PRESALE_CONFIG.maxPacksLifetime, 600)
})

await test('prices are exactly $5 / $10 / $20 / $40 / $80 in USDC base units', () => {
  assert.deepEqual(
    PRESALE_CONFIG.tiers.map((t) => t.priceUsdc),
    ['5', '10', '20', '40', '80'].map(parseUsdc),
  )
})

await test('Hunter NFTs per Pack are 1 / 2 / 3 / 5 / 10', () => {
  assert.deepEqual(PRESALE_CONFIG.tiers.map((t) => t.hunterNftsPerPack), [1, 2, 3, 5, 10])
})

await test('presale allocates exactly 1,590 Hunter NFTs; lifetime cap stays 5,000', () => {
  assert.equal(presaleNftAllocation(PRESALE_CONFIG), 1590)
  assert.equal(240 * 1 + 150 * 2 + 100 * 3 + 70 * 5 + 40 * 10, 1590)
  assert.equal(PRESALE_CONFIG.hunterNftLifetimeCap, 5000)
  const snap = presaleSnapshot(createPresaleState())
  assert.equal(snap.unallocatedNftCapacity, 3410)
})

await test('the shipped configuration validates, and bad edits are rejected', () => {
  assert.deepEqual(validatePresaleConfig(PRESALE_CONFIG), [])
  const t = PRESALE_CONFIG.tiers
  const edit = (patch: Partial<PresaleConfig>) => validatePresaleConfig({ ...PRESALE_CONFIG, ...patch })
  assert.ok(edit({ tiers: [{ ...t[0], allocation: 241 }, ...t.slice(1)] }).length > 0, '601 packs')
  assert.ok(edit({ tiers: [{ ...t[0], allocation: 239 }, ...t.slice(1)] }).length > 0, '599 packs')
  assert.ok(edit({ maxPacksLifetime: 700 }).length > 0)
  assert.ok(edit({ hunterNftLifetimeCap: 6000 }).length > 0)
  assert.ok(edit({ salesEnabled: true, approved: false }).length > 0)
  const eleven = [...t.slice(0, 4), { ...t[4], hunterNftsPerPack: 11 }]
  assert.notEqual(presaleNftAllocation({ ...PRESALE_CONFIG, tiers: eleven }), 1590, 'a changed NFT count changes the total the pinned tests check')
})

await test('sales are disabled and unapproved by default, and the config is frozen', () => {
  assert.equal(PRESALE_CONFIG.approved, false)
  assert.equal(PRESALE_CONFIG.salesEnabled, false)
  assert.ok(Object.isFrozen(PRESALE_CONFIG) && Object.isFrozen(PRESALE_CONFIG.tiers) && Object.isFrozen(PRESALE_CONFIG.tiers[0]))
  assert.throws(() => {
    ;(PRESALE_CONFIG.tiers[0] as { allocation: number }).allocation = 999
  })
  assert.equal(PRESALE_CONFIG.tiers[0].allocation, 240)
})

await test('no purchase is possible while the presale is disabled', () => {
  const s = createPresaleState()
  for (const id of IDS) {
    const r = purchasePacks(s, { purchaseId: pid(), tierId: id, quantity: 1 }, 1)
    assert.equal(r.ok, false)
    if (!r.ok) assert.equal(r.reason, 'sales-not-open')
  }
  const approvedOnly = purchasePacks(s, { purchaseId: pid(), tierId: 'starter', quantity: 1 }, 1, { ...PRESALE_CONFIG, approved: true })
  assert.equal(approvedOnly.ok, false)
  const ledger = new LocalPresaleLedger()
  assert.equal(totalPacksSold(ledger.current), 0)
})

// ---- per-tier tracking and sold-out -----------------------------------------------
await test('sold and remaining are tracked separately for each tier', () => {
  let s = createPresaleState()
  const quantities: Record<string, number> = { starter: 10, adventurer: 7, elite: 3, champion: 2, founder: 1 }
  for (const id of IDS) {
    const r = buy(s, id, quantities[id])
    assert.ok(r.ok)
    if (r.ok) s = r.state
  }
  const snap = presaleSnapshot(s, OPEN)
  for (const t of snap.tiers) {
    assert.equal(t.sold, quantities[t.id])
    assert.equal(t.remaining, t.allocation - quantities[t.id])
    assert.equal(t.sold + t.remaining, t.allocation)
  }
  assert.equal(snap.packsSold, 23)
  assert.equal(snap.packsRemaining, 577)
  invariants(s)
})

await test('a tier sells out exactly at its allocation and other tiers stay open', () => {
  let s = createPresaleState()
  const founder = OPEN.tiers[4]
  for (let i = 0; i < founder.allocation; i++) {
    const r = buy(s, 'founder', 1)
    assert.ok(r.ok, `pack ${i + 1}`)
    if (r.ok) s = r.state
  }
  assert.equal(s.sold.founder, 40)
  const over = buy(s, 'founder', 1)
  assert.equal(over.ok, false)
  if (!over.ok) assert.equal(over.reason, 'tier-sold-out')
  assert.equal(buy(s, 'starter', 1).ok, true)
  invariants(s)
})

await test('a purchase larger than the remaining stock is refused whole, never partly filled', () => {
  let s = createPresaleState()
  const r1 = buy(s, 'champion', 69)
  assert.ok(r1.ok)
  if (r1.ok) s = r1.state
  const r2 = buy(s, 'champion', 2)
  assert.equal(r2.ok, false)
  if (!r2.ok) assert.equal(r2.reason, 'exceeds-remaining')
  assert.equal(s.sold.champion, 69)
  assert.equal(buy(s, 'champion', 1).ok, true)
})

await test('selling out all 600 Packs stops everything; there is no way to expand', () => {
  let s = createPresaleState()
  for (const t of OPEN.tiers) {
    const r = buy(s, t.id, t.allocation)
    assert.ok(r.ok, t.id)
    if (r.ok) s = r.state
  }
  assert.equal(totalPacksSold(s), 600)
  assert.equal(s.totalLifetimeMinted, 1590)
  for (const id of IDS) assert.equal(buy(s, id, 1).ok, false)
  invariants(s)
  const ledgerExports = Object.keys(ledgerModule)
  assert.ok(!ledgerExports.some((k) => /expand|increase|raise|mintMore|setAllocation|setSupply/i.test(k)), ledgerExports.join(','))
  const configExports = Object.keys(configModule)
  assert.deepEqual(configExports.sort(), ['PRESALE_CONFIG'])
})

await test('invalid requests change nothing', () => {
  const s = createPresaleState()
  for (const q of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 60]) {
    assert.equal(purchasePacks(s, { purchaseId: pid(), tierId: 'starter', quantity: q }, 1, OPEN).ok, false, String(q))
  }
  assert.equal(purchasePacks(s, { purchaseId: '', tierId: 'starter', quantity: 1 }, 1, OPEN).ok, false)
  assert.equal(purchasePacks(s, { purchaseId: pid(), tierId: 'platinum' as PresaleTierId, quantity: 1 }, 1, OPEN).ok, false)
  assert.equal(totalPacksSold(s), 0)
})

// ---- idempotency / replay ---------------------------------------------------------
await test('a repeated purchase id grants nothing twice; a reused id with different data is refused', () => {
  let s = createPresaleState()
  const req = { purchaseId: 'order-1', tierId: 'elite' as const, quantity: 4 }
  const first = purchasePacks(s, req, 1, OPEN)
  assert.ok(first.ok && !first.duplicate)
  if (first.ok) s = first.state
  const again = purchasePacks(s, req, 2, OPEN)
  assert.ok(again.ok && again.duplicate)
  if (again.ok) assert.equal(again.state, s)
  assert.equal(s.sold.elite, 4)
  assert.equal(s.totalLifetimeMinted, 12)
  const altered = purchasePacks(s, { ...req, quantity: 40 }, 3, OPEN)
  assert.equal(altered.ok, false)
  if (!altered.ok) assert.equal(altered.reason, 'purchase-id-reused')
  assert.equal(s.purchases.length, 1)
})

await test('every purchase is recorded with its tier, quantity, NFTs and counters', () => {
  let s = createPresaleState()
  const r = buy(s, 'adventurer', 3)
  assert.ok(r.ok)
  if (!r.ok) return
  s = r.state
  const rec = s.purchases[0]
  assert.equal(rec.tierId, 'adventurer')
  assert.equal(rec.quantity, 3)
  assert.equal(rec.hunterNfts, 6)
  assert.equal(rec.totalPriceUsdc, parseUsdc('30'))
  assert.equal(rec.soldBefore, 0)
  assert.equal(rec.soldAfter, 3)
  assert.equal(rec.lifetimeMintedAfter, 6)
})

// ---- concurrency ---------------------------------------------------------------------
await test('concurrent purchases never oversell any tier or the 600 total', async () => {
  const ledger = new LocalPresaleLedger(OPEN)
  const rng = (() => {
    let x = 12345
    return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 2 ** 32)
  })()
  const attempts = Array.from({ length: 2500 }, (_, i) => ({
    purchaseId: `c-${i}`,
    tierId: IDS[Math.floor(rng() * IDS.length)],
    quantity: 1 + Math.floor(rng() * 4),
    latency: Math.floor(rng() * 8),
  }))
  const results = await Promise.all(attempts.map((a) => ledger.purchase({ purchaseId: a.purchaseId, tierId: a.tierId, quantity: a.quantity }, a.latency)))
  const accepted = results.filter((r) => r.ok)
  const granted: Record<string, number> = {}
  accepted.forEach((r, _i) => {
    if (r.ok) granted[r.record.tierId] = (granted[r.record.tierId] ?? 0) + r.record.quantity
  })
  const s = ledger.current
  invariants(s)
  for (const t of OPEN.tiers) assert.equal(s.sold[t.id], granted[t.id] ?? 0, `${t.id} sold matches grants`)
  assert.equal(totalPacksSold(s), 600, 'demand far exceeds supply, so everything sells')
  assert.equal(s.totalLifetimeMinted, 1590)
  assert.ok(results.some((r) => !r.ok && (r.reason === 'tier-sold-out' || r.reason === 'exceeds-remaining')))
})

await test('concurrent duplicate ids grant exactly once', async () => {
  const ledger = new LocalPresaleLedger(OPEN)
  const results = await Promise.all(Array.from({ length: 200 }, (_, i) => ledger.purchase({ purchaseId: 'same', tierId: 'starter', quantity: 5 }, i % 7)))
  assert.ok(results.every((r) => r.ok))
  assert.equal(results.filter((r) => r.ok && !r.duplicate).length, 1)
  assert.equal(ledger.current.sold.starter, 5)
})

await test('random purchase sequences keep every invariant (property test)', () => {
  let x = 99
  const rnd = () => ((x = (x * 1103515245 + 12345) >>> 0) / 2 ** 32)
  for (let run = 0; run < 40; run++) {
    let s = createPresaleState()
    for (let i = 0; i < 300; i++) {
      const id = IDS[Math.floor(rnd() * IDS.length)]
      const r = purchasePacks(s, { purchaseId: `r${run}-${i}`, tierId: id, quantity: 1 + Math.floor(rnd() * 30) }, i, OPEN)
      if (r.ok) s = r.state
      if (rnd() < 0.1) s = recordBurn(s, 1 + Math.floor(rnd() * 5))
      invariants(s)
    }
  }
})

// ---- global Hunter NFT lifetime cap ------------------------------------------------
await test('the lifetime NFT counter is monotonic and a burn never restores capacity', () => {
  let s = createPresaleState()
  const r = buy(s, 'founder', 10)
  assert.ok(r.ok)
  if (r.ok) s = r.state
  assert.equal(s.totalLifetimeMinted, 100)
  const burned = recordBurn(s, 60)
  assert.equal(burned.totalBurned, 60)
  assert.equal(burned.totalLifetimeMinted, 100, 'minted counter did not move')
  const over = recordBurn(burned, 1000)
  assert.equal(over.totalBurned, 100, 'cannot burn more than was minted')
  assert.equal(over.totalLifetimeMinted, 100)
  const next = buy(over, 'founder', 1)
  assert.ok(next.ok)
  if (next.ok) assert.equal(next.state.totalLifetimeMinted, 110)
  assert.equal(presaleSnapshot(over, OPEN).totalLifetimeMinted, 100)
})

await test('the 5,000 cap stops a purchase even when other mints already used capacity', () => {
  const s: PresaleState = { ...createPresaleState(), totalLifetimeMinted: 4995 }
  const r = buy(s, 'founder', 1)
  assert.equal(r.ok, false)
  if (!r.ok) assert.equal(r.reason, 'nft-cap')
  const small = buy(s, 'starter', 1)
  assert.equal(small.ok, true)
  const exact: PresaleState = { ...createPresaleState(), totalLifetimeMinted: 4990 }
  assert.equal(buy(exact, 'founder', 1).ok, true)
  const full: PresaleState = { ...createPresaleState(), totalLifetimeMinted: 5000 }
  for (const id of IDS) assert.equal(buy(full, id, 1).ok, false)
})

await test('the unallocated 3,410 lifetime capacity is never allocated or minted by the presale', () => {
  let s = createPresaleState()
  for (const t of OPEN.tiers) {
    const r = buy(s, t.id, t.allocation)
    if (r.ok) s = r.state
  }
  const snap = presaleSnapshot(s, OPEN)
  assert.equal(snap.totalLifetimeMinted, 1590)
  assert.equal(snap.unallocatedNftCapacity, 3410)
  assert.equal(snap.hunterNftLifetimeCap - snap.totalLifetimeMinted, 3410)
})

// ---- separation from Gacha / safety -------------------------------------------------
await test('Permanent Gacha never consumes NFT supply, and the presale module is isolated', () => {
  assert.equal(PRESALE_CONFIG.gachaConsumesNftSupply, false)
  assert.ok(validatePresaleConfig({ ...PRESALE_CONFIG, gachaConsumesNftSupply: true as unknown as false }).length > 0)
  for (const f of ['presaleConfig.ts', 'presaleLedger.ts']) {
    const src = readFileSync(join(HERE, '..', 'src/chain', f), 'utf8')
    assert.ok(!/from ['"](wagmi|viem|connectkit)|fetch\(|localStorage|@\/game|\.\.\/game/.test(src), `${f} must be pure`)
  }
})

await test('the service snapshot shows 600 unsold Packs and sales disabled', () => {
  const status = arcServices.presale.status()
  assert.equal(status.tiers.length, 5)
  for (const t of status.tiers) assert.deepEqual([t.sold, t.remaining], [0, t.allocation])
  assert.equal(status.totals.packsAllocated, 600)
  assert.equal(status.totals.packsSold, 0)
  assert.equal(status.totals.presaleNftAllocation, 1590)
  assert.equal(status.totals.hunterNftLifetimeCap, 5000)
  assert.equal(status.totals.approved, false)
  assert.equal(status.totals.salesEnabled, false)
  assert.equal(status.state, 'not-configured')
})

await test('the presale page shows sold, remaining and total and has no active buy control', () => {
  const page = readFileSync(join(HERE, '..', 'src/pages/PresalePage.tsx'), 'utf8')
  for (const word of ['Sold', 'Remaining', 'Total', 'Lifetime Hunter NFT hard cap', 'Presale not available']) assert.ok(page.includes(word), word)
  assert.ok(/btn-primary mt-6 w-full" disabled/.test(page))
  assert.ok(!/purchase\(/.test(page))
})

await test('no source file outside the presale module can change supply numbers', () => {
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((n) => {
      const p = join(dir, n)
      return statSync(p).isDirectory() ? walk(p) : p.endsWith('.ts') || p.endsWith('.tsx') ? [p] : []
    })
  const files = walk(join(HERE, '..', 'src'))
  const users = files.filter((f) => /purchasePacks|LocalPresaleLedger|PRESALE_CONFIG/.test(readFileSync(f, 'utf8'))).map((f) => f.split('src/')[1]).sort()
  assert.deepEqual(users, ['chain/presaleConfig.ts', 'chain/presaleLedger.ts'])
})

if (failures.length) {
  console.error(`\n${failures.length} FAILED, ${passed} passed\n`)
  for (const f of failures) console.error(`  x ${f}\n`)
  process.exit(1)
}
console.log(`${passed} tests passed`)
