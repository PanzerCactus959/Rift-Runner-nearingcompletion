import { FlaskConical, Zap } from 'lucide-react'
import { gameBridge } from '@/game/bridge'
import { BACKPACK_SLOTS, countItem, totalValue } from '@/game/systems/inventory'
import { useGameState } from '@/game/state/store'
import { Panel } from '@/components/ui/Primitives'
import { ItemSlot } from '@/components/ui/ItemSlot'

/** The Field Inventory: loot at risk, plus supplies lent from the Secure Inventory. */
export function BackpackPanel() {
  const run = useGameState((s) => s.run)
  const active = run.status === 'active'
  const heal = (id: string) => countItem(run.backpack, id) + countItem(run.carried, id)
  const potions = heal('healing-draught') + heal('greater-draught')
  const stamina = heal('stamina-draught') + heal('greater-stamina-draught')
  const cells = Array.from({ length: BACKPACK_SLOTS }, (_, i) => run.backpack[i])

  return (
    <Panel
      title="Field Inventory"
      action={
        <span className="font-pixel text-xs tabular-nums text-mist">
          {run.backpack.length}/{BACKPACK_SLOTS}
        </span>
      }
    >
      <div className="mb-3 rounded-md bg-night/70 p-2.5">
        <p className="label text-arcane">Carried supplies · returned if unused</p>
        <div className="mt-2 flex min-h-[56px] items-center gap-2">
          {run.carried.length === 0 ? (
            <p className="text-xs text-mist">{active ? 'None carried.' : 'Up to 3 healing draughts are lent at the start.'}</p>
          ) : (
            run.carried.map((s) => <ItemSlot key={s.itemId} itemId={s.itemId} qty={s.qty} />)
          )}
        </div>
      </div>

      <p className="label mb-2 text-blood">Loot · lost if you die</p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] justify-items-center gap-2.5">
        {cells.map((stack, i) => (
          <li key={i} className="flex justify-center">
            <ItemSlot itemId={stack?.itemId} qty={stack?.qty} />
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-xs text-mist">
          At risk: <span className="font-pixel tabular-nums text-bone">{totalValue(run.backpack)}</span> loot value
        </p>
        <div className="flex gap-2">
          {stamina > 0 && (
            <button
              type="button"
              className="btn-ghost !min-h-[40px] !px-3 !text-xs"
              disabled={!active}
              onClick={() => gameBridge.emit('use-stamina', undefined)}
            >
              <Zap size={14} aria-hidden />
              Stamina (R) <span className="tabular-nums">x{stamina}</span>
            </button>
          )}
          <button
            type="button"
            className="btn-ghost !min-h-[40px] !px-3 !text-xs"
            disabled={!active || potions === 0}
            onClick={() => gameBridge.emit('use-healing', undefined)}
          >
            <FlaskConical size={14} aria-hidden />
            Heal (Q) {potions > 0 && <span className="tabular-nums">x{potions}</span>}
          </button>
        </div>
      </div>
    </Panel>
  )
}
