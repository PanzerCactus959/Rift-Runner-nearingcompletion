import { Panel } from '@/components/ui/Primitives'

const CONTROLS: { keys: string[]; action: string; note?: string }[] = [
  { keys: ['W', 'A', 'S', 'D'], action: 'Move', note: 'Arrow keys also work' },
  { keys: ['Click'], action: 'Attack toward the mouse', note: 'Costs stamina' },
  { keys: ['Space'], action: 'Attack where you face' },
  { keys: ['Shift'], action: 'Dash', note: 'You cannot be hit while dashing' },
  { keys: ['Q'], action: 'Drink a healing draught', note: 'H also works' },
  { keys: ['Hold E'], action: 'Extract at the portal', note: '3 seconds, stay inside the ring' },
]

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex min-w-[26px] justify-center rounded border border-steel bg-night px-1.5 py-0.5 font-pixel text-[11px] text-bone shadow-[0_2px_0_#0b0f19]">
      {children}
    </kbd>
  )
}

/** One-line version for the bar under the game. */
export function ControlsStrip() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Keyboard controls">
      {CONTROLS.map((c) => (
        <li key={c.action} className="flex items-center gap-2 text-xs text-mist">
          <span className="flex gap-1">
            {(c.keys.length > 1 && c.keys[0] === 'W' ? ['WASD'] : c.keys).map((k) => (
              <Kbd key={k}>{k}</Kbd>
            ))}
          </span>
          {c.action}
        </li>
      ))}
    </ul>
  )
}

/** Full guide with notes. */
export function ControlsGuide() {
  return (
    <Panel title="Controls">
      <ul className="space-y-2">
        {CONTROLS.map((c) => (
          <li key={c.action} className="grid grid-cols-[92px_1fr] items-center gap-2">
            <span className="flex flex-wrap gap-1">
              {c.keys.map((k) => (
                <Kbd key={k}>{k}</Kbd>
              ))}
            </span>
            <span className="text-xs leading-snug text-bone">
              {c.action}
              {c.note && <span className="block text-[11px] text-mist">{c.note}</span>}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] leading-relaxed text-mist">
        Red zones on the ground are boss attack warnings. Step out or dash before they fill.
      </p>
    </Panel>
  )
}
