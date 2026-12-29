import { RAMPS as R, ball, blob, box, dot, gem, hole, inset, shape, stroke, type ItemPainter, type Pen, type Ramp } from './kit'

function band(p: Pen, ramp: Ramp) {
  blob(p, 8, 10, 5, 4, ramp[1])
  blob(p, 8, 9, 5, 4, ramp[2])
  hole(p, 8, 10, 3, 2)
  box(p, 3, 9, 1, 2, ramp[3])
  box(p, 12, 10, 1, 2, ramp[0])
  box(p, 6, 13, 5, 1, ramp[0])
}

function flask(p: Pen, liquid: Ramp, o: { big?: boolean; gold?: boolean }) {
  const top = o.big ? 0 : 1
  const cy = o.big ? 9 : 10
  box(p, 6, top, 4, 2, R.wood[2])
  box(p, 6, top, 4, 1, R.wood[3])
  box(p, 7, top + 2, 2, 3, R.steel[2])
  dot(p, 7, top + 2, R.steel[3])
  if (o.gold) box(p, 6, top + 4, 4, 1, R.gold[2])
  const ry = o.big ? 5 : 4
  blob(p, 8, cy, 5, ry, R.steel[2])
  blob(p, 8, cy + 1, 4, ry - 1, liquid[1])
  box(p, 5, cy - 1, 6, 1, liquid[2])
  box(p, 5, cy + ry - 1, 6, 1, liquid[0])
  dot(p, 5, cy, R.steel[3])
  dot(p, 5, cy + 1, R.steel[3])
  dot(p, 6, cy - 2, liquid[3])
  dot(p, 6, cy + 1, liquid[3])
  if (o.gold) {
    dot(p, 11, cy - 3, R.gold[3])
    dot(p, 12, cy - 2, R.gold[2])
  }
}

