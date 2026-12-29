import { useState } from 'react'
import { HUNTER_CLASSES } from '@/game/data/hunters'
import { RARITIES } from '@/game/systems/heroes'
import type { HunterClassId, Rarity } from '@/game/types'
import { gameActions, useGameState } from '@/game/state/store'
import { Badge, Panel } from '@/components/ui/Primitives'
import { RARITY_LABEL } from '@/components/ui/rarity'

/** Local testing only: adds a free Hero to the collection. No recruitment, no cost, no network. */
export function DevHeroPanel() {
  const locked = useGameState((s) => s.run.status === 'active')
  const [classId, setClassId] = useState<HunterClassId>('mage')
  const [rarity, setRarity] = useState<Rarity>('common')
  const [done, setDone] = useState<string | null>(null)
  const field =
    'min-h-[44px] w-full rounded-md border border-steel bg-night px-3 text-sm text-bone focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold'
  return (
    <Panel title="Dev: add a test Hero" action={<Badge tone="muted">Local testing only</Badge>}>
      <p className="mb-3 text-xs leading-relaxed text-mist">
        Only the Warrior is owned at the start. This adds a free test Hero to this browser's save so you can try squads. It is not a
        recruitment system: nothing is bought, rolled or sent anywhere.
      </p>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="block">
          <span className="label mb-1 block">Class</span>
          <select className={field} value={classId} onChange={(e) => setClassId(e.target.value as HunterClassId)}>
            {HUNTER_CLASSES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label mb-1 block">Rarity</span>
          <select className={field} value={rarity} onChange={(e) => setRarity(e.target.value as Rarity)}>
            {RARITIES.map((r) => (
              <option key={r} value={r}>
                {RARITY_LABEL[r]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="btn-primary self-end"
          disabled={locked}
          onClick={() => {
            const id = gameActions.grantDevHero(classId, rarity)
            setDone(id ? `Added ${id}.` : null)
          }}
        >
          Add Hero
        </button>
      </div>
      <p className="mt-3 min-h-[18px] text-xs text-moss" role="status" aria-live="polite">
        {locked ? 'Locked while a Rift is active.' : done}
      </p>
    </Panel>
  )
}
