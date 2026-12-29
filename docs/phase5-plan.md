# RIFT RUNNERS: Phase 5 implementation plan

Status: **proposal, awaiting approval. No source file has been changed.** This document is the only file written while preparing the plan.

Scope: pixel-art overhaul (items, five Heroes), active Squad Power, map progression, and three new maps (Emberfall Caverns, Frostbound Citadel, Abyssal Necropolis), delivered in the eight approved stages.

Contents: 0 Decisions needed, 1 Current architecture, 2 Save migration, 3 Hero data model, 4 Squad and Squad Power, 5 Map unlock requirements, 6 Maps and completion criteria, 7 Boss architecture, 8 Asset production, 9 Tests per stage, 10 Risks, dependencies, rollback.

---

## 0. Decisions needed from you

Defaults are what I will implement if you simply say "approved".

| # | Question | Default |
|---|----------|---------|
| D1 | Only one Hero is controlled in the Phaser game. Should the other active squad members contribute in combat, so Squad Power actually predicts difficulty? | **Yes: Support Aura.** Each non-lead active Hero adds 25% of its attack, max HP and defense to the lead during an expedition. The same 25% weight is used in Squad Power. |
| D2 | May a squad hold two Heroes of the same class? | **No.** One of each class per squad. You may own several of a class. |
| D3 | How is expedition XP shared? | Lead 100%, other active Heroes 50% (configurable), so recruits can level. |
| D4 | Skill gameplay for non-Warrior leads (Assassin, Mage, Ranger, Guardian)? | **Included as Stage 3c**, one skill per class. It can be deferred without blocking later stages. |
| D5 | Add `@napi-rs/canvas` as a **dev-only** dependency so art tests can inspect real pixels? | Yes. I already used it in the sandbox. |
| D6 | The project has no git repository. Run `git init` (local only, no remote) and commit at the end of each stage for rollback? | Yes. Fallback: a tarball snapshot per stage. |
| D7 | What counts as "map completed" for unlocking the next map? | **Defeat that map's boss and extract in the same expedition.** Counted once per expedition id. |
| D8 | Shields need a slot. Add an optional `offhand` equipment slot? | Yes. It is backward compatible with old saves. |
| D9 | The locked placeholder map "Gloamwood Depths" is unused. | Remove it. It is not saved anywhere. |
| D10 | "Walking in four directions". The renderer already mirrors the side view. | Draw down, up and side, and mirror the side sprite for left and right. |
| D11 | Stage 1 adds about 26 new items (shields, bows, staffs, stamina potions, and so on). Where do they come from? | **A clearly labelled local-testing "Dev Armory" panel** on the Inventory page. Existing Forest loot tables and balance stay unchanged. Map reward tables arrive in Stage 4+. |

---

## 1. Current architecture and what each stage touches

### 1.1 What exists today (inspected)

- **Profile and save**
  - `Profile` = `{ hunter: {classId, level, xp}, stash, equipment, stats, lastExpedition?, pending, processedExpeditions }`.
  - Saved under `rift-runners:profile:v1` in `localStorage`. The save also embeds `activeExpedition` while a run is live.
  - Load logic lives in `state/store.ts` (about 420 lines) and settles an abandoned expedition once.
  - **Single Hunter model**: `useStats`, `HunterPanel`, `InventoryPage`, `progression.ts`, `expedition.ts` and `hooks.ts` all read `profile.hunter`.
- **Classes**
  - `data/hunters.ts` defines all five classes with base stats and growth, but only the Warrior is `playable`.
  - Stats come from `computeStats(hunter, equipment)`.
  - XP curve: `40 * level^1.5`, max level 30.
- **Items**
  - 20 items in `data/items.ts`, with slots `weapon | helm | armor | boots | trinket`.
  - Artwork is a `glyph` string drawn by `components/ui/ItemIcon.tsx` with lucide font icons (to be replaced in Stage 1).
  - Consumers: `ItemSlot`, `BackpackPanel`, `EquipmentPanel`, `PendingRewards`, `RunSummary`, `InventoryPage`.
  - In Phaser, loot drops use the generic `loot-bag` and `chest` textures, tinted by rarity.
- **Phaser**
  - One hero texture `hero` is baked from `art/warrior.ts`: 3 facings (down, side, up) x 10 frames (idle 2, walk 4, attack 4).
  - `RiftScene.ts` (about 810 lines) hard-codes the `hero-*` animation keys.
  - `entities.ts` builds monsters from `art/monsters.ts` (wolf, goblin, revenant).
  - `world.ts` builds the static world from `RiftMap`.
- **Maps**
  - `systems/map.ts` (about 510 lines) is Forgotten-Forest-specific: fixed zones, a central arena, landmarks, ruin sites, a camp, and a bog.
  - `data/rifts.ts` holds Forgotten Forest plus the locked placeholder.
- **Boss**
  - Tuning in `data/bossConfig.ts` (Ancient Treant).
  - Rules in `systems/boss.ts`: phases, `attackShapes`, `chooseAttack`, line of sight, `validateBossConfig`, `bossBalanceReport`, `rollBossRewards`.
  - The controller in `phaser/boss.ts` (about 390 lines) is Treant-specific.
  - Art in `art/treant.ts`. The HUD (`BossBar`) is already generic through `BossHud`.
