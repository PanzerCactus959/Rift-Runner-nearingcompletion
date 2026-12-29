import { useSyncExternalStore } from 'react'
import { getItem } from '../data/items'
import { getRift, DEFAULT_RIFT_ID } from '../data/rifts'
import { BACKPACK_SLOTS, STASH_SLOTS, addItem, planTransfer, removeItem } from '../systems/inventory'
import { assignSquadSlot, clearSquadSlot, equipOnHero, findHero, grantHero, leadHero, unequipFromHero } from '../systems/heroes'
import { expeditionStats } from '../systems/power'
import { SAVE_KEY_V1, SAVE_KEY_V2, defaultProfile, parseSave } from '../systems/saveMigration'
import {
  beginExpedition,
  claimPending as claimPendingItems,
  discardFromStash,
  pendingTotal,
  settleExpedition,
  stackLabel,
  type ExpeditionRecord,
  type Settlement,
} from '../systems/expedition'
import { initialExtraction, type ExtractionState, type RunOutcome } from '../systems/extraction'
import { randomSeed } from '../systems/rng'
import type { StatusView } from '../systems/status'
import { evaluateUnlock } from '../systems/mapProgress'
import type { BossHud } from '../systems/boss'
import type { HunterClassId, ItemDef, ItemSlot, ItemStack, Profile, Rarity, Stats, Vec2 } from '../types'

export type LogTone = 'info' | 'loot' | 'combat' | 'warn' | 'good'

export interface LogEntry {
  id: number
  text: string
  tone: LogTone
}

export interface RunState {
  status: 'idle' | 'active' | 'ended'
  riftId: string
  seed: number
  hp: number
  stamina: number
  maxHp: number
  maxStamina: number
  /** 0..1 */
  instability: number
  /** Expedition id, used to make settlement idempotent. */
  expeditionId: string
  startedAt: number
  /** Squad when the run began, lead first. They share the XP. */
  heroIds: string[]
  /** Healing draughts lent from the Secure Inventory. Unused ones always return. */
  carried: ItemStack[]
  /** Loot found this expedition (the Field Inventory). Lost on death. */
  backpack: ItemStack[]
  kills: number
  xpEarned: number
  levelsGained: number
  extraction: ExtractionState
  /** Live hunter position in world pixels, for the minimap. */
  playerPos: Vec2 | null
  /** Boss health and phase for the HUD. Null when the Rift has no boss. */
  boss: BossHud | null
  /** Active status effects on the hunter, for the HUD. */
  statuses: StatusView[]
  /** Set once when the boss dies. Guards rewards and XP against being processed twice. */
  bossDefeated: boolean
  log: LogEntry[]
  settlement: Settlement | null
}

export interface GameState {
  profile: Profile
  run: RunState
  selectedRiftId: string
  /** The Hero shown on the Inventory page: whose gear you are editing. Not saved. */
  selectedHeroId: string
  /** One-off message for the UI, e.g. after an unfinished expedition was settled on load. */
  notice: string | null
}

function idleRun(): RunState {
  return {
    status: 'idle',
    riftId: DEFAULT_RIFT_ID,
    seed: 0,
    hp: 0,
    stamina: 0,
    maxHp: 0,
    maxStamina: 0,
    instability: 0,
    expeditionId: '',
    startedAt: 0,
    heroIds: [],
    carried: [],
    backpack: [],
    kills: 0,
    xpEarned: 0,
    levelsGained: 0,
    extraction: initialExtraction,
    playerPos: null,
    boss: null,
    statuses: [],
    bossDefeated: false,
    log: [],
    settlement: null,
  }
}

/** What is written to storage: the profile plus, while a run is live, enough to settle it if the page is lost. */
interface SaveData extends Profile {
  activeExpedition?: ExpeditionRecord
}

function recordOf(run: RunState): ExpeditionRecord {
  return {
    id: run.expeditionId,
    riftId: run.riftId,
    seed: run.seed,
    carried: run.carried,
    loot: run.backpack,
    kills: run.kills,
    xp: run.xpEarned,
    bossDefeated: run.bossDefeated,
    startedAt: run.startedAt,
    heroIds: run.heroIds,
  }
}

function persist(profile: Profile, run: RunState) {
  try {
    const data: SaveData = { ...profile, activeExpedition: run.status === 'active' ? recordOf(run) : undefined }
    // Only the v2 key is ever written. The v1 text stays exactly as it was, as a backup.
    localStorage.setItem(SAVE_KEY_V2, JSON.stringify(data))
  } catch {
    // Storage may be unavailable (private mode). Progress simply will not persist.
  }
}

type Stored = { kind: 'missing' } | { kind: 'text-invalid'; text: string } | { kind: 'json'; text: string; value: unknown }

