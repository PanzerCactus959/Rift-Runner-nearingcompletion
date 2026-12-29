import type { SeasonTheme } from '../../../types'

/** Colours for one season's world art. Ground, props and atmosphere all read from here. */
export interface SeasonPal {
  base: readonly string[]
  speck: readonly string[]
  path: readonly string[]
  pathSpeck: readonly string[]
  plaza: { base: string; line: string; hi: string; crack: string }
  patch: readonly string[]
  patchHi: string
  patchDetail: string
  /** Colours used where a path or patch blends into the ground. */
  fringe: readonly string[]
  /** Foliage ramps (dark to light) used by trees and bushes. */
  leaf: readonly [string, string, string, string]
  leafAlt: readonly [string, string, string, string]
  trunk: readonly [string, string, string]
  rock: readonly [string, string, string, string]
  accent: string
  glow: number
}

export const SEASON_PALETTES: Record<SeasonTheme, SeasonPal> = {
  spring: {
    base: ['#1c3a27', '#1e3f2a', '#193522', '#1f402b', '#1b3825', '#21432d'],
    speck: ['#24502f', '#143020', '#2f6a3c', '#1a4028'],
    path: ['#4a3b2c', '#4e3f2f', '#46382a'],
    pathSpeck: ['#6a5640', '#33281d', '#7a6a50'],
    plaza: { base: '#3a4560', line: '#222a3e', hi: '#56648a', crack: '#161c2c' },
    patch: ['#1d4a66', '#205270', '#1a4260'],
    patchHi: '#5aa6c8',
    patchDetail: '#3a7a52',
    fringe: ['#1c3a27', '#24502f', '#2f6a3c'],
    leaf: ['#17402a', '#25683a', '#3a9a52', '#7ed28a'],
    leafAlt: ['#7a2a4e', '#c4507c', '#f088b0', '#ffd0e0'],
    trunk: ['#2e2018', '#5a4030', '#86644a'],
    rock: ['#2e3a3a', '#4c5e5a', '#6e8680', '#9fb8ac'],
    accent: '#f088b0',
    glow: 0xff9ad0,
  },
  summer: {
    base: ['#7a5c34', '#836438', '#70552f', '#86693c', '#76592f', '#8a6c40'],
    speck: ['#a08050', '#5a4222', '#b89460', '#6a4e2a'],
    path: ['#a88458', '#b08c5e', '#9e7c50'],
    pathSpeck: ['#c8a272', '#6a4e2c', '#d8b88a'],
    plaza: { base: '#a08a66', line: '#6e5c40', hi: '#c8b088', crack: '#4a3c28' },
    patch: ['#3a2418', '#432a1c', '#34200f'],
    patchHi: '#ff7a2a',
    patchDetail: '#ffd27a',
    fringe: ['#7a5c34', '#a08050', '#b89460'],
    leaf: ['#3a4a1c', '#5a7a2c', '#86a03c', '#c2d870'],
    leafAlt: ['#6a4a1c', '#8a6a2c', '#b89440', '#e8c870'],
    trunk: ['#3a2a18', '#6a4c2e', '#946c44'],
    rock: ['#5a4a38', '#8a7458', '#b89c78', '#e0c8a0'],
    accent: '#ffb347',
    glow: 0xffa040,
  },
  autumn: {
    base: ['#4a3420', '#503820', '#442f1c', '#543c24', '#48321e', '#583e26'],
    speck: ['#7a4a22', '#2e1e12', '#9a5a26', '#6a3a1e'],
    path: ['#6a5440', '#6e5844', '#665038'],
    pathSpeck: ['#8a7058', '#3a2a1e', '#9a8268'],
    plaza: { base: '#3a3446', line: '#201c2a', hi: '#5a5070', crack: '#14101c' },
    patch: ['#2a2016', '#2e2418', '#261c12'],
    patchHi: '#6a5a46',
    patchDetail: '#8a3a1e',
    fringe: ['#4a3420', '#7a4a22', '#9a5a26'],
    leaf: ['#4a1c10', '#9a3a16', '#d8701e', '#f2b052'],
    leafAlt: ['#5a1a1a', '#a02a22', '#d84a30', '#f08a64'],
    trunk: ['#241810', '#4a3424', '#6e5038'],
    rock: ['#34303a', '#524c5c', '#767088', '#a29cb4'],
    accent: '#ff8a2a',
    glow: 0xff8a2a,
  },
  winter: {
    base: ['#6a82a2', '#6e86a6', '#657d9c', '#728aaa', '#687fa0', '#7690b0'],
    speck: ['#9ab4d0', '#4a5f80', '#b6cce4', '#586f90'],
    path: ['#8aa4c0', '#90aac6', '#849eba'],
    pathSpeck: ['#b0c8e0', '#5a7090', '#c8dcf0'],
    plaza: { base: '#4a5876', line: '#2c364e', hi: '#7c90b4', crack: '#1c2438' },
    patch: ['#3a7a96', '#3e82a0', '#34728c'],
    patchHi: '#c8f0ff',
    patchDetail: '#e8fbff',
    fringe: ['#6a82a2', '#9ab4d0', '#b6cce4'],
    leaf: ['#16382e', '#2a5a48', '#4a8a6e', '#bcd8d0'],
    leafAlt: ['#3a4a66', '#5a7090', '#9ab4d0', '#e8f4ff'],
    trunk: ['#2a2420', '#4a4038', '#6e6258'],
    rock: ['#3a4660', '#5a6c8c', '#8aa0c4', '#dce8fa'],
    accent: '#8fe8ff',
    glow: 0x8fe8ff,
  },
}