- **Systems that must not change in behaviour**
  - Extraction hold-E.
  - `settleExpedition` idempotency.
  - Carried supplies versus loot.
  - Pending items.
  - A* pathfinding and `NavAgent`.
  - 54 rule tests and a 42-check headless scene run (the scene run lives outside the project).

### 1.2 Files affected per stage

| Stage | New files | Edited files |
|-------|-----------|--------------|
| 1 Item art | `art/palette.ts`, `art/items/*.ts`, `components/ui/ItemSprite.tsx`, `ItemCard.tsx`, `ItemDetailModal.tsx`, `ItemPreview` helpers, `scripts/test-art.ts` | `data/items.ts`, `types.ts` (`offhand`, `art`, `weaponType`, `restoreStamina`), `ItemSlot.tsx`, `EquipmentPanel.tsx`, `BackpackPanel.tsx`, `PendingRewards.tsx`, `RunSummary.tsx`, `InventoryPage.tsx`, `inventory.ts`, `character.ts`, `phaser/sprites.ts` and `entities.ts` (loot sprites), store (stamina potion), `RiftScene.ts` (one key), `index.css` (rarity effects). **Delete** `ItemIcon.tsx`. |
| 2 Hero art | `art/heroes/{warrior,assassin,mage,ranger,guardian}.ts`, `art/heroes/skeleton.ts`, `components/ui/HeroSprite.tsx` | `phaser/sprites.ts`, `RiftScene.ts` (anim key lookup by class), `HunterPortrait.tsx`, `HuntersPage.tsx`, `HunterPanel.tsx`, `data/hunters.ts` (`spriteKey`, skills metadata) |
| 3 Squad and Power | `data/heroes.ts`, `data/powerConfig.ts`, `systems/heroes.ts`, `systems/power.ts`, `systems/saveMigration.ts`, `state/saveV2.ts`, `components/squad/*`, `HeroCollection`, `SquadFormation`, `PowerBreakdown`, `scripts/test-power.ts`, `scripts/test-migration.ts` | `types.ts`, `store.ts`, `hooks.ts`, `character.ts`, `progression.ts`, `expedition.ts`, `HuntersPage`, `InventoryPage`, `HunterPanel`, `PlayPage`, `RiftScene.ts` (lead selection, aura), Navbar |
| 4 Map framework and boss architecture | `data/maps.ts`, `systems/mapProgress.ts`, `systems/balanceModel.ts`, `scripts/balance.ts`, `data/bosses/treant.ts`, `systems/bossDef.ts`, `components/maps/MapSelect.tsx` and `MapCard.tsx`, `audio/events.ts` | `systems/boss.ts` (generalised, Treant behaviour preserved), `phaser/boss.ts` (generic controller), `systems/map.ts` (split into generator plus a per-map recipe), `world.ts`, `entities.ts`, `rifts.ts` (superseded by maps), `store.ts` (map progress and reward claims), `RunSummary`, `PlayPage` |
| 5 Emberfall | map recipe, art modules (ground, objects, 3 monsters, boss), `data/bosses/warden.ts`, loot table, items and art | `maps.ts`, `monsters.ts`, `items.ts`, `sprites.ts` |
| 6 Frostbound | same as 5 | same as 5 |
| 7 Abyssal | same as 5 | same as 5 |
| 8 Final pass | none (tests, docs, balance report) | whatever regressions require |

---

## 2. Save-data migration strategy

**Principles:** never overwrite or delete an existing save. Migration is pure, deterministic and idempotent. The old data stays readable.

### 2.1 Storage layout

- Existing key `rift-runners:profile:v1` is **left untouched** and becomes the permanent backup.
- The new key `rift-runners:profile:v2` is written only after a successful migration.
- On load:
  1. If `v2` exists and parses, use it.
  2. Otherwise, if `v1` exists, run `migrateV1ToV2(v1)`, validate the result, write `v2`, and keep `v1` as it was.
  3. If a save does not parse, do not overwrite anything. Copy the raw text to `rift-runners:profile:corrupt:<timestamp>`, start a default profile, and show a notice.
- Optional compatibility mirror (Stages 3 to 7 only): after each save, also write a v1-shaped projection of the lead Warrior (hunter, equipment, stash, stats). That lets the pre-Phase-5 build continue from nearly current progress if we roll back. It is removed at Stage 8 sign-off. Heroes other than the Warrior exist only in v2, so rollback loses them.

### 2.2 v1 to v2 mapping

| v1 field | v2 destination |
|----------|----------------|
| `hunter {classId, level, xp}` | `heroes[0]` with id `hero-warrior-starter`, `rarity: 'common'`, `source: 'starter'`, same level and xp |
| `equipment` | `heroes[0].equipment` (same item ids) |
| `stash`, `pending`, `processedExpeditions`, `stats`, `lastExpedition` | unchanged (`lastExpedition` gains `mapId: 'forgotten-forest'`) |
| (new) `squad` | `['hero-warrior-starter', null, null, null]`, lead is slot 0 |
| (new) `maps` | `forgotten-forest: { unlocked: true, completions: n, bossDefeated }` where `completions` and `bossDefeated` are derived from `stats.bossKills` and `lastExpedition` |
| (new) `rewardClaims: string[]` | empty. Past boss rewards are already in the stash. |
| `activeExpedition` (live run) | `riftId` becomes `mapId` and `leadHeroId` is set to the starter Warrior. If one is present at load it is settled as `abandoned` exactly as today, **after** migration. |

