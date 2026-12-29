import type { SeasonTheme } from '../types'

/** Lighting and mood per map. Forgotten Forest keeps the original values. */
export interface Atmosphere {
  background: string
  nightColor: number
  nightAlpha: number
  lanternTint: number
  lanternAlpha: number
  ambient?: {
    kind: 'pollen' | 'embers' | 'leaves' | 'snow'
    tints: number[]
    /** Particles per second across the screen. */
    rate: number
  }
}

const FOREST: Atmosphere = { background: '#04060b', nightColor: 0x0a1030, nightAlpha: 0.32, lanternTint: 0xffc27a, lanternAlpha: 0.22 }

const SEASONS: Record<SeasonTheme, Atmosphere> = {
  spring: { background: '#08140e', nightColor: 0x10223a, nightAlpha: 0.2, lanternTint: 0xfff0c0, lanternAlpha: 0.16, ambient: { kind: 'pollen', tints: [0xffb8d8, 0xfff0a0, 0xffffff], rate: 14 } },
  summer: { background: '#120a05', nightColor: 0x2a1408, nightAlpha: 0.14, lanternTint: 0xffb060, lanternAlpha: 0.18, ambient: { kind: 'embers', tints: [0xffa040, 0xffd98a, 0xff7a2a], rate: 12 } },
  autumn: { background: '#0c0710', nightColor: 0x1a0e2a, nightAlpha: 0.3, lanternTint: 0xff9a4a, lanternAlpha: 0.24, ambient: { kind: 'leaves', tints: [0xd8701e, 0xa02a22, 0xf2b052], rate: 16 } },
  winter: { background: '#0a1220', nightColor: 0x0a1838, nightAlpha: 0.3, lanternTint: 0xbfe8ff, lanternAlpha: 0.22, ambient: { kind: 'snow', tints: [0xffffff, 0xdcefff, 0xc8e0f8], rate: 30 } },
}

export function atmosphereFor(theme?: SeasonTheme): Atmosphere {
  return theme ? SEASONS[theme] : FOREST
}