export const MISC_PAINTERS: Record<string, ItemPainter> = {
  // Accessories
  'bone-charm': (p) => {
    for (const [x, y] of [[5, 1], [4, 2], [4, 3], [5, 4], [11, 1], [12, 2], [12, 3], [11, 4]] as const) dot(p, x, y, R.leather[2])
    stroke(p, 6, 1, 10, 1, R.leather[1], 1)
    stroke(p, 5, 4, 8, 6, R.leather[1], 1)
    stroke(p, 11, 4, 8, 6, R.leather[1], 1)
    stroke(p, 5, 13, 11, 7, R.bone[1], 3)
    stroke(p, 5, 13, 11, 7, R.bone[3], 1)
    ball(p, 4, 13, 1, R.bone[2])
    ball(p, 12, 6, 1, R.bone[2])
    dot(p, 8, 10, R.leather[1])
    dot(p, 9, 9, R.leather[0])
  },
  'emberheart-ring': (p) => {
    band(p, R.gold)
    box(p, 6, 3, 4, 4, R.gold[1])
    box(p, 7, 3, 2, 3, R.ember[1])
    box(p, 7, 3, 2, 2, R.ember[2])
    dot(p, 7, 3, R.ember[3])
    dot(p, 8, 4, R.ember[3])
    dot(p, 5, 2, R.ember[2])
    dot(p, 10, 1, R.ember[3])
    dot(p, 11, 3, R.ember[2])
    dot(p, 8, 0, R.ember[2])
  },
  'silver-band': (p) => {
    band(p, R.steel)
    gem(p, 7, 4, R.steel, 2)
    dot(p, 7, 4, R.steel[3])
  },
  'sage-amulet': (p) => {
    for (const [x, y] of [[3, 1], [4, 2], [4, 4], [5, 5], [11, 1], [10, 2], [11, 4], [10, 5], [6, 6], [9, 6]] as const) dot(p, x, y, R.steel[2])
    stroke(p, 4, 2, 5, 5, R.steel[1], 1)
    stroke(p, 11, 2, 10, 5, R.steel[1], 1)
    box(p, 6, 6, 4, 1, R.steel[2])
    shape(p, [[7, 6, 9], [8, 5, 10], [9, 5, 10], [10, 5, 10], [11, 6, 9], [12, 7, 8]], R.gold)
    box(p, 7, 8, 2, 3, R.blue[1])
    dot(p, 7, 8, R.blue[3])
    dot(p, 8, 9, R.cyan[3])
  },
  // Potions
  'healing-draught': (p) => flask(p, R.red, {}),
  'greater-draught': (p) => flask(p, R.red, { big: true, gold: true }),
  'stamina-draught': (p) => flask(p, R.moss, {}),
  'greater-stamina-draught': (p) => flask(p, R.moss, { big: true, gold: true }),
  // Materials
  'wolf-fang': (p) => {
    shape(p, [[2, 4, 9], [3, 5, 9], [4, 5, 8], [5, 6, 8], [6, 6, 8], [7, 7, 9], [8, 8, 10], [9, 9, 11], [10, 10, 12], [11, 12, 12]], R.bone)
    box(p, 5, 2, 4, 1, R.bone[0])
    box(p, 6, 3, 2, 1, R.red[0])
    dot(p, 6, 4, R.bone[3])
    dot(p, 7, 6, R.bone[3])
  },
  'goblin-scrap': (p) => {
    ball(p, 6, 6, 3, R.iron[2])
    ball(p, 6, 6, 1, R.iron[0])
    for (const [x, y] of [[6, 2], [6, 10], [2, 6], [10, 6], [3, 3], [9, 3], [3, 9], [9, 9]] as const) dot(p, x, y, R.iron[2])
    dot(p, 5, 5, R.iron[3])
    stroke(p, 8, 13, 14, 7, R.copper[2], 1)
    stroke(p, 9, 13, 14, 8, R.copper[0], 1)
    stroke(p, 3, 14, 9, 12, R.steel[2], 1)
    dot(p, 9, 12, R.steel[3])
    box(p, 11, 10, 3, 2, R.bone[2])
    dot(p, 11, 10, R.bone[3])
  },
  'rift-moss': (p) => {
    for (const [x, y, r] of [[5, 10, 3], [10, 9, 3], [8, 7, 3], [4, 7, 2], [12, 6, 2]] as const) ball(p, x, y, r, R.moss[1])
    for (const [x, y] of [[4, 9], [8, 6], [10, 8], [3, 6]] as const) dot(p, x, y, R.moss[2])
    for (const [x, y] of [[5, 11], [11, 10], [9, 8]] as const) dot(p, x, y, R.moss[0])
    for (const [x, y] of [[6, 8], [9, 5], [11, 7], [4, 10], [8, 11]] as const) dot(p, x, y, R.cyan[3])
    box(p, 3, 13, 10, 1, R.moss[0])
  },
  'rift-shard': (p) => {
    shape(p, [[1, 7, 8], [2, 6, 9], [3, 6, 9], [4, 5, 10], [5, 5, 10], [6, 5, 10], [7, 5, 10], [8, 6, 9], [9, 6, 9], [10, 7, 8], [11, 7, 8]], R.cyan)
    shape(p, [[6, 2, 3], [7, 2, 4], [8, 2, 4], [9, 3, 4], [10, 3, 4]], R.cyan)
    shape(p, [[8, 11, 13], [9, 10, 13], [10, 10, 13], [11, 11, 12], [12, 11, 12]], R.cyan)
    box(p, 7, 2, 1, 7, R.cyan[3])
    dot(p, 8, 4, R.cyan[3])
    dot(p, 2, 7, R.cyan[3])
  },
  'treant-heartwood': (p) => {
    shape(p, [[3, 4, 11], [4, 3, 12], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 5, 10]], R.wood)
    blob(p, 8, 7, 4, 3, R.wood[2])
    blob(p, 8, 7, 3, 2, R.wood[1])
    blob(p, 8, 7, 1, 1, R.green[2])
    dot(p, 8, 7, R.green[3])
    dot(p, 6, 6, R.wood[0])
    dot(p, 10, 8, R.wood[0])
    for (const [x, y] of [[8, 1], [3, 3], [13, 3], [12, 10]] as const) dot(p, x, y, R.green[3])
    box(p, 6, 13, 4, 1, R.moss[1])
  },
  'hollow-sigil': (p) => {
    shape(p, [[1, 4, 11], [2, 3, 12], [3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 4, 11], [13, 5, 10]], R.iron)
    shape(p, inset([[1, 4, 11], [2, 3, 12], [3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 4, 11]], 1), R.iron.map((c, i) => (i === 1 ? R.iron[0] : c)) as unknown as Ramp)
    ball(p, 8, 7, 3, R.violet[1])
    ball(p, 8, 7, 2, R.iron[0])
    box(p, 8, 3, 1, 9, R.violet[2])
    box(p, 4, 7, 9, 1, R.violet[2])
    dot(p, 8, 7, R.violet[3])
    dot(p, 8, 3, R.violet[3])
  },
  'iron-ingot': (p) => {
    shape(p, [[4, 4, 12], [5, 3, 13], [6, 3, 13], [7, 3, 13]], R.steel)
    shape(p, [[8, 2, 9], [9, 2, 9], [10, 2, 9], [11, 1, 8]], R.iron)
    shape(p, [[8, 10, 14], [9, 10, 14], [10, 10, 14], [11, 9, 13]], R.iron)
    box(p, 5, 5, 6, 1, R.steel[3])
    box(p, 4, 7, 8, 1, R.steel[0])
    dot(p, 3, 9, R.iron[3])
    dot(p, 11, 9, R.iron[3])
  },
  'tanned-hide': (p) => {
    shape(p, [[2, 3, 12], [3, 2, 13], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 3, 12], [10, 3, 12], [11, 4, 11]], R.leather)
    shape(p, [[2, 10, 14], [3, 11, 14], [4, 12, 14], [5, 13, 14]], R.leather)
    for (let x = 4; x <= 11; x += 2) dot(p, x, 4, R.cloth[2])
    for (const [x, y] of [[5, 7], [9, 8], [7, 6]] as const) dot(p, x, y, R.leather[0])
    for (const [x, y] of [[4, 6], [10, 7]] as const) dot(p, x, y, R.leather[3])
    box(p, 3, 12, 9, 1, R.leather[0])
  },
  'arcane-dust': (p) => {
    shape(p, [[5, 6, 9], [6, 5, 10], [7, 4, 11], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 4, 11], [12, 5, 10]], R.cloth)
    box(p, 5, 4, 6, 1, R.violet[1])
    box(p, 6, 3, 4, 1, R.violet[2])
    box(p, 7, 2, 2, 1, R.violet[3])
    box(p, 4, 6, 8, 1, R.leather[1])
    for (const [x, y] of [[1, 2], [13, 3], [3, 13], [12, 12], [8, 0]] as const) dot(p, x, y, R.violet[3])
    for (const [x, y] of [[2, 4], [14, 6], [5, 14], [10, 14]] as const) dot(p, x, y, R.violet[2])
    dot(p, 7, 9, R.violet[3])
    dot(p, 9, 10, R.violet[2])
  },
  'herb-bundle': (p) => {
    for (const [x0, x1] of [[4, 2], [6, 5], [8, 8], [10, 11], [12, 14]] as const) {
      stroke(p, 8, 12, x1, 2, R.moss[1], 2)
      stroke(p, 8, 12, x1, 2, R.moss[3], 1)
      dot(p, x0, 4, R.moss[2])
    }
    for (const [x, y] of [[3, 3], [13, 3], [5, 2], [11, 2]] as const) ball(p, x, y, 1, R.moss[2])
    box(p, 6, 9, 5, 2, R.leather[1])
    box(p, 6, 9, 5, 1, R.leather[3])
    dot(p, 11, 11, R.leather[2])
    dot(p, 12, 12, R.leather[1])
    box(p, 7, 12, 3, 2, R.moss[0])
  },
  'treant-trophy': (p) => {
    blob(p, 8, 6, 5, 5, R.wood[1])
    blob(p, 7, 5, 4, 4, R.wood[2])
    box(p, 4, 5, 3, 2, R.iron[0])
    box(p, 9, 5, 3, 2, R.iron[0])
    dot(p, 5, 5, R.green[3])
    dot(p, 10, 5, R.green[3])
    box(p, 7, 8, 3, 2, R.iron[0])
    for (const [x, y] of [[4, 1], [8, 0], [12, 1], [3, 8], [12, 8]] as const) dot(p, x, y, R.moss[2])
    stroke(p, 6, 2, 6, 4, R.wood[3], 1)
    box(p, 3, 12, 10, 2, R.gold[1])
    box(p, 3, 12, 10, 1, R.gold[3])
    box(p, 5, 11, 6, 1, R.gold[2])
  },
}