### 2.3 Guarantees and how they are tested

- Idempotent: `migrate(migrate(x))` equals `migrate(x)`, and running it twice never changes `v2`.
- Conserved: every item stack, pending item, equipped item, XP, level, `processedExpeditions` entry and stat counter survives. A test compares totals before and after.
- Fixtures are real v1 saves generated by the current store before any change: a fresh profile, a mid-game profile, a full-stash profile with pending items, a profile with a live `activeExpedition`, and a profile with an unknown future field.
- A v2 save is never read by v1 logic. A version field plus the key name make that impossible.
- `Profile` consumers move to selectors (`selectLeadHero`, `selectSquad`) in Stage 3a, **before** any gameplay change, so the migration lands as a pure refactor with the whole existing test suite still passing.

---

## 3. Hero data model

```ts
type HeroId = string                       // unique per owned instance

interface HeroInstance {
  id: HeroId                               // e.g. 'hero-warrior-starter', 'hero-mage-7f3a'
  classId: HunterClassId                   // warrior | assassin | mage | ranger | guardian
  rarity: Rarity                           // common .. legendary
  level: number                            // 1..30, same XP curve as today
  xp: number
  equipment: Equipment                     // per Hero: weapon, offhand, helm, armor, boots, trinket
  acquiredAt: number
  source: 'starter' | 'dev-grant' | 'local-recruit'   // never a payment
}

interface HeroClassDef extends HunterClass {  // extends the existing definition
  spriteKey: string                        // Phaser texture and animation prefix
  weaponTypes: WeaponType[]                // sword | axe | dagger | bow | staff | mace
  combatStyle: 'melee-arc' | 'projectile'
  skill: { id: string; name: string; cooldownMs: number; staminaCost: number; effect: SkillEffect }
}
```

- **Rarity** scales a Hero's base-plus-growth stats: attack, max HP, defense and max stamina only. Speed and crit are untouched. Proposed multipliers (`data/powerConfig.ts`, configurable): common 1.00, uncommon 1.06, rare 1.12, epic 1.20, legendary 1.30.
- **Stats:** `computeHeroStats(hero)` = class base, plus growth for `level - 1`, then rarity multiplier, then the sum of that Hero's own equipment. This extends the existing `computeStats` and keeps the Warrior's numbers identical at `common`.
- **Equipment** is per Hero. The Secure Inventory stays shared. Equipping moves an item from the stash to that Hero and back, as today.
- **Class compatibility:** items may declare `weaponType` and optional `classes`. Mismatches are rejected on equip with a clear message (Stage 3).
- **Local ownership only:**
  - **Dev grant:** the Dev panel grants a Hero of a chosen class and rarity.
  - **Local recruit:** a free, local, seeded recruitment reveal (used for the Gacha reveal screen) that costs nothing, calls no network and has no wallet logic.
  - **Duplicates:** owning two of a class is allowed, but only one per class can be in a squad (D2).
- **Validation (`validateProfile`):**
  - Unique Hero ids.
  - `squad` has four entries, each a known id or null.
  - No id appears twice, and no two squad entries share a class.
  - Every equipped item exists.
  - `level` is 1..30.
  - Invalid data is repaired rather than discarded (for example, an unknown item is returned to the stash).

---

## 4. Four-slot squad and the Squad Power formula

### 4.1 Squad rules

- Four slots. Slot 0 is the **lead**, the Hero you control in the Phaser game. Slots 1 to 3 are supports.
- Only Heroes in slots count for power and for map access. The collection total is never used.
- The squad cannot be edited during a live expedition.
- An empty squad is invalid. The lead slot must always hold a Hero.

### 4.2 One authoritative power function

All power maths lives in `systems/power.ts` and is configured only in `data/powerConfig.ts`. The UI, the map unlock check, the recommendations and the tests all import this one module. No other file may compute power. A test greps for that.

```
offense  = attack * (1 + crit * (critMultiplier - 1))          // critMultiplier = PLAYER_COMBAT 1.75
ehp      = maxHp * refHit / max(refHit * 0.25, refHit - defense) // effective HP against a reference hit
raw      = sqrt(offense * ehp)
power    = round(raw * scale)                                   // scale set so baseline Hero = 100

SquadPower = power(lead) + supportWeight * ( power(support1) + power(support2) + power(support3) )
```

