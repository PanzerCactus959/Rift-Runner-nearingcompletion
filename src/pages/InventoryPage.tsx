import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { STASH_SLOTS, totalValue } from '@/game/systems/inventory'
import { gameActions, useGameState } from '@/game/state/store'
import { useHeroStats, useSelectedHero } from '@/game/state/hooks'
import { HeroPicker } from '@/components/game/HeroPicker'
import { heroName, leadHero } from '@/game/systems/heroes'
import { EquipmentPanel } from '@/components/game/EquipmentPanel'
import { HunterPanel } from '@/components/game/HunterPanel'
import { InventoryRules } from '@/components/game/InventoryRules'
import { NoticeBanner } from '@/components/game/NoticeBanner'
import { PendingRewards } from '@/components/game/PendingRewards'
import { DevArmory } from '@/components/game/DevArmory'
import { ItemSlot } from '@/components/ui/ItemSlot'
import { Badge, Page, PageHeader, Panel } from '@/components/ui/Primitives'

export default function InventoryPage() {
  const stash = useGameState((s) => s.profile.stash)
  const stats = useGameState((s) => s.profile.stats)
  const active = useGameState((s) => s.run.status === 'active')
  const selectedHero = useSelectedHero()
  const computed = useHeroStats(selectedHero.id)
  const last = useGameState((s) => s.profile.lastExpedition)
  const level = useGameState((s) => leadHero(s.profile).level)
  const [confirmReset, setConfirmReset] = useState(false)
  const cells = Array.from({ length: STASH_SLOTS }, (_, i) => stash[i])

  return (
    <Page wide>
      <PageHeader eyebrow="Inventory" title="Secure Inventory and gear">
        Loot you extract lands here and is safe from death. Equip gear between runs. Progress is saved in this browser only.
      </PageHeader>

      <NoticeBanner />
      <div className="mb-4 space-y-4 empty:hidden">
        <PendingRewards />
      </div>

      <section className="mb-4" aria-label="Whose gear">
        <p className="label mb-2">Equipping gear for</p>
        <HeroPicker value={selectedHero.id} onChange={(id) => gameActions.selectHero(id)} />
      </section>

      <div className="grid gap-4 lg:grid-cols-[300px_minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <HunterPanel heroId={selectedHero.id} />
          <EquipmentPanel interactive heroId={selectedHero.id} />
        </div>

        <Panel
          title="Secure Inventory"
          action={
            <span className="font-pixel text-xs tabular-nums text-mist">
              {stash.length}/{STASH_SLOTS} · value {totalValue(stash)}
            </span>
          }
        >
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] justify-items-center gap-3">
            {cells.map((s, i) => (
              <li key={i}>
                <ItemSlot itemId={s?.itemId} qty={s?.qty} context="stash" />
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-mist">Select an item to see its art, stats, source and actions.</p>
          {stash.length === 0 && <p className="mt-4 text-sm text-mist">The Secure Inventory is empty. Extract from a Rift to fill it.</p>}
        </Panel>

        <div className="space-y-4">
          <Panel title="Career">
            <dl className="grid grid-cols-2 gap-2 text-center">
              {[
                ['Expeditions', stats.runs],
                ['Extractions', stats.extractions],
                ['Deaths', stats.deaths],
                ['Kills', stats.kills],
                ['Boss kills', stats.bossKills],
                ['Level', level],
              ].map(([label, value]) => (
                <div key={label} className="rounded-md bg-night/70 py-2">
                  <dd className="font-pixel text-lg tabular-nums">{value}</dd>
                  <dt className="label text-[10px]">{label}</dt>
                </div>
              ))}
            </dl>
            {last && (
              <p className="mt-3 text-xs leading-relaxed text-mist">
                Last expedition: {last.outcome === 'extracted' ? 'extracted' : last.outcome === 'abandoned' ? 'was abandoned (page refreshed)' : 'fell'} in Forgotten Forest, {last.kills} kills,{' '}
                {last.xp} XP{last.bossDefeated ? ', Ancient Treant slain' : ''}.
              </p>
            )}
            <p className="mt-3 text-xs text-mist">
              {heroName(selectedHero)}: {computed?.maxHp} HP · {computed?.attack} ATK · {computed?.defense} DEF
            </p>
          </Panel>
          <Panel title="Dev tools">
            <Badge tone="muted">Local only</Badge>
            <button
              type="button"
              className="btn-ghost mt-3 w-full"
              disabled={active}
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true)
                  window.setTimeout(() => setConfirmReset(false), 3000)
                  return
                }
                setConfirmReset(false)
                gameActions.resetProfile()
              }}
            >
              <RotateCcw size={14} aria-hidden />
              {confirmReset ? 'Click again to confirm' : 'Reset dev profile'}
            </button>
          </Panel>
        </div>
      </div>
      <div className="mt-4">
        <DevArmory />
      </div>
      <div className="mt-4">
        <InventoryRules />
      </div>
    </Page>
  )
}
