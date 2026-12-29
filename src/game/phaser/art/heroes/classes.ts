import type { HunterClassId } from '../../../types'
import type { Look } from './types'

const warrior: Look = {
  id: 'warrior',
  head: 'helm',
  torso: 'plate',
  back: 'cape',
  weapon: 'sword',
  shoulders: 1,
  pal: {
    armor: '#34466b', armorHi: '#566b97', armorLo: '#243350',
    metal: '#8c97b0', metalHi: '#c4cbdb', metalLo: '#5d6780',
    trim: '#c9a45c', trimLo: '#8f6f33',
    cloth: '#8a2f2f', clothLo: '#5e1f22', clothHi: '#b4483f',
    boot: '#4a3326', bootHi: '#6b4a36', leather: '#6b4a2c',
    skin: '#d9b38c', skinLo: '#b08662',
    visor: '#0b0f1a', glint: '#e0c488', accent: '#c9a45c', accentHi: '#f2dc9b',
    plume: '#b4483f', plumeLo: '#7e2d2b', blade: '#eef2fb', bladeLo: '#9aa6bf',
  },
}

const assassin: Look = {
  id: 'assassin',
  head: 'hood',
  torso: 'leather',
  back: 'cloak',
  weapon: 'daggers',
  shoulders: 1,
  pal: {
    armor: '#3f3763', armorHi: '#6b5ea0', armorLo: '#262040',
    metal: '#6b6f86', metalHi: '#a8adc4', metalLo: '#3f4358',
    trim: '#9477c4', trimLo: '#5e4a8a',
    cloth: '#352c58', clothLo: '#1f1a36', clothHi: '#5d4f8f',
    boot: '#2a2440', bootHi: '#443d66', leather: '#6a5a8a',
    skin: '#c9a283', skinLo: '#9d7a5c',
    visor: '#0a0710', glint: '#d68ae0', accent: '#b89af0', accentHi: '#e2d4ff',
    plume: '#7a2a3a', plumeLo: '#4d1a26', blade: '#e8eef8', bladeLo: '#8d92b0',
  },
}

const mage: Look = {
  id: 'mage',
  head: 'hat',
  torso: 'robe',
  back: 'robe',
  weapon: 'staff',
  shoulders: 0,
  pal: {
    armor: '#2f4a7a', armorHi: '#4f7cac', armorLo: '#1c2b4a',
    metal: '#8c97b0', metalHi: '#c4cbdb', metalLo: '#5d6780',
    trim: '#c9a45c', trimLo: '#8f6f33',
    cloth: '#243a63', clothLo: '#15233f', clothHi: '#3f65a0',
    boot: '#3a2a22', bootHi: '#5a4234', leather: '#6b4a2c',
    skin: '#d9b38c', skinLo: '#b08662',
    visor: '#0b0f1a', glint: '#8fe8ff', accent: '#6fd7e0', accentHi: '#d8fbff',
    plume: '#c9a45c', plumeLo: '#8f6f33', blade: '#6b4a36', bladeLo: '#3d2a1f',
  },
}

const ranger: Look = {
  id: 'ranger',
  head: 'cowl',
  torso: 'tunic',
  back: 'quiver',
  weapon: 'bow',
  shoulders: 1,
  pal: {
    armor: '#3f6340', armorHi: '#5f8f52', armorLo: '#274028',
    metal: '#9a8f78', metalHi: '#cfc9b8', metalLo: '#6b6552',
    trim: '#b58257', trimLo: '#7a5232',
    cloth: '#2d4a2f', clothLo: '#1b2e1d', clothHi: '#4a7a46',
    boot: '#4a3326', bootHi: '#6b4a36', leather: '#7a5232',
    skin: '#d9b38c', skinLo: '#b08662',
    visor: '#0b0f1a', glint: '#b8e08a', accent: '#8fc47f', accentHi: '#d8f2c4',
    plume: '#b4483f', plumeLo: '#7e2d2b', blade: '#9a6a40', bladeLo: '#5e3b24',
  },
}

const guardian: Look = {
  id: 'guardian',
  head: 'greathelm',
  torso: 'heavy',
  back: 'tabard',
  weapon: 'mace',
  shield: true,
  shoulders: 2,
  pal: {
    armor: '#5d6a8a', armorHi: '#8a97b6', armorLo: '#3f4a66',
    metal: '#8c97b0', metalHi: '#c4cbdb', metalLo: '#5d6780',
    trim: '#d9b45a', trimLo: '#a8802f',
    cloth: '#2f6a8a', clothLo: '#1c4258', clothHi: '#4f9ab8',
    boot: '#3a3f55', bootHi: '#565c78', leather: '#5e3b24',
    skin: '#d9b38c', skinLo: '#b08662',
    visor: '#0b0f1a', glint: '#ffe0a0', accent: '#f2c45a', accentHi: '#fff0b8',
    plume: '#2f6a8a', plumeLo: '#1c4258', blade: '#c4cbdb', bladeLo: '#8c97b0',
  },
}

export const HERO_LOOKS: Record<HunterClassId, Look> = { warrior, assassin, mage, ranger, guardian }