- `refHit = 20` (the Hollow Revenant's attack, the common heavy hit in the Forest).
- `supportWeight = 0.25`. Under D1, supports grant the lead the same share of their attack, max HP and defense during an expedition, so the number reflects combat.
- `scale` is computed from the **baseline**: Warrior, level 1, common, starter gear (`rusted-longsword`, `padded-jerkin`). It scores exactly 100. The baseline is a config reference, not a hard-coded number.

Why a geometric mean: doubling attack or doubling survivability alone does not double a Hero. Both must grow, which matches how time-to-kill and damage taken multiply in real fights.

> **Stage 3 revision (formula).** The first draft summed the supports' standalone power at 25%. Testing showed that number drifts from what the lead actually fights with (up to 44% across 780 squads, because stats add linearly but power is a geometric mean). The implemented rule keeps the approved Support Aura (25% of each support's attack, health and defense) and defines **Squad Power as the power of the lead with that aura applied**. It is exactly the stats used in a Rift, so it predicts combat by construction. Squad of Warrior plus bare level 1 Assassin, Mage and Ranger scores **170** (the draft said about 148). Stage 4 re-derives the unlock thresholds from this definition.

### 4.3 Calibration from the current game (computed from the existing stats)

| Hero (common) | Power |
|---------------|-------|
| Warrior L1, starter gear (baseline) | **100** |
| Warrior L3 / L5 / L8 / L10 starter gear | 133 / 174 / 263 / 325 |
| Warrior L20 / L30 starter gear | 506 / 688 |
| Warrior L1, mid-tier gear set | 171 |
| Warrior L5 mid / boss gear | 291 / 367 |
| Assassin / Mage / Ranger / Guardian L1, no gear | 61 / 65 / 67 / 80 |
| Squad: Warrior L1 starter gear plus Assassin, Mage, Ranger L1 bare | about 148 |

These come from the actual `computeStats` output. The exact table will be regenerated by a test, and the constants in `powerConfig.ts` can be tuned in one place.

### 4.4 Breakdown shown in the UI

- Per Hero: base class stats, level growth, rarity bonus, equipment bonus per slot, final stats, offense, effective HP, final power. Each equipped item also shows its **marginal power** (power with it minus power without it).
- Squad: slot, role (lead or support), the Hero's power, its weight, and its contribution, followed by the total and the ratio to the baseline.
- Recalculation is immediate: power is a derived selector, never a stored value, so equipping an item, changing the squad or levelling a Hero updates every view in the same render.

### 4.5 Tests (Stage 3)

- Baseline Hero equals exactly 100 and the calibration table above is reproduced.
- Power is monotonic in level, rarity and equipment, and never decreases when a stat is added.
- Equipment contribution: marginal power matches before-and-after power.
- Supports count only when active. The collection total is never used.
- Duplicate instance or duplicate class in the squad is rejected by the action and by `validateProfile`.
- UI selector and map-unlock check return the same number for the same profile.
- Combat link: lead stats with the aura applied, scored with the same formula, land within 15% of `SquadPower`.

---

## 5. Map unlock requirements from actual combat balance

### 5.1 Method

1. **Anchor:** Forgotten Forest is the only map with real play-test data, so it defines the baseline. It stays always unlocked with a recommended power of 100.
2. **Balance model** (`systems/balanceModel.ts`, run by `scripts/balance.ts`): an analytic fight model using the same constants as the game (`PLAYER_COMBAT`, `resolveHit` variance and crit, stamina costs, monster stats, boss telegraph and recovery times).
   - Player damage rate = average hit versus enemy defense times the swing rate allowed by stamina.
   - Enemy damage = enemy attack per second times an exposure time times `(1 - avoidance)`.
   - Avoidance is 50% for regular enemies and 60% for boss telegraphs.
   - A map is "cleared at power P" when expected damage over the reference route (N regular kills plus the boss) is at most 75% of max HP plus three healing draughts.
3. **Calibrate the model on the Forest**, so the baseline build lands at about the Forest's budget. That fixes the constants.
4. **Derive each new map's requirement** by solving for the Hero build whose power just clears that map under the same model.
5. **Tune monsters and bosses, not thresholds:** enemy HP and attack scale roughly with the multiplier below, because required power scales with the product of enemy toughness and enemy damage. `scripts/balance.ts` and a test fail if a map's solved power drifts more than 10% from its target.

### 5.2 Proposed thresholds (first values, validated in Stage 4)

| Map | Multiplier of baseline | Required Squad Power | Also requires |
|-----|------------------------|----------------------|----------------|
| Forgotten Forest | 1.0 | none (recommended 100) | none |
| Emberfall Caverns | 1.5 | **150** | Forest completed (boss defeated and extracted, D7) |
| Frostbound Citadel | 2.5 | **250** | Emberfall completed |
| Abyssal Necropolis | 4.0 | **400** | Frostbound completed |

What these mean in practice with today's stats:

- 150 is a lone Warrior at about level 4, or a Warrior with a bare Assassin, Mage and Ranger plus a few levels, or a mid-tier gear set.
- 250 is about level 7 to 8 on starter gear, or level 3 to 4 with mid-tier gear plus supports.
- 400 is about level 14 to 15 on starter gear, or level 8 to 10 with strong gear plus a levelled squad.
- Four fresh level-1 Heroes score only about 175, because supports count at 25% each. Collecting Heroes cannot unlock a map on its own.

The multipliers (1.5, 2.5, 4.0) match your recommended team power figures. They are config values in `data/maps.ts`; the required power is computed as `ceil5(baseline x multiplier)`.

### 5.3 Unlock evaluation and the map selection screen