function readStored(key: string): Stored {
  const text = localStorage.getItem(key)
  if (text === null || text === '') return { kind: 'missing' }
  try {
    return { kind: 'json', text, value: JSON.parse(text) }
  } catch {
    return { kind: 'text-invalid', text }
  }
}

/** A save that cannot be read is copied aside, never deleted or overwritten. */
function quarantine(text: string) {
  try {
    localStorage.setItem(`rift-runners:profile:corrupt:${Date.now()}`, text)
  } catch {
    // nothing more we can do
  }
}

/**
 * Local dev progress only. Never read from or written to a chain.
 *
 * Load order: the v2 save, else the v1 save migrated to v2 (v1 is left untouched), else a new profile.
 * If the page was closed mid-expedition the world cannot be restored, so the expedition is settled
 * once as abandoned: loot is lost, borrowed supplies come back, and the XP earned is kept.
 */
function loadSave(): { profile: Profile; notice: string | null } {
  let notices: string[] = []
  try {
    let parsed: ReturnType<typeof parseSave> | null = null
    const v2 = readStored(SAVE_KEY_V2)
    if (v2.kind === 'text-invalid') {
      quarantine(v2.text)
      notices.push('Your latest save could not be read. A copy was kept and an older save was used.')
    } else if (v2.kind === 'json') {
      try {
        parsed = parseSave(v2.value)
      } catch {
        quarantine(v2.text)
        notices.push('Your latest save was damaged. A copy was kept and an older save was used.')
      }
    }
    if (!parsed) {
      const v1 = readStored(SAVE_KEY_V1)
      if (v1.kind === 'text-invalid') quarantine(v1.text)
      else if (v1.kind === 'json') {
        try {
          parsed = parseSave(v1.value)
          notices = notices.concat('Your save was upgraded to the Hero Collection. Your Warrior, gear, items and progress are all kept.')
        } catch {
          quarantine(v1.text)
        }
      }
    }
    if (!parsed) return { profile: defaultProfile(), notice: notices[0] ?? null }

    let profile = parsed.profile
    const active = parsed.activeExpedition
    if (active) {
      const res = settleExpedition(profile, active, 'abandoned', Date.now())
      profile = res.profile
      if (!res.settlement.duplicate) {
        notices.push(
          'Your last expedition ended when the page was refreshed. Its loot was lost, your carried supplies were returned' +
            (active.xp > 0 ? ` and ${active.xp} XP was kept.` : '.'),
        )
      }
    }
    if (parsed.migrated || active) persist(profile, idleRun())
    return { profile, notice: notices.length > 0 ? notices.join(' ') : null }
  } catch {
    return { profile: defaultProfile(), notice: null }
  }
}

const loaded = loadSave()
let state: GameState = {
  profile: loaded.profile,
  run: idleRun(),
  selectedRiftId: DEFAULT_RIFT_ID,
  selectedHeroId: leadHero(loaded.profile).id,
  notice: loaded.notice,
}
const listeners = new Set<() => void>()
let logId = 0

function setState(next: GameState) {
  state = next
  persist(state.profile, state.run)
  listeners.forEach((l) => l())
}

const patchRun = (patch: Partial<RunState>) => setState({ ...state, run: { ...state.run, ...patch } })
const patchProfile = (patch: Partial<Profile>) => setState({ ...state, profile: { ...state.profile, ...patch } })

function pushLog(text: string, tone: LogTone = 'info') {
  const entry: LogEntry = { id: ++logId, text, tone }
  return [...state.run.log, entry].slice(-40)
}

export const getState = () => state
export const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useGameState<T>(selector: (s: GameState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state))
}

export const selectPendingCount = (s: GameState) => pendingTotal(s.profile.pending)
export { stackLabel }

/** The stats the lead fights with in a Rift: its own plus the Support Aura from the squad. */
export const selectStats = (s: GameState): Stats => expeditionStats(s.profile)


/**
 * Uses exactly one consumable that restores `field`. Loot is spent before carried supplies,
 * because loot is what could be lost. Cheapest restorative first.
 */
function consumeRestorative(field: 'heal' | 'restoreStamina', emptyMessage: string, message: (def: ItemDef) => string): number {
  if (state.run.status !== 'active') return 0
  const pick = (items: ItemStack[]) =>
    items
      .map((s) => getItem(s.itemId))
      .filter((d) => d.kind === 'consumable' && d[field])
      .sort((a, b) => (a[field] ?? 0) - (b[field] ?? 0))[0]
  const fromLoot = pick(state.run.backpack)
  const fromCarried = fromLoot ? undefined : pick(state.run.carried)
  const item = fromLoot ?? fromCarried
  const amount = item?.[field]
  if (!item || !amount) {
    patchRun({ log: pushLog(emptyMessage, 'warn') })
    return 0
  }
  patchRun({
    backpack: fromLoot ? removeItem(state.run.backpack, item.id, 1) : state.run.backpack,
    carried: fromCarried ? removeItem(state.run.carried, item.id, 1) : state.run.carried,
    log: pushLog(message(item), 'good'),
  })
  return amount
}

