import { DEV_ITEMS } from '@/game/data/devItems'
import { Badge, Panel } from '@/components/ui/Primitives'
import { ItemSlot } from '@/components/ui/ItemSlot'

/** Local-testing shelf: items that are not in any loot table yet. Granting is free and never saved as a reward. */
export function DevArmory() {
  return (
    <Panel
      title="Dev Armory"
      action={<Badge tone="muted">Local testing only</Badge>}
    >
      <p className="mb-3 text-xs leading-relaxed text-mist">
        New items from the pixel-art pass. They are not dropped anywhere in Forgotten Forest. Select one to preview it and
        grant it to your Secure Inventory so you can test equipping and loot art.
      </p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(68px,1fr))] justify-items-center gap-2.5">
        {DEV_ITEMS.map((item) => (
          <li key={item.id}>
            <ItemSlot itemId={item.id} context="armory" />
          </li>
        ))}
      </ul>
    </Panel>
  )
}