`systems/mapProgress.ts` returns, for each map: `unlocked`, a list of checks (power, previous-map completion, boss defeat), current versus required power, and the exact deficit.

When the squad is underpowered the UI shows the exact shortfall ("Needs 54 more Squad Power") and the top three recommended upgrades. These are computed by trying each candidate with the shared power function:
- a Hero level-up (Hero and the level needed),
- an item in the Secure Inventory that raises power (marginal gain),
- an unused Hero that could take a support slot.

The map card shows artwork (a generated pixel scene), recommended and current power, difficulty, boss name and mechanics summary, exclusive rewards, unlock conditions and completion status (never completed, completed, boss defeated count).

---

## 6. The four maps: scope and completion criteria

Forgotten Forest is **not rebuilt**. Its generated layout, monsters, Ancient Treant, loot, extraction and hold-E rules are frozen by compatibility tests (section 9) before any shared code is touched. The map generator is split into a shared toolkit (paths, ruins, placement, solid grid, spawn zones) plus one **recipe per map**; the Forest recipe must reproduce today's output for the same seed.

### Definition of "playable map" (applies to maps 2 to 4)

A map is complete only when **all** of these hold:

1. A generated, seeded layout with a solid grid, a central or distinct boss arena, at least 6 named zones and 3 landmarks, and collision.
2. At least 5 distinct monster spawn zones, with the portal placed far from the arena and out of every spawn zone.
3. Three enemy types, each with unique sprites (idle 2, walk 4, attack 3 frames), pathfinding that works on the new terrain, and wired into combat, loot and XP.
4. A boss with at least 3 attacks across 2 phases, every attack telegraphed (at least 700 ms), shape equals damage area, no attacks through walls, and no stun-lock. It passes `validateBossDef`.
5. A map-specific loot table, boss reward (granted once), and exclusive items with art and source text.
6. An extraction portal (hold E, 3 seconds) and a map-specific completion summary.
7. Sound event hooks (section 6.4). No audio files are required.
8. The balance model validates the unlock power within 10%. Rules tests and a headless scene run pass: start, kill, loot, boss, reward once, extract, die, refresh.

### 6.1 Emberfall Caverns (target power 150)

- **Terrain:** basalt floor, glowing crystals, lava rivers (hazard tiles that damage over time, with an animated lava frame), ruined underground halls, dark cavern walls, ash decor.
- **Enemies:** Ember Wolf (fast, leaves a short burn trail), Lava Golem (slow, high HP and defense, ground slam telegraph), Fire Cultist (ranged fire bolt, introduces **enemy projectiles**, a new system).
- **Boss: Infernal Warden:**
  - Flame Wave (rectangular lane telegraph).
  - Lava Pool (circle that leaves a damaging pool for a few seconds).
  - Meteor Rain in phase 2 (several circle telegraphs).
  - Unique mechanic: in phase 2 lava creeps in from the arena edge, shrinking safe ground (hazard tiles, slow and visible).
- **Exclusive rewards:** Ember Core, Flame Armor, Fire Blade, volcanic crafting materials (items are fully designed with art in this stage), plus the guaranteed boss trophy.
- **Stats start point:** monster HP and attack at about 1.5 times the Forest tier; XP scaled to match.

### 6.2 Frostbound Citadel (target power 250)

- **Terrain:** snowfields, ice, frozen stone corridors, abandoned towers, frozen lakes (decor only, no sliding), snowfall and drifting fog.
- **Enemies:** Frost Wolf (fast pack hunter with a slowing bite), Ice Knight (shield frontal guard, flank to hit), Frozen Archer (ranged, reuses the projectile system from Stage 5).
- **Boss: Frozen King:**
  - Ice Lance Barrage (line telegraphs).
  - Frost Nova (circle with a slow that stacks as **Chill**).
  - Throne Shatter in phase 2 (summons two Ice Knights).
  - Unique mechanic: Chill reduces speed per stack. Standing near a brazier clears it, so braziers are placed on purpose.
- **Exclusive rewards:** Frost Crystal, Icebreaker Sword, Frozen Armor, frost crafting materials, boss trophy.
- **Stats start point:** about 2.5 times the Forest tier.

### 6.3 Abyssal Necropolis (target power 400)

- **Terrain:** cursed ruined temples, crypts, violet energy cracks in the floor, dark stone, spectral braziers, bone piles.
- **Enemies:** Cursed Knight (heavy melee that curses for reduced healing), Shadow Reaper (fast, blinks short distances), Abyss Wraith (ranged soul bolt, passes through some obstacles visually but is blocked by walls for damage).
- **Boss: Abyssal Overlord:**
  - Void Blink (the boss teleports to a telegraphed circle, then slams).
  - Curse Beams (rectangle lanes).
  - Summon Wraiths in phase 2.
  - Unique mechanic: Soul Drain, where the boss heals only while damage zones are unavoided, so it rewards dodging.
- **Exclusive rewards:** Abyss Essence, legendary equipment, Ancient Relics, high-tier crafting materials, boss trophy.
- **Stats start point:** about 4 times the Forest tier.

### 6.4 Sound event hooks (music-ready)