export const gameActions = {
  selectRift(riftId: string) {
    const rift = getRift(riftId)
    if (rift.status !== 'open') return
    if (rift.theme && !evaluateUnlock(rift.id, state.profile).unlocked) return
    setState({ ...state, selectedRiftId: riftId })
  },

  /** Local testing switch: opens every seasonal map for review. Never touches the real unlock checks. */
  setDevUnlockAllMaps(on: boolean) {
    if (state.run.status === 'active') return
    const { devFlags: _old, ...rest } = state.profile
    setState({ ...state, profile: on ? { ...rest, devFlags: { unlockAllMaps: true } } : rest })
  },

  startRun(seed: number = randomSeed()): boolean {
    if (state.run.status === 'active') return false
    const rift = getRift(state.selectedRiftId)
    if (rift.status !== 'open') return false
    if (rift.theme) {
      // The store is the authority: a locked seasonal map cannot be started from any screen.
      const unlock = evaluateUnlock(rift.id, state.profile)
      if (!unlock.unlocked) {
        setState({ ...state, notice: `${rift.name} is locked. Open the Seasonal World page to see what it needs.` })
        return false
      }
    }
    const stats = selectStats(state)

    // Healing draughts are lent from the Secure Inventory. Unused ones always come back.
    const begun = beginExpedition(state.profile, rift.id, seed, Date.now())

    setState({
      ...state,
      profile: begun.profile,
      run: {
        ...idleRun(),
        status: 'active',
        riftId: rift.id,
        seed,
        expeditionId: begun.record.id,
        startedAt: begun.record.startedAt,
        heroIds: begun.record.heroIds ?? [],
        hp: stats.maxHp,
        stamina: stats.maxStamina,
        maxHp: stats.maxHp,
        maxStamina: stats.maxStamina,
        carried: begun.record.carried,
        log: [{ id: ++logId, text: `You step into ${rift.name}. Find the portal to extract.`, tone: 'info' }],
      },
    })
    return true
  },

  /** Called by the game scene at a throttled rate. */
  syncVitals(
    hp: number,
    stamina: number,
    instability: number,
    extraction: ExtractionState,
    playerPos: Vec2,
    boss: BossHud | null = null,
  ) {
    if (state.run.status !== 'active') return
    patchRun({ hp, stamina, instability, extraction, playerPos, boss })
  },

  /** Status effects for the HUD. The scene only calls this when they change. */
  setStatuses(statuses: StatusView[]) {
    if (state.run.status !== 'active') return
    patchRun({ statuses })
  },

  /**
   * Marks the boss as defeated. Returns true only the first time, so the scene can
   * spawn the reward container exactly once per expedition.
   */
  recordBossDefeat(name: string): boolean {
    if (state.run.status !== 'active' || state.run.bossDefeated) return false
    patchRun({ bossDefeated: true, log: pushLog(`${name} defeated! Collect the reward chest.`, 'good') })
    return true
  },

  log(text: string, tone: LogTone = 'info') {
    if (state.run.status !== 'active') return
    patchRun({ log: pushLog(text, tone) })
  },

  /** Returns the quantity that did not fit in the backpack. */
  pickUp(itemId: string, qty: number): number {
    if (state.run.status !== 'active') return qty
    const res = addItem(state.run.backpack, itemId, qty, BACKPACK_SLOTS)
    const taken = qty - res.overflow
    const def = getItem(itemId)
    const text =
      taken > 0
        ? `Picked up ${taken}x ${def.name}.`
        : `Field Inventory full. Left ${def.name} behind.`
    patchRun({ backpack: res.items, log: pushLog(text, taken > 0 ? 'loot' : 'warn') })
    return res.overflow
  },

  recordKill(monsterName: string, xp: number) {
    if (state.run.status !== 'active') return
    patchRun({
      kills: state.run.kills + 1,
      xpEarned: state.run.xpEarned + xp,
      log: pushLog(`Slain: ${monsterName} (+${xp} XP).`, 'combat'),
    })
  },

  /**
   * Uses exactly one healing item and returns its heal value (0 if none). Loot is used
   * first because it is the item that could be lost; carried supplies come second.
   */
  consumeHealing(): number {
    return consumeRestorative('heal', 'No healing draughts left.', (d) => `Drank ${d.name} (+${d.heal} HP).`)
  },

  /** Drinks one stamina draught (loot first, then carried supplies). Returns the stamina restored. */
  consumeStamina(): number {
    return consumeRestorative(
      'restoreStamina',
      'No stamina draughts left.',
      (d) => `Drank ${d.name} (+${d.restoreStamina} stamina).`,
    )
  },

  /** Dev Armory: adds a test item to the Secure Inventory. Never used by the game loop. */
  grantDevItem(itemId: string, qty = 1): boolean {
    if (state.run.status === 'active') return false
    const def = getItem(itemId)
    if (!def.devOnly) return false
    const plan = planTransfer(state.profile.stash, [{ itemId, qty }], STASH_SLOTS)
    if (plan.overflow.length > 0) return false
    setState({ ...state, profile: { ...state.profile, stash: plan.items } })
    return true
  },

  endRun(outcome: RunOutcome) {
    if (state.run.status !== 'active') return
    const settled = settleExpedition(state.profile, recordOf(state.run), outcome, Date.now())
    if (settled.settlement.duplicate) return
    const { settlement } = settled
    const held = settlement.pending.length
    const summary =
      outcome === 'extracted'
        ? held > 0
          ? 'Extraction complete, but the Secure Inventory is full. Some items are held as pending.'
          : 'Extraction complete. Your loot is in the Secure Inventory.'
        : 'You fell in the Rift. Your loot is lost; carried supplies were returned.'

    setState({
      ...state,
      profile: settled.profile,
      run: {
        ...state.run,
        status: 'ended',
        settlement,
        levelsGained: settled.levelsGained,
        log: pushLog(summary, outcome === 'extracted' && held === 0 ? 'good' : 'warn'),
      },
    })
  },

  /** Moves pending items into the Secure Inventory as far as space allows. */
  claimPending(pendingId?: string): ItemStack[] {
    if (state.run.status === 'active') return []
    const res = claimPendingItems(state.profile, pendingId)
    if (res.claimed.length === 0) return []
    patchProfile(res.profile)
    return res.claimed
  },

  /** Permanently removes owned items from the Secure Inventory to make room. */
  discardItem(itemId: string, qty = 1): boolean {
    if (state.run.status === 'active') return false
    const next = discardFromStash(state.profile, itemId, qty)
    if (next === state.profile) return false
    setState({ ...state, profile: next })
    return true
  },

  dismissNotice() {
    if (state.notice) setState({ ...state, notice: null })
  },

  closeRun() {
    setState({ ...state, run: idleRun() })
  },

  /** Equips on the chosen Hero (default: the one selected on the Inventory page). A refusal sets a notice with the reason. */
  equip(itemId: string, heroId: string = state.selectedHeroId): boolean {
    if (state.run.status === 'active') return false
    const res = equipOnHero(state.profile, heroId, itemId)
    if (!res.ok) {
      setState({ ...state, notice: res.reason })
      return false
    }
    patchProfile(res.profile)
    return true
  },

  unequip(slot: ItemSlot, heroId: string = state.selectedHeroId): boolean {
    if (state.run.status === 'active') return false
    const res = unequipFromHero(state.profile, heroId, slot)
    if (!res.ok) {
      setState({ ...state, notice: res.reason })
      return false
    }
    patchProfile(res.profile)
    return true
  },

  /** Chooses whose gear the Inventory page edits. */
  selectHero(heroId: string) {
    if (!findHero(state.profile, heroId) || state.selectedHeroId === heroId) return
    setState({ ...state, selectedHeroId: heroId })
  },

  /** Puts a Hero in a squad slot. Refused during a Rift, and for any rule the squad breaks. */
  setSquadSlot(slot: number, heroId: string): { ok: boolean; reason?: string } {
    if (state.run.status === 'active') return { ok: false, reason: 'The squad is locked while a Rift is active.' }
    const res = assignSquadSlot(state.profile, slot, heroId)
    if (!res.ok) return res
    setState({ ...state, profile: res.profile })
    return { ok: true }
  },

  clearSquadSlot(slot: number): { ok: boolean; reason?: string } {
    if (state.run.status === 'active') return { ok: false, reason: 'The squad is locked while a Rift is active.' }
    const res = clearSquadSlot(state.profile, slot)
    if (!res.ok) return res
    setState({ ...state, profile: res.profile })
    return { ok: true }
  },

  /** Dev panel: adds a free local test Hero to the collection. Returns its id. */
  grantDevHero(classId: HunterClassId, rarity: Rarity): string | null {
    if (state.run.status === 'active') return null
    const res = grantHero(state.profile, classId, rarity, Date.now())
    setState({ ...state, profile: res.profile })
    return res.hero.id
  },

  /** Dev helper: wipes local progress and restores the starter kit. */
  resetProfile() {
    if (state.run.status === 'active') return
    const profile = defaultProfile()
    setState({ ...state, profile, run: idleRun(), selectedHeroId: leadHero(profile).id, notice: null })
  },
}
