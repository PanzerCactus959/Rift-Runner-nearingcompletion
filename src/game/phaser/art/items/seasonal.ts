import { RAMPS as R, ball, blob, box, dot, shape, stroke, type ItemPainter } from './kit'

/** Materials dropped by the four seasonal maps. Same 16x16 pixel kit as every other item. */
export const SEASONAL_PAINTERS: Record<string, ItemPainter> = {
  'bloom-essence': (p) => {
    // A glowing bloom: five petals around a golden heart, with a short green stem.
    box(p, 8, 9, 1, 5, R.green[1])
    box(p, 9, 11, 3, 1, R.green[2])
    blob(p, 11, 11, 2, 1, R.green[2])
    for (const [x, y] of [[8, 3], [5, 6], [11, 6], [6, 9], [10, 9]] as const) {
      ball(p, x, y, 2, R.red[2])
      dot(p, x - 1, y - 1, R.red[3])
    }
    ball(p, 8, 6, 2, R.gold[2])
    dot(p, 7, 5, R.gold[3])
    dot(p, 13, 2, R.moss[3])
    dot(p, 2, 4, R.moss[3])
    dot(p, 14, 7, R.red[3])
  },
  'living-wood': (p) => {
    // A branch segment still sprouting leaves, with a green glow in the knot.
    stroke(p, 1, 12, 12, 5, R.wood[1], 4)
    stroke(p, 1, 11, 12, 4, R.wood[2], 1)
    stroke(p, 2, 14, 12, 7, R.wood[0], 1)
    blob(p, 8, 8, 2, 2, R.wood[0])
    blob(p, 8, 8, 1, 1, R.moss[3])
    for (const [x, y] of [[4, 6], [10, 3], [12, 6]] as const) {
      blob(p, x, y, 2, 1, R.moss[2])
      dot(p, x - 1, y, R.moss[3])
    }
    dot(p, 5, 5, R.moss[1])
  },
  'sun-crystal': (p) => {
    shape(p, [[1, 7, 8], [2, 6, 9], [3, 5, 10], [4, 5, 10], [5, 5, 10], [6, 5, 10], [7, 5, 10], [8, 6, 9], [9, 6, 9], [10, 7, 8]], R.gold)
    shape(p, [[5, 1, 2], [6, 1, 3], [7, 1, 3], [8, 2, 3]], R.gold)
    shape(p, [[7, 11, 13], [8, 10, 13], [9, 10, 13], [10, 11, 12], [11, 11, 12]], R.ember)
    box(p, 7, 3, 1, 6, R.gold[3])
    dot(p, 8, 4, R.gold[3])
    dot(p, 14, 3, R.gold[3])
    dot(p, 2, 10, R.ember[3])
  },
  'ember-core': (p) => {
    ball(p, 8, 8, 5, R.ember[0])
    ball(p, 8, 8, 4, R.ember[1])
    ball(p, 7, 7, 3, R.ember[2])
    blob(p, 7, 7, 1, 1, R.ember[3])
    stroke(p, 4, 6, 8, 9, R.iron[0], 1)
    stroke(p, 8, 9, 12, 7, R.iron[0], 1)
    stroke(p, 8, 9, 9, 13, R.iron[0], 1)
    dot(p, 13, 3, R.ember[3])
    dot(p, 2, 12, R.ember[2])
    dot(p, 14, 12, R.ember[3])
  },
  'cursed-amber': (p) => {
    shape(p, [[2, 5, 10], [3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 4, 11], [10, 5, 10], [11, 6, 9]], R.copper)
    blob(p, 7, 6, 3, 2, R.gold[2])
    dot(p, 5, 4, R.gold[3])
    dot(p, 6, 4, R.gold[3])
    // Something dark is trapped inside, with a violet glow.
    blob(p, 9, 8, 2, 1, R.violet[0])
    dot(p, 9, 8, R.violet[3])
    dot(p, 11, 7, R.violet[2])
    stroke(p, 8, 9, 6, 11, R.violet[1], 1)
  },
  'ancient-bone': (p) => {
    stroke(p, 3, 12, 11, 4, R.bone[1], 3)
    stroke(p, 3, 11, 11, 3, R.bone[3], 1)
    ball(p, 3, 11, 2, R.bone[2])
    ball(p, 5, 13, 2, R.bone[2])
    ball(p, 11, 3, 2, R.bone[2])
    ball(p, 13, 5, 2, R.bone[2])
    dot(p, 2, 10, R.bone[3])
    dot(p, 10, 2, R.bone[3])
    for (const [x, y] of [[7, 9], [9, 7]] as const) dot(p, x, y, R.violet[2])
    dot(p, 8, 8, R.violet[3])
  },
  'frost-core': (p) => {
    shape(p, [[1, 6, 9], [2, 5, 10], [3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 4, 11], [9, 5, 10], [10, 6, 9], [11, 7, 8]], R.cyan)
    ball(p, 8, 6, 3, R.blue[2])
    ball(p, 7, 5, 2, R.cyan[3])
    dot(p, 6, 4, R.steel[3])
    box(p, 8, 1, 1, 2, R.cyan[3])
    box(p, 1, 6, 2, 1, R.cyan[3])
    box(p, 13, 6, 2, 1, R.cyan[3])
    dot(p, 8, 14, R.cyan[3])
    dot(p, 3, 12, R.steel[3])
    dot(p, 13, 12, R.steel[3])
  },
  'frozen-ore': (p) => {
    shape(p, [[4, 3, 11], [5, 2, 12], [6, 2, 13], [7, 2, 13], [8, 3, 13], [9, 3, 12], [10, 4, 11], [11, 5, 10]], R.iron)
    shape(p, [[5, 3, 4], [6, 3, 5], [7, 3, 5], [8, 4, 6]], R.steel)
    shape(p, [[1, 9, 10], [2, 9, 11], [3, 9, 11], [4, 10, 11]], R.cyan)
    shape(p, [[6, 11, 13], [7, 11, 14], [8, 12, 14], [9, 12, 13]], R.cyan)
    dot(p, 9, 2, R.cyan[3])
    dot(p, 12, 6, R.steel[3])
    dot(p, 6, 9, R.cyan[2])
    box(p, 4, 12, 7, 1, R.iron[0])
  },
}
