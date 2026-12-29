# RIFT RUNNERS: Hero Progression, Presale Heroes and Permanent Gacha

Milestone 1 deliverable: audit and plan. **No source code has been changed.** Each later milestone stops for your approval.

---

## 0. Findings that change the plan (read first)

1. **(Updated) The Presale allocation is now final and recorded.** See the update box in section 4 and `docs/presale-contract-spec.md`. The original finding, kept for history: **there was no Presale Pack configuration in the project.** `src/chain` holds only an empty interface (`PresaleTier { id, label, priceUsdc, supply }`, `tiers: []`) and the Presale page says "no presale exists yet". Nothing says 600 Packs, no tier, price or Hero count is stored anywhere (the page's checklist still lists "Tier, supply and pricing decisions" as not done). So I cannot "preserve" it. Section 4 prepares a configuration for your approval, with `approved: false` and sales disabled.
2. **Paid random Hero rewards (Presale Packs and Gacha) are regulated in many places.** Rates disclosure, age gates, region blocks, refund rules and loot-box law vary. Nothing here can go live for real money without your legal review. Everything in this phase is test-credit only, enforced in code (section 8).
3. **Randomness and supply caps cannot be trusted in the browser.** Saves live in `localStorage` and are editable by the player. A frontend-generated roll, pity counter, purchase ledger or "600 packs sold" counter is not tamper-proof. The local test mode proves the *logic*; a trusted backend or contract is mandatory before any paid launch (section 5.5).
4. **Rarity changes affect existing Heroes.** The current Hero multipliers are 1.00 / 1.06 / 1.12 / 1.20 / 1.30 (five rarities). The new table (1.00 / 1.08 / 1.18 / 1.32 / 1.50 / 1.72) raises the stats of any non-Common Hero already in a save. Only the starter Warrior is guaranteed owned (Common, so unchanged); other Heroes come from the local test panel. No loss, but their stats and power go up.
5. **New rarity scale makes a single Hero very strong.** A Common level 1 Warrior is power 100. At level 1 with starter gear, power by rarity is about **100 / 107 / 122 / 137 / 164 / 195**. A level 1 Mythic Hero (195) already beats the draft Emberfall threshold of 150. **Map thresholds are not changed in this phase, but Stage 4 must gate maps by boss completion as well as power, or a lucky pull skips progression** (your rule: purchases must not bypass required progression).
6. **"HeroPower = BasePower × RarityMultiplier × LevelMultiplier" must not become a second calculation.** Power stays a single function of effective combat stats (the rule you set). I will *display* the three factors, measured with that same function, so the product is exactly the Hero's power (section 2.4).
7. **"Already-owned Hero" needs a definition.** Heroes are instances of five classes. If a duplicate means "same class", nearly every draw after the first five is a duplicate. I propose **same class and same rarity** (30 kinds). Your call (D2).
8. **Shards have no use yet.** Awakening and stars are out of scope, so Hero Shards will accumulate with no spend. The UI will say so; no value is implied.

## 1. Current architecture (inspected) and what each milestone touches

| Area | Today | Notes |
|------|-------|-------|
| `types.ts` | `Rarity` = five values, shared by items and Heroes. `HeroInstance { id, classId, rarity, level, xp, equipment, acquiredAt, source }` | `source` is `'starter' | 'dev-grant'` |
| `data/powerConfig.ts` | `rarityMultiplier`, `supportWeight` 0.25, `xpShare {lead:1, support:0.5}`, baseline Warrior = 100 | single config |
| `systems/character.ts` | stats = (class base + growth x (level-1)) x rarity (hp, attack, defense, stamina), then gear | speed and crit unscaled |
| `systems/power.ts` | the only power code. Squad Power = power of lead stats plus Support Aura | already satisfies "same stats as the game" |
| `systems/progression.ts` | `MAX_LEVEL = 30`, `xpForNextLevel = round(40 x L^1.5)` | cumulative XP to L30 = 75,613; to L50 = 275,808 |
| `systems/expedition.ts` | XP split lead 100% / supports 50% already implemented | |
| `systems/saveMigration.ts` | v1 to v2, sanitiser, `validateProfile` | clamps level to `MAX_LEVEL` |
| Pages | Squad, Hunters (collection plus viewer), Inventory (hero picker), Presale (placeholder) | |
| Tests | 132 rule tests plus 69 simulated-scene checks | must stay green |

Constraints I will respect: Stage 1 to 3 art and behaviour, Forgotten Forest, Ancient Treant, save migration and the `systems/power.ts` single-source rule.

## 2. Rarity and level progression (Milestone 2)

### 2.1 Hero rarity
- New `HeroRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary' | 'mythic'`. Items keep their own five-value `Rarity`, so no item art or table changes.
- Multipliers live only in `data/powerConfig.ts`: **1.00, 1.08, 1.18, 1.32, 1.50, 1.72**, applied to a Hero's class base plus level growth for health, attack, defense and stamina (speed and crit are untouched, as now).
- Each rarity gets a distinct colour, frame, and effect, reusing the Hero sprite sheets: common plain steel; uncommon green stud frame; rare blue glow; epic violet pulse; legendary gold shimmer; mythic prismatic crimson-violet border with a slow rotating glint (transform and opacity animation only, reduced-motion safe).

### 2.2 Level 1 to 50
- `MAX_LEVEL = 50`. Existing Heroes keep their level and XP exactly; the cap only widens.
- **Growth:** levels 1 to 30 keep today's per-class growth, so every existing Warrior has identical stats. Levels 31 to 50 grow at 60% of that per-level rate. Warrior at 50: health 694, attack 96, defense 46 (about 5.8x level 1 health) against 526 / 72 / 34 at level 30.
- **XP:** the existing formula `40 x L^1.5` continues to level 50 (13.7k XP for the last level), so no saved XP changes. It is a long road (about 200k XP from 30 to 50). That is intentional for now; later maps pay more XP. Curve parameters sit in one `XP_CONFIG`. (D5)
- Leveling never changes rarity. Heroes keep independent level and XP. No stars or awakening.

### 2.3 Where the numbers come from (measured, not guessed)
Warrior, no gear, common: power 81 at L1, 278 at L10, 667 at L30. With the 31 to 50 taper the L50 value is about 900. Rarity at L1 (starter gear): see finding 5.

### 2.4 One formula, shown as three factors
Power remains `sqrt(offense x effective health)` of the final stats. The breakdown shows, from that same function:
```
BasePower      = power(class, level 1, common, no gear)
RarityFactor   = power(class, level 1, rarity)          / BasePower
LevelFactor    = power(class, level, rarity)            / power(class, level 1, rarity)
GearFactor     = power(class, level, rarity, gear)      / power(class, level, rarity)
HeroPower      = BasePower x RarityFactor x LevelFactor x GearFactor   (telescopes exactly)
```
The XP bar, level, rarity and stat table (class, level, rarity, gear columns) are already in the Squad page; they gain the new rarity and the cap.

## 3. Squad Power and ranks (Milestone 3)

- Keep `systems/power.ts` and the rule *Squad Power = power of the lead with the Support Aura*. It already uses the same `expeditionStats` the Rift uses. A test keeps asserting `squadPower === powerOfStats(expeditionStats)`.
- Add the full contribution breakdown: base, rarity, level, gear (per slot, with each item's marginal power) and Support Aura per support, plus the three-factor view.
- **Ranks (visual only):** Rookie, Veteran, Elite, Champion, Master, Mythic, Riftborn from a `RANK_CONFIG` threshold table. Proposed starting thresholds (to be tuned with the new distribution and approved): 0, 150, 300, 600, 1,000, 1,600, 2,500. The numeric Squad Power always shows beside the rank.
- Map unlock thresholds are **not** touched. They do not exist yet; they arrive in Stage 4.

## 4. Presale Pack Hero rewards (Milestone 4, local simulation only)

> **UPDATE: owner-supplied FINAL SUPPLY ALLOCATION (recorded in `src/chain/presaleConfig.ts`; sales still disabled).**
>
> | Tier | Packs | Price | Hunter NFTs per Pack | NFTs allocated |
> |------|------:|------:|---------------------:|---------------:|
> | Starter | 240 | $5 | 1 | 240 |
> | Adventurer | 150 | $10 | 2 | 300 |
> | Elite | 100 | $20 | 3 | 300 |
> | Champion | 70 | $40 | 5 | 350 |
> | Founder | 40 | $80 | 10 | 400 |
> | **Total** | **600** | | | **1,590** |
>
> The Hunter NFT lifetime hard cap stays **5,000**. The remaining 3,410 is not allocated or minted and never auto-allocated. `totalLifetimeMinted` is monotonic and burns never restore capacity. Permanent Hero Gacha gives account-bound in-game Heroes, mints no NFTs and uses none of the 5,000.
>
> This **supersedes** the placeholder tiers, "Heroes per pack", rarity floors and "Presale Heroes are in-game Heroes" below: a Pack now holds Hunter NFTs. **Still open for the owner:** which class and rarity each Hunter NFT is (random odds, guaranteed floors, or fixed), and how an NFT links to an in-game Hero. Nothing in the game reads NFT ownership, and none of that is implemented. Presale stays disabled until explicit owner approval.

### 4.1 Configuration for your approval
Prepared as `data/presaleConfig.ts` with `approved: false` and `salesEnabled: false`. **These values are placeholders for you to overwrite. I have no real pricing to preserve.**

| Field | Rule |
|-------|------|
| `maxPacksLifetime` | **600**, validated by a test. The sum of all tier allocations must be at most 600 |
| per tier | `id`, `label`, `priceUsdc`, `allocation`, `heroesPerPack`, `guaranteed` (a list of rarity floors, at least one), `randomCount = heroesPerPack - guaranteed.length` |
| rarity odds | one published table per tier (default: the Permanent Gacha table without Mythic) |
| Mythic | never guaranteed. Possible only if you set a Mythic weight on that tier |
| `approved`, `salesEnabled` | both false. The simulation refuses a purchase while either is false |

Placeholder tiers (example only, not a proposal on price): **Scout**, **Vanguard**, **Warlord**, allocations summing to exactly 600, each with a guaranteed floor that rises with the tier (for example Uncommon+, Rare+, Epic+). I need your real tiers, prices, allocations, Hero counts and floors.

### 4.2 Rules the engine enforces
- Guaranteed Heroes first (floor rarity or better), then random Heroes from the published table. Class is uniform across the five classes.
- Before purchase the UI shows: guaranteed Hero count, random Hero count, possible rarities and their rates, price, supply remaining.
- Each purchase and every reward is recorded in a presale ledger (purchase id, tier, timestamp, Hero ids, rarities, previous supply, new supply).
- **Duplicate claim, replay and oversell:** the purchase id is the idempotency key; a second use of an id returns the first result and grants nothing. Supply is decremented in the same step as the grant, never below zero, never above 600.
- Presale Heroes use the same ownership system (`source: 'presale-pack'`, `acquisitionId`). They are **not** Gacha pulls: separate ledger, separate counters, no pity effect, and they are never converted to shards in this phase (D3).
- Local mode cannot make the cap tamper-proof (finding 3). The ledger interface is what a server or contract will implement.

## 5. Permanent Hero Gacha (Milestone 5, local test mode)

### 5.1 Packages and rates (as specified, in integer basis points so the sum is exact)
| Package | Price | Draws |
|---------|------:|------:|
| Single | $2 | 1 |
| Triple | $6 | 3 |
| Five | $10 | 5 |
| Ten | $20 | 10 |

| Rarity | Rate | Basis points |
|--------|-----:|-------------:|
| Common | 45% | 4500 |
| Uncommon | 28% | 2800 |
| Rare | 16% | 1600 |
| Epic | 7% | 700 |
| Legendary | 3.5% | 350 |
| Mythic | 0.5% | 50 |
| **Total** | **100%** | **10000** |

A validator asserts the total is exactly 10,000 basis points; a config that does not sums to 100% is rejected at load. In test mode prices are **test credits**, never USDC.

### 5.2 Pity (four independent counters, sequential draws)
Counters: draws since Rare+, since Epic+, since Legendary+, since Mythic.
1. Before each draw, find the guarantee floor: Mythic if its counter is at least 200, else Legendary if at least 80, else Epic if at least 30, else Rare if at least 10, else none.
2. The draw is rolled from the published table restricted to rarities at or above the floor (rates renormalised), so a guaranteed draw is still random inside the allowed set.
3. After the draw with result rarity `r`, every counter whose tier is at or below `r` resets to 0; every other counter increases by 1. A Mythic therefore resets all four; a Legendary resets Rare, Epic and Legendary; a Rare resets only the Rare counter.
4. Overlap: the highest ready guarantee wins, and a result at that tier satisfies all lower ones in the same step.
5. A 10-draw package is ten sequential draws. It carries no extra guarantee unless you configure one.
6. Counters persist in the save and display as progress bars with "N draws until guaranteed". They never change the published rates.

### 5.3 Duplicates and shards
A draw whose class and rarity are already owned (D2) converts to Hero Shards instead of a new Hero. Proposed amounts, owner-set in config: Common 5, Uncommon 12, Rare 30, Epic 80, Legendary 200, Mythic 500. The result screen and history show the conversion. The shard balance changes only inside the same atomic step that records the transaction, so a replay cannot add shards twice.

### 5.4 Transaction record
`{ transactionId, timestamp, package, mode: 'test', draws: [{ heroId or shardGrant, rarity, pityBefore, pityAfter }] }`, stored in `profile.gacha.history` and idempotent by `transactionId`.

### 5.5 Trusted randomness (what "never the frontend" requires)
- The roll logic is a pure module (`systems/gacha.ts`) that takes an injected random source, so the same code can run on a server.
- A `GachaService` interface defines `purchase(package, requestId)`. This milestone ships only `LocalTestGachaService`, which uses browser randomness and is stamped **TEST MODE: results are generated in your browser and are not valid for real purchases**.
- Production needs a server (or a verifiable randomness design such as commit-reveal or a VRF) that owns the roll, the ledger, the pity state and supply, and signs receipts the game verifies. I will write that interface and a design note but not deploy anything.
- **Owner controls and audit log:** `gachaSettings { enabled, rates, packages, shardValues, pityRules }` with a `settings.version` and an append-only `auditLog` of every change (who, when, old, new). A rate change requires owner approval and shows in the published table with its version. Paid mode cannot be switched on from the UI in this phase.

## 6. UI (Milestone 6)

- **New `/gacha` page:** banner, four packages, rate table, pity progress, history, reveal animation (the Hero's own sprite sheet, rarity frame, class, level and stats), duplicate conversion line, and a permanent "Permanent Gacha is separate from Presale. Test mode." notice.
- **Presale page:** pack cards with the pre-purchase breakdown (guaranteed, random, possible rarities, supply remaining). Purchase is disabled while unapproved.
- **Squad, Hunters, Inventory:** Hero sprite, class, rarity frame, level and XP, individual power, equipment bonuses and squad position, plus **sort and filter** by rarity, class, level and power.
- Rarity visuals shared through one `HeroRarityFrame` component; all rarity colour and effect definitions in one table.

## 7. Save compatibility
- Additive only: `profile.shards`, `profile.gacha { pity, history, auditLog }`, `profile.presale { ledger }`, and `acquisitionId` on Heroes. Missing fields load as defaults; v1 and v2 saves keep working; nothing is deleted.
- The sanitiser accepts `mythic` and levels up to 50. Older saves cannot contain either, so no data is rewritten.
- The existing v1 backup and corrupt-save quarantine stay as they are.

## 8. Economy and safety rules built in
- Free path stays complete: every map and the whole basic game are playable with the starter Warrior; paid Heroes are never required.
- No resale value, returns, jackpots or pooled prizes. No wording suggests any.
- Test credits only; no USDC, no wallet, no chain call. A test greps the new modules for chain, wallet and payment imports.
- Rates, pity rules and purchase conditions are published on the page and come from the same config the engine uses (one source).

## 9. Tests (added in the milestone they belong to)
- **M2:** six multipliers; level 1 to 50 stats are monotonic and level 1 to 30 stats equal today's exactly; XP curve and level-up across 30; lead 100% / support 50%; leveling never changes rarity; old saves load; combat stats equal the stats power uses.
- **M3:** Squad Power equals power of the lead's real combat stats for random squads (Support Aura included); factor breakdown telescopes to the Hero's power; ranks are labels only and monotonic.
- **M4:** 600 hard cap (including concurrent and repeated attempts); guaranteed plus random counts; floors honoured; Mythic never guaranteed by default; replay and duplicate id grant nothing; Presale grants no Gacha pity.
- **M5:** rates total exactly 100%; large-sample distribution within tolerance; every pity threshold (10, 30, 80, 200); overlapping pity cases; replay returns the same result; duplicate to shards with no double credit; history written once; separation from Presale.
- **M6/M7:** sort and filter correctness; no payment or chain code; existing 132 tests and the scene run remain green.

## 10. Decisions and approvals I need from you

| # | Decision | Default I will use |
|---|----------|--------------------|
| D1 | Presale tiers, prices, allocations, NFTs per Pack | **Resolved: final allocation recorded, sales disabled.** Still open: NFT class/rarity rules per Pack, and the NFT-to-Hero link |
| D2 | What is a duplicate Hero | Same class **and** rarity |
| D3 | Presale duplicates | Never converted; always granted as new Heroes |
| D4 | Shard amounts per rarity | 5 / 12 / 30 / 80 / 200 / 500, shown as "reserved for future upgrades" |
| D5 | XP and growth beyond level 30 | Existing formula continues; growth at 60% after 30 |
| D6 | Rank thresholds | 0 / 150 / 300 / 600 / 1,000 / 1,600 / 2,500, tunable |
| D7 | Local test mode now; trusted server before any paid launch | Yes; no server is built this phase |
| D8 | Legal review (loot-box and gambling law, age and region limits, odds disclosure, refunds, terms) | Required before any paid activation; I will not enable paid mode |
| D9 | Stage 4 map gating must include boss completion, not power alone | Recommended and assumed |
| D10 | Rarity change raises stats of existing non-Common test Heroes | Accepted |

## 11. Milestones and stop points
1. **Audit and plan.** This document. *Stop for your approval and the decisions above.*
2. Rarity (six) and levels 1 to 50, with tests. *Stop.*
3. Squad Power breakdown, factors and ranks, with tests. *Stop.*
4. Presale Hero rewards in local simulation, with tests. *Stop.*
5. Permanent Gacha engine, pity, shards, ledger and settings in test mode, with tests. *Stop.*
6. UI: Gacha page, Presale breakdown, sort and filter, rarity frames. *Stop.*
7. Final tests and documentation.

Each milestone ends with `bun run test:game`, `bun run check`, the simulated scene run, a local commit, and a report. Nothing is deployed and no real-money feature is ever activated.
