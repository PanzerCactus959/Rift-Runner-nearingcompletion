# Presale contract specification (requirements only)

**Status: no contract is written, deployed or audited.** This document states what the Presale smart contract must enforce. The limits cannot live only in the frontend or the local ledger: browser state can be edited by the player. The local reference model is `src/chain/presaleLedger.ts` and its tests (`scripts/test-presale.ts`). A contract must reproduce the same behaviour, then pass its own tests and an independent audit before any deployment or real payment.

Presale is disabled until the owner explicitly approves. Nothing here accepts USDC today.

## Final allocation (immutable)

| Tier | Packs | Price (USDC) | Hunter NFTs per Pack |
|------|------:|-------------:|---------------------:|
| Starter | 240 | 5 | 1 |
| Adventurer | 150 | 10 | 2 |
| Elite | 100 | 20 | 3 |
| Champion | 70 | 40 | 5 |
| Founder | 40 | 80 | 10 |
| **Total** | **600** | | **1,590** |

Lifetime Hunter NFT hard cap: **5,000**. Unallocated capacity: 3,410 (never auto-allocated or minted).

## Required on-chain invariants

1. `sold[tier] <= allocation[tier]` for every tier. Allocations, prices and NFT counts are set at construction and **cannot be changed by anyone**, including the owner. No function adds a tier, raises a number or mints extra Packs.
2. `sum(sold) <= 600`. When 600 are sold the presale is permanently finished.
3. `totalLifetimeMinted` is a monotonic counter incremented on every Hunter NFT mint and never decremented. `burn` reduces circulating supply only and never restores mint capacity.
4. A mint reverts if `totalLifetimeMinted + n > 5000`.
5. `sold` and remaining are stored and readable **per tier** (`sold(tier)`, `remaining(tier)`).
6. A purchase is all or nothing: quantity above the tier's remaining reverts, with no partial fill.
7. Sales are off until the owner calls a one-way `openSales()` after approval. Approval cannot be bypassed.
8. Purchases are atomic (checks, state update, then payment pull and mint; reentrancy guarded). Two purchases in the same block can never oversell, because each runs against current storage.
9. Permanent Hero Gacha has no contract path to the Hunter NFT mint counter. Account-bound in-game Heroes are not NFTs.
10. Events for every purchase (buyer, tier, quantity, NFT ids, price paid, soldAfter, totalLifetimeMinted).

## Required contract tests (Foundry)

- Exact per-tier allocation, price and NFT constants, and the 600 / 1,590 sums.
- Sold-out per tier and in total; the next purchase reverts; no way to raise supply.
- Quantity above remaining reverts and leaves state unchanged.
- Fuzz: random buyers and quantities never break invariants 1 to 4; invariant test on `totalLifetimeMinted` monotonicity including burns.
- Same-block and reentrancy attempts cannot oversell.
- Sales cannot start without owner approval; only the owner can open them, once.
- Gacha never touches the mint counter (no external call path).

## Not decided yet (owner)

- Which class and rarity each Hunter NFT is (random with published odds, floors, or fixed) and how it is generated trustworthily.
- How an owned NFT relates to an in-game Hero. Gameplay never requires owning an NFT.
- Legal review (random rewards, consumer protection, age and region limits), refunds and terms before any paid sale.