`audio/events.ts` defines a typed event bus and an event list: `map:enter`, `area:enter`, `combat:start`, `combat:end`, `hit:player`, `hit:enemy`, `enemy:death`, `boss:engage`, `boss:telegraph`, `boss:strike`, `boss:phase`, `boss:defeated`, `loot:drop`, `loot:pickup`, `extract:start`, `extract:cancel`, `extract:complete`, `player:death`, `ui:equip`, `ui:claim`. Each map's data names a `music` cue and an `ambience` cue (strings only). No sound files are bundled, so the hooks are testable without audio.

### 6.5 Reward rules shared by all maps

- Rewards come from a per-map table in `data/maps.ts` (guaranteed items, weighted chances, and exclusive items).
- A boss reward is claimed using the id `mapId:bossId:expeditionId`. The id is stored in `rewardClaims` in the same save write as the items, so a retry, a duplicate event or a reload can never grant it twice.
- Extracted loot, death penalties, carried supplies and pending overflow keep working exactly as today; the new items pass through the same settlement code.
- Map-exclusive items carry a `source` field ("Dropped by the Infernal Warden") shown in descriptions, and a map-colour tag in the Inventory.
- Cosmetics are display items only. There are no cash rewards and no guaranteed financial returns.

---

## 7. Reusable boss architecture (Ancient Treant preserved)

### 7.1 Design

```
data/bosses/treant.ts      BossDef (data only; derived from today's bossConfig.ts values)
data/bosses/<other>.ts     BossDef for each new boss
systems/bossDef.ts         types: BossDef, AttackDef, ShapeSpec, PhaseDef
systems/boss.ts            generic rules: phase, chooseAttack, attackShapes, LOS, validate, report
phaser/boss.ts             generic BossController state machine
phaser/bossBehaviors/      one small module per special effect: hazard, summon, teleport, debuff, projectile
phaser/art/bosses/*        sprite sheets
```

- `BossDef` holds: ids and names, health, attack, defense, speed, XP, size, phase thresholds, per-phase decision gaps and speed multipliers, hit grace, arena geometry, reward table, and `attacks`.
- `AttackDef` holds: label, telegraph and recovery time per phase, damage multiplier, usable distance range, weights per phase, a `ShapeSpec` (cone, circle, **rect**, ring), a targeting mode (self, player, spread, arena-random), a count per phase, and an effect list.
- **The same shape definition draws the warning and tests the hit**, as today. Rectangles are added to `BossShape` with their own `contains` test.
- The controller keeps the proven states: dormant, chase, telegraph, recover, transition, dead, plus the leash and arena clamp, `inDanger` marker, NavAgent chasing and hit grace.
- `validateBossDef` enforces the fairness rules already enforced for the Treant (telegraph at least 700 ms, recovery at least 600 ms, hit grace at least 600 ms) and checks each attack's damage budget against the balance model.

### 7.2 Keeping the Ancient Treant identical

1. **Before refactoring**, record golden fixtures from the current code: for fixed seeds, the sequence of `chooseAttack`, `rootTargets`, `attackShapes`, phase transitions, damage values and timing for both phases.
2. Move the Treant's numbers into `data/bosses/treant.ts` (importing today's `bossConfig.ts` values, not retyping them).
3. Refactor `systems/boss.ts` and `phaser/boss.ts` behind the same exports.
4. The golden tests must pass with **no fixture change**. The existing 54 rule tests and the 42-check headless run must also pass unchanged.
5. Only after that is the first new boss built on the generic code.

Treant-only visuals (root spikes) move to `bossBehaviors/treantRoots.ts`; behaviour does not change.

### 7.3 New engine pieces required (each introduced in the stage that first needs it)

| Piece | First needed | Notes |
|-------|--------------|-------|
| Enemy projectiles | Stage 5 (Fire Cultist) | simple travelling circle with the existing collision grid |
| Hazard tiles and damage-over-time pools | Stage 5 | tick damage, counted by the same hit grace |
| Debuffs (Chill, Curse) | Stage 6 and 7 | a small status system on the player, shown in the HUD |
| Boss summons | Stage 6 | spawns normal monsters with the existing spawner |
| Boss teleport | Stage 7 | telegraphed destination circle |

---

## 8. Pixel-art asset production plan

### 8.1 Pipeline (extends what already works)

- Art is **procedural**: drawing functions on a 2D canvas, baked into textures at startup, as `art/*` does today. This keeps assets original, small, deterministic and reviewable.
- One shared palette (`art/palette.ts`, about 32 colours), steel, gold, leather, wood, cloth, rarity colours, and ember, frost and abyss ramps. All sprites use three-tone shading, light from the top left, and a 1 px dark outline (`#080b13`).
- **Resolutions:** items 16x16, Heroes 28x28 (32x32 for long weapons), regular monsters 24 to 36 px, bosses 56 to 72 px, tiles 16x16, everything displayed at 2x in the game and shown with `image-rendering: pixelated` in the interface.
- **Single source of truth:** `ITEM_ART[itemId]`, `HERO_ART[classId]`, `MONSTER_ART[id]`, `BOSS_ART[id]`. The React interface renders the same draw functions through a cached `<canvas>` data URL (`ItemSprite`, `HeroSprite`), and Phaser bakes the same functions into textures. One artwork, every surface.
- **Review loop for every batch:** render the sheet to a PNG in the sandbox, view it, fix problems, then integrate. I will state plainly which sprites I reviewed and which I did not.

