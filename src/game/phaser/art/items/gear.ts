import { RAMPS as R, ball, blob, box, dot, gem, inset, shape, stroke, type ItemPainter, type Pen, type Ramp } from './kit'

const KITE = [[1, 3, 12], [2, 2, 13], [3, 2, 13], [4, 2, 13], [5, 2, 13], [6, 3, 12], [7, 3, 12], [8, 4, 11], [9, 4, 11], [10, 5, 10], [11, 6, 9], [12, 7, 8]] as const
const TOWER = [[0, 4, 11], [1, 3, 12], [2, 3, 12], [3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 4, 11], [11, 4, 11], [12, 5, 10], [13, 6, 9], [14, 7, 8]] as const
const DOME = [[3, 5, 10], [4, 4, 11], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12]] as const
const BODY = [[3, 4, 11], [4, 4, 11], [5, 4, 11], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 4, 11], [10, 4, 11], [11, 4, 11], [12, 4, 11]] as const
const SLEEVES_L = [[3, 1, 4], [4, 1, 4], [5, 1, 3], [6, 1, 3], [7, 1, 3]] as const
const HEM: [number, number, number][] = [[13, 4, 11], [14, 5, 10]]
const SLEEVES_R = [[3, 11, 14], [4, 11, 14], [5, 12, 14], [6, 12, 14], [7, 12, 14]] as const

function chest(p: Pen, ramp: Ramp, o: { sleeves?: boolean; hem?: number } = {}) {
  if (o.sleeves !== false) {
    shape(p, SLEEVES_L, ramp)
    shape(p, SLEEVES_R, ramp)
  }
  shape(p, BODY, ramp)
  box(p, 6, 3, 4, 2, R.iron[0])
  dot(p, 6, 3, R.iron[1])
  if (o.hem) shape(p, HEM.slice(0, o.hem), ramp)
}

/** Boot in profile, toe to the right. */
function boot(p: Pen, ramp: Ramp, sole: Ramp, cuff: Ramp) {
  shape(p, [[2, 4, 9], [3, 4, 9], [4, 4, 9], [5, 4, 9], [6, 4, 9], [7, 4, 9], [8, 4, 9]], ramp)
  shape(p, [[9, 4, 12], [10, 4, 13], [11, 4, 13], [12, 3, 13]], ramp)
  box(p, 3, 13, 11, 2, sole[1])
  box(p, 3, 13, 11, 1, sole[2])
  box(p, 3, 14, 11, 1, sole[0])
  box(p, 3, 1, 8, 2, cuff[1])
  box(p, 3, 1, 8, 1, cuff[3])
}

