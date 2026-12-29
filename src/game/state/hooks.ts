import { useMemo } from 'react'
import { getHunterClass } from '../data/hunters'
import { computeHeroStats, findHero, leadHero, squadHeroes } from '../systems/heroes'
import { expeditionStats, heroPowerBreakdown, squadPowerBreakdown } from '../systems/power'
import { evaluateUnlock } from '../systems/mapProgress'
import { useGameState } from './store'

/** The Hero played in a Rift (squad slot 0). */
export function useLeadHero() {
  const profile = useGameState((s) => s.profile)
  return useMemo(() => leadHero(profile), [profile])
}

/** The Hero whose gear the Inventory page edits. */
export function useSelectedHero() {
  const profile = useGameState((s) => s.profile)
  const id = useGameState((s) => s.selectedHeroId)
  return useMemo(() => findHero(profile, id) ?? leadHero(profile), [profile, id])
}

/** Stats the lead fights with in a Rift: its own plus the Support Aura. Memoised so it is safe in render. */
export function useStats() {
  const profile = useGameState((s) => s.profile)
  return useMemo(() => expeditionStats(profile), [profile])
}

export function useHeroStats(heroId: string) {
  const profile = useGameState((s) => s.profile)
  return useMemo(() => {
    const hero = findHero(profile, heroId)
    return hero ? computeHeroStats(hero) : undefined
  }, [profile, heroId])
}

export function useHunterClass() {
  const lead = useLeadHero()
  return getHunterClass(lead.classId)
}

/** Squad Power with its full breakdown. Derived on every change, never stored. */
export function useSquadPower() {
  const profile = useGameState((s) => s.profile)
  return useMemo(() => squadPowerBreakdown(profile), [profile])
}

export function useHeroPower(heroId: string) {
  const profile = useGameState((s) => s.profile)
  return useMemo(() => {
    const hero = findHero(profile, heroId)
    return hero ? heroPowerBreakdown(hero) : undefined
  }, [profile, heroId])
}

export function useSquadHeroes() {
  const profile = useGameState((s) => s.profile)
  return useMemo(() => squadHeroes(profile), [profile])
}

/** Unlock state of a seasonal map for the current profile. Same function the store uses to allow a start. */
export function useUnlock(mapId: string) {
  const profile = useGameState((s) => s.profile)
  return useMemo(() => evaluateUnlock(mapId, profile), [mapId, profile])
}