### 8.2 Item catalogue (Stage 1 builds all of it)

- **Existing 20 items** each get their own sprite.
- **New, about 26** (data plus art, obtainable through the Dev Armory only, D11):

| Group | Items |
|-------|-------|
| Axes | hatchet |
| Daggers | rift-dagger, shadowfang-dagger |
| Bows | hunters-bow, wardens-longbow |
| Staffs | apprentice-staff, riftwood-staff |
| Shields (new `offhand` slot) | oak-buckler, iron-kite-shield, wardens-bulwark |
| Helms | leather-hood, sage-hat |
| Armor | cloth-robe, hunters-cloak, plate-cuirass |
| Boots | iron-greaves |
| Accessories | silver-band, sage-amulet |
| Potions | stamina-draught, greater-stamina-draught |
| Crafting resources | iron-ingot, tanned-hide, arcane-dust, herb-bundle |
| Boss and legendary | crown-of-the-hollow (legendary helm), treant-trophy |

- Total about 46 item sprites at Stage 1. Map items (Ember Core, Fire Blade, Frost Crystal, and so on) arrive in their own stages. Crafting is **art and data only**: there is no crafting system in this phase.
- **Rarity presentation** (interface effects, not artwork): a coloured frame with corner studs, an inner glow, a slow shimmer on legendary (transform and opacity animation only), and a rarity-coloured name. Quantity is a small badge in the cell's bottom-right padding so it never covers the sprite.
- **Click to preview:** a detail dialog with a 6x sprite, stats and the difference versus the equipped item, description, source, and actions (equip, unequip, use, discard, claim).
- The `glyph` field and the lucide `ItemIcon` are removed. No emoji or font icons are used as item art. A lint-style test enforces it.
- **Loot drops in Phaser** show the item's own sprite (single drop) or a bag with the top item floating above it (multiple), with the rarity glow and beam already in the game.
- **"Shop interfaces":** there is no shop or economy in the game today. Stage 1 ships a reusable `ItemCard` that a shop could use, but I will not build a shop in this phase.

### 8.3 Heroes (Stage 2)

- Five classes built on a shared body skeleton with class-specific layers: **Warrior** (plate, plume, sword), **Assassin** (hood, scarf, twin daggers), **Mage** (robe, pointed hat, staff with orb), **Ranger** (hooded cloak, quiver, bow), **Guardian** (heavy plate, tower shield, mace).
- Per class, per facing (down, up, side; side mirrored for left and right): idle 2, walk 4, attack 4, skill 4, hit 2. Plus one death sequence of 5 frames. That is 53 frames per class, 265 in total.
- Skill animations are art in Stage 2; skill **gameplay** for non-Warrior leads is Stage 3c (D4).
- Used in the Phaser game, Hero Collection, Squad Formation, the Inventory character panel, the Battle HUD, the recruit reveal and Hero detail screens, through `HeroSprite` playing the same frames. The placeholder SVG portraits are removed.

### 8.4 Monsters, bosses and maps (Stages 5 to 7, one map at a time)

| Per map | Count |
|---------|-------|
| Ground tile kinds (with fringes, hazard and animated variants) | 6 to 8 |
| Environment object sprites (trees or crystals, ruins, props, landmarks) | about 25 to 40 |
| Enemy sprite sheets (idle 2, walk 4, attack 3, plus a ranged cast frame where needed) | 3 |
| Boss sheet (about 12 to 16 frames, normal and enraged variants) plus effect sprites | 1 |
| Map card artwork (a pixel scene rendered from the map generator) | 1 |

Assets are produced and reviewed **one map per stage**, never all at once.

---

## 9. Tests required after each stage

Every stage must end with `bun run test:game` (existing and new tests), `bun run check`, and the headless scene run, all green, before the next stage starts. All current tests stay in place.

**Stage 1 (item art and UI)**
- Every `ItemDef` has art, and the mapping is exhaustive both ways.
- Sprite pixel checks (dev-only canvas): non-empty, inside 16x16, palette-only colours, an outline on the border, and distinct from every other item (no duplicate pixel data).
- Rarity visuals exist for all five rarities. Quantity badge layout does not overlap the art area.
- `offhand` slot: equip, unequip, swap, and an old save with no `offhand` loads unchanged.
- Stamina potion restores stamina exactly once per item.
- No lucide, emoji or font-icon import in item components.
- The item detail data builder returns correct stat differences.
- Existing inventory, settlement and persistence tests pass unchanged.

**Stage 2 (Hero art)**
- Every class has all animation keys and the right frame counts. Each frame is non-empty and fits its cell.
- Facing mirror rule works. Hero sheets exist for all five classes. No placeholder SVG import remains.
- Warrior sprite still drives the playable game with the same animation timing.

