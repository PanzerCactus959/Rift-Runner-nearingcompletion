import type { ItemSlot } from '@/game/types'
import { useGameState } from '@/game/state/store'
import { findHero, leadHero } from '@/game/systems/heroes'
import { Panel } from '@/components/ui/Primitives'
import { ItemSlot as Slot } from '@/components/ui/ItemSlot'
import { SLOT_LABEL } from '@/game/systems/itemView'

export const SLOT_ORDER: { slot: ItemSlot; label: string }[] = (
  ['helm', 'weapon', 'offhand', 'armor', 'boots', 'trinket'] as ItemSlot[]
).map((slot) => ({ slot, label: SLOT_LABEL[slot] }))

export function EquipmentPanel({ interactive = false, heroId }: { interactive?: boolean; heroId?: string }) {
  const equipment = useGameState((s) => (findHero(s.profile, heroId) ?? leadHero(s.profile)).equipment)
  const locked = useGameState((s) => s.run.status === 'active')

  return (
    <Panel title="Equipment">
      <ul className="grid grid-cols-3 justify-items-center gap-x-2 gap-y-4">
        {SLOT_ORDER.map(({ slot, label }) => (
          <li key={slot} className="flex flex-col items-center gap-1.5">
            <Slot itemId={equipment[slot]} ghost={slot} label={label} context={interactive ? 'equipped' : 'info'} />
            <span className="label text-[10px]">{label}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-mist">
        {interactive
          ? locked
            ? 'Gear is locked while a Rift is active.'
            : 'Select a piece of gear to see its stats and unequip it.'
          : 'Select a piece of gear to inspect it. Change gear on the Inventory page.'}
      </p>
    </Panel>
  )
}
