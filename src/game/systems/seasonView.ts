import type { MonsterDef } from '../types'
import type { UnlockStatus } from './mapProgress'
import { STATUS_DEFS } from './status'

/** One short line about what a monster does, from its real data. */
export function monsterNotes(def: MonsterDef): string[] {
  const notes: string[] = []
  const b = def.behavior
  if (b?.ranged) notes.push('Ranged shots')
  if (b?.healAura) notes.push('Heals nearby monsters')
  if (b?.doubleStrike) notes.push('Strikes twice')
  for (const h of def.onHit ?? []) notes.push(`${STATUS_DEFS[h.effect].label} ${Math.round(h.chance * 100)}%`)
  if (def.defense >= 10) notes.push('Heavy armor')
  return notes
}

/** What to do about a locked map, from the exact numbers. */
export function recommendation(u: UnlockStatus): string[] {
  const out: string[] = []
  for (const c of u.checks) {
    if (c.met) continue
    if (c.kind === 'level') out.push(`Raise your lead Hero to level ${c.required} (${c.deficit} more level${c.deficit === 1 ? '' : 's'}). Expeditions earn XP.`)
    else if (c.kind === 'power') out.push(`You need ${c.deficit} more Squad Power. Level your Heroes, equip stronger gear or add support Heroes.`)
    else if (c.kind === 'completed') out.push(`${c.label}: extract from it at least once.`)
    else out.push(`${c.label}.`)
  }
  return out
}