**Stage 3 (heroes, squad, power, migration)**
- Migration: fixtures, idempotence, conservation, corrupt-save handling, live-expedition settle after migration.
- Power: all of section 4.5.
- Squad: duplicate instance, duplicate class, empty lead, and editing during a run are all rejected.
- Equipment per Hero, XP sharing, class compatibility on equip.
- Dev grant and local recruit produce valid Heroes and consume nothing.
- The full Forest flow, run through the headless scene, still passes with the Warrior as lead.
- 3c only: each class's skill respects cooldown, stamina and range, with a headless test.

**Stage 4 (map framework and boss refactor)**
- Treant golden fixtures unchanged. All 54 plus 42 tests unchanged.
- Forest generator output identical for fixed seeds (hash of the map).
- Unlock logic: every combination of power and completion. Never unlocked by collection size. Exact deficit and recommendations are correct.
- Reward claims: unique per `mapId:bossId:expeditionId`, retry-safe, reload-safe, written atomically with the items.
- `validateBossDef` accepts the Treant and rejects unfair definitions.
- Balance model reproduces the Forest anchor, and its derived thresholds sit within 10% of 150, 250 and 400 for placeholder map data.

**Stages 5 to 7 (each map)**
- Generation: seeds produce a solid grid, reachable portal and arena, spawn zones valid, no spawn inside solids or near the portal.
- Loot tables: only valid items, exclusive items appear only on that map, and rolls are within bounds.
- Boss: definition validates, warning shape equals hit shape, line of sight, phases, once-only reward, no stun-lock.
- Art registry completeness and pixel checks for the map's sprites.
- Unlock evaluation for the map. Balance model within 10% of the target.
- Headless scene run: start, kill, loot, boss, reward once, extract, die, refresh.
- Extraction and death rules, carried supplies and pending overflow on the new map.

**Stage 8 (final)**
- Full regression, a cross-map run, save round trip from the oldest fixture through all maps, balance report, and an updated README and AGENTS notes.

Not claimed anywhere: real-browser visual play-testing. I can run headless scene checks and render sprite sheets I can look at, but I cannot see WebGL output.

---

## 10. Risks, dependencies, rollback

| Risk | Impact | Mitigation |
|------|--------|------------|
| Save migration bug | Lost progress | v1 never overwritten, pure idempotent migration, fixtures from real saves, corrupt-save quarantine, v1 compatibility mirror until Stage 8 |
| Single-Hunter assumptions spread across 6+ files | Regressions in Stage 3 | Stage 3a is a no-behaviour refactor to selectors first, with the whole suite green |
| Power does not reflect combat (only one Hero fights) | Maps feel too easy or too hard | D1 Support Aura plus the combat-link test, balance model anchored on the Forest |
| Balance model is analytic, not play-tested | Thresholds may feel off | Thresholds are config; the report shows the margin; you play-test and I retune |
| Boss refactor changes Treant behaviour | Regression in a working fight | Golden fixtures captured before touching code |
| New engine pieces (projectiles, hazards, debuffs, summons, teleport) | Scope growth | Each introduced only in the stage that needs it, with its own tests |
| Art volume (about 265 Hero frames, 9 monsters, 3 bosses, about 46 items now) | Quality and time | Procedural pipeline, per-batch visual review, one map per stage, descope list below |
| Class variety (ranged and skill combat) | Stage 3c grows | Marked deferrable (D4) without blocking maps |
| Phaser load and performance on bigger maps | Slower scenes | Reuse baked ground canvas, depth sorting and per-frame pathfinding budget; test object counts per map |
| Native dev dependency (`@napi-rs/canvas`) | Install issue | Dev-only, optional tests degrade to a registry-only check if absent |
| No git history | No clean rollback | D6: local `git init` plus one commit per stage; fallback tarball per stage |

**Dependencies between stages:** 1 and 2 are independent of each other. 3 needs 2 (class sprites) but not 1. 4 needs 3 (squad power for unlocks). 5, 6 and 7 need 4. 8 needs all.

**Rollback:** each stage ends in a clean commit or snapshot, with all tests green. If a stage fails its gate it is reverted to the last good commit rather than patched on top. Saves written by a rolled-back build are safe because v1 is untouched; any new Heroes made in v2 would be unavailable to the old build, which is stated in the notice shown if a v1-only build ever runs.

**Rules that hold throughout:**
- The Warrior stays playable at every stage.
- No save is reset or overwritten.
- No real-money payments, NFTs, gacha transactions or blockchain code. Recruitment is local, free and seeded.
- No contracts are deployed.
- Each stage leaves the app runnable.
- The Presale page and its configuration are not touched.

---

## Stage 1 preview (what I will do first after approval)

1. Create the shared palette and the item art registry, then draw all items in batches (weapons, armor, accessories, potions, materials, boss items), viewing each batch as a rendered PNG before integrating.
2. Extend item data: `art`, `weaponType`, `offhand` slot, stamina potions, new items. Retire `glyph` and delete `ItemIcon`.
3. Replace `ItemSlot`, `EquipmentPanel`, `BackpackPanel`, `PendingRewards` and `RunSummary` visuals with the sprite component and rarity frames. Add the click-to-preview dialog and the Dev Armory panel.
4. Use the item sprite for loot drops in Phaser.
5. Add the Stage 1 tests, run `bun run test:game` and `bun run check`, run the headless scene run, then stop and report before Stage 2.