export const GEAR_PAINTERS: Record<string, ItemPainter> = {
  // Shields
  'oak-buckler': (p) => {
    ball(p, 8, 8, 6, R.iron[0])
    ball(p, 8, 8, 5, R.wood[1])
    for (const x of [5, 7, 9, 11]) box(p, x, 4, 1, 9, R.wood[0])
    box(p, 4, 5, 3, 3, R.wood[2])
    dot(p, 4, 5, R.wood[3])
    ball(p, 8, 8, 2, R.iron[2])
    dot(p, 7, 7, R.iron[3])
    dot(p, 9, 9, R.iron[0])
    for (const [x, y] of [[8, 2], [8, 14], [2, 8], [14, 8]] as const) dot(p, x, y, R.iron[3])
  },
  'iron-kite-shield': (p) => {
    shape(p, KITE, R.iron)
    shape(p, inset(KITE, 1), R.steel)
    box(p, 7, 3, 2, 8, R.red[1])
    box(p, 4, 5, 8, 2, R.red[1])
    dot(p, 7, 3, R.red[3])
    dot(p, 4, 5, R.red[3])
    dot(p, 7, 8, R.gold[2])
  },
  'wardens-bulwark': (p) => {
    shape(p, TOWER, R.gold)
    shape(p, inset(TOWER, 1), R.blue)
    box(p, 6, 3, 4, 8, R.blue[0])
    box(p, 7, 4, 2, 6, R.green[2])
    dot(p, 7, 4, R.green[3])
    box(p, 5, 7, 6, 1, R.gold[2])
    for (const [x, y] of [[4, 2], [11, 2], [4, 9], [11, 9]] as const) dot(p, x, y, R.gold[3])
  },
  // Helms
  'iron-cap': (p) => {
    shape(p, DOME, R.iron)
    box(p, 3, 9, 10, 1, R.iron[0])
    box(p, 7, 5, 2, 5, R.iron[2])
    dot(p, 7, 5, R.iron[3])
    dot(p, 5, 6, R.steel[3])
    dot(p, 10, 6, R.steel[3])
    box(p, 3, 9, 2, 3, R.iron[1])
    box(p, 11, 9, 2, 3, R.iron[0])
  },
  'wardens-helm': (p) => {
    shape(p, [[2, 5, 10], [3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 4, 11], [11, 4, 11]], R.steel)
    box(p, 5, 7, 6, 2, R.iron[0])
    dot(p, 6, 7, R.cyan[2])
    dot(p, 9, 7, R.cyan[2])
    box(p, 7, 2, 2, 5, R.moss[1])
    dot(p, 7, 2, R.moss[3])
    box(p, 3, 5, 10, 1, R.gold[1])
    dot(p, 3, 5, R.gold[3])
    box(p, 7, 9, 2, 3, R.steel[2])
    box(p, 4, 10, 1, 2, R.steel[0])
    box(p, 11, 10, 1, 2, R.steel[0])
  },
  'leather-hood': (p) => {
    shape(p, [[1, 7, 8], [2, 6, 9], [3, 5, 10], [4, 4, 11], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 4, 11], [12, 5, 10]], R.leather)
    blob(p, 8, 8, 3, 3, R.iron[0])
    box(p, 6, 7, 1, 1, R.gold[2])
    box(p, 9, 7, 1, 1, R.gold[2])
    box(p, 4, 11, 8, 1, R.leather[0])
    stroke(p, 8, 2, 8, 4, R.leather[3], 1)
  },
  'sage-hat': (p) => {
    shape(p, [[1, 9, 10], [2, 8, 10], [3, 7, 10], [4, 6, 10], [5, 5, 11], [6, 5, 11], [7, 4, 11], [8, 4, 12]], R.blue)
    dot(p, 11, 0, R.blue[2])
    shape(p, [[9, 1, 14], [10, 1, 14], [11, 3, 12]], R.blue)
    box(p, 4, 8, 8, 1, R.gold[2])
    box(p, 4, 8, 1, 1, R.gold[3])
    dot(p, 7, 5, R.gold[3])
    dot(p, 9, 3, R.gold[3])
  },
  'crown-of-the-hollow': (p) => {
    shape(p, [[7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12]], R.wood)
    for (const x of [3, 6, 9, 12]) {
      box(p, x, 3, 1, 4, R.wood[2])
      dot(p, x, 3, R.wood[3])
    }
    for (const [x, y] of [[2, 2], [5, 1], [8, 2], [11, 1], [13, 2]] as const) dot(p, x, y, R.moss[2])
    box(p, 7, 3, 2, 1, R.gold[2])
    box(p, 2, 8, 12, 1, R.gold[2])
    box(p, 2, 8, 12, 1, R.gold[2])
    gem(p, 7, 8, R.green, 2)
    dot(p, 4, 8, R.green[3])
    dot(p, 11, 8, R.green[3])
    dot(p, 8, 0, R.green[3])
    dot(p, 8, 6, R.green[2])
  },
  // Armor
  'padded-jerkin': (p) => {
    chest(p, R.cloth, { hem: 1 })
    for (const y of [5, 7, 9, 11]) for (let x = 5; x <= 10; x += 2) dot(p, x + (y % 4 === 1 ? 1 : 0), y, R.cloth[0])
    box(p, 4, 12, 8, 1, R.leather[1])
    dot(p, 8, 12, R.gold[2])
    stroke(p, 8, 5, 8, 11, R.cloth[0], 1)
  },
  'thornweave-mail': (p) => {
    chest(p, R.steel, { hem: 2 })
    for (let y = 4; y <= 12; y++) for (let x = 4; x <= 11; x++) if ((x + y) % 2 === 0) dot(p, x, y, R.steel[0])
    for (const [x, y] of [[1, 2], [14, 2], [0, 4], [15, 4]] as const) dot(p, x, y, R.moss[2])
    stroke(p, 4, 12, 11, 5, R.moss[1], 1)
    for (const [x, y] of [[6, 9], [9, 7], [11, 5]] as const) dot(p, x, y, R.moss[3])
  },
  'treantbark-armor': (p) => {
    chest(p, R.wood)
    for (const x of [5, 7, 9, 11]) box(p, x, 5, 1, 7, R.wood[0])
    box(p, 4, 12, 8, 2, R.wood[1])
    ball(p, 2, 4, 1, R.moss[2])
    ball(p, 13, 4, 1, R.moss[2])
    box(p, 1, 2, 3, 1, R.moss[1])
    box(p, 12, 2, 3, 1, R.moss[1])
    box(p, 7, 6, 2, 4, R.green[1])
    dot(p, 7, 6, R.green[3])
    dot(p, 8, 8, R.green[2])
    dot(p, 6, 9, R.moss[2])
    dot(p, 10, 11, R.moss[2])
  },
  'cloth-robe': (p) => {
    shape(p, [[2, 4, 11], [3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 3, 12], [10, 3, 12], [11, 2, 13], [12, 2, 13], [13, 2, 13]], R.violet)
    shape(p, [[3, 1, 3], [4, 1, 3], [5, 1, 3], [6, 1, 3], [7, 1, 3]], R.violet)
    shape(p, [[3, 12, 14], [4, 12, 14], [5, 12, 14], [6, 12, 14], [7, 12, 14]], R.violet)
    stroke(p, 6, 2, 8, 6, R.gold[2], 1)
    stroke(p, 10, 2, 8, 6, R.gold[2], 1)
    box(p, 4, 8, 8, 2, R.gold[1])
    box(p, 4, 8, 8, 1, R.gold[3])
    box(p, 2, 13, 12, 1, R.gold[1])
    dot(p, 8, 11, R.violet[3])
    dot(p, 6, 12, R.violet[0])
  },
  'hunters-cloak': (p) => {
    shape(p, [[1, 6, 9], [2, 5, 10], [3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 1, 14], [13, 1, 14]], R.green)
    box(p, 7, 2, 2, 3, R.iron[0])
    for (const x of [4, 6, 9, 11]) box(p, x, 8, 1, 5, R.green[0])
    box(p, 7, 5, 2, 2, R.gold[2])
    dot(p, 7, 5, R.gold[3])
    box(p, 1, 13, 14, 1, R.green[0])
  },
  'plate-cuirass': (p) => {
    chest(p, R.steel)
    box(p, 7, 4, 2, 9, R.steel[3])
    box(p, 8, 4, 1, 9, R.steel[2])
    for (const y of [6, 9]) box(p, 4, y, 8, 1, R.steel[0])
    for (const [x, y] of [[5, 5], [10, 5], [5, 11], [10, 11]] as const) dot(p, x, y, R.gold[2])
    box(p, 4, 12, 8, 2, R.steel[1])
    box(p, 4, 13, 8, 1, R.steel[0])
    box(p, 1, 3, 3, 1, R.gold[2])
    box(p, 12, 3, 3, 1, R.gold[2])
  },
  // Boots
  'worn-boots': (p) => {
    boot(p, R.leather, R.wood, R.leather)
    dot(p, 6, 6, R.leather[0])
    dot(p, 7, 8, R.cloth[2])
    box(p, 5, 5, 4, 1, R.leather[0])
    dot(p, 11, 10, R.leather[0])
  },
  'mistwalker-boots': (p) => {
    boot(p, R.blue, R.iron, R.steel)
    stroke(p, 4, 7, 1, 4, R.cyan[2], 1)
    stroke(p, 4, 8, 1, 7, R.cyan[1], 1)
    dot(p, 1, 4, R.cyan[3])
    gem(p, 6, 5, R.cyan, 2)
    box(p, 9, 10, 4, 1, R.cyan[2])
  },
  'iron-greaves': (p) => {
    boot(p, R.iron, R.iron, R.steel)
    for (const y of [4, 6]) box(p, 4, y, 6, 1, R.steel[3])
    box(p, 4, 5, 6, 1, R.iron[0])
    box(p, 4, 7, 6, 1, R.iron[0])
    dot(p, 5, 9, R.gold[2])
    dot(p, 12, 11, R.steel[3])
    gem(p, 6, 2, R.gold, 1)
  },
}
