import { RAMPS as R, bar, box, dot, gem, stroke, ball, type ItemPainter, type Pen, type Ramp } from './kit'

/** Sword with the tip at the upper right. */
function sword(p: Pen, o: { blade: Ramp; guard: Ramp; grip: Ramp; pommel: Ramp; long?: boolean; glow?: Ramp; rust?: boolean }) {
  const tip = o.long ? 14 : 13
  bar(p, 5, 10, tip, tip === 14 ? 1 : 2, o.blade, 2)
  if (o.glow) {
    stroke(p, 7, 9, tip - 1, 3, o.glow[2], 1)
    dot(p, tip, 1, o.glow[3])
  }
  if (o.rust) {
    for (const [x, y] of [[7, 8], [9, 6], [11, 4], [6, 10]]) dot(p, x, y, R.rust[2])
    dot(p, 8, 7, R.rust[1])
  }
  stroke(p, 3, 8, 8, 13, o.guard[1], 2)
  stroke(p, 3, 8, 8, 13, o.guard[3], 1)
  stroke(p, 4, 12, 2, 14, o.grip[1], 1)
  stroke(p, 5, 13, 3, 15, o.grip[0], 1)
  dot(p, 1, 14, o.pommel[2])
  dot(p, 1, 13, o.pommel[3])
}

/** A D-shaped axe head. `x0` is the cutting edge, `x1` sits against the handle; spans are [y, from, to]. */
function head(p: Pen, spans: [number, number, number][], ramp: Ramp) {
  for (const [y, x0, x1] of spans) {
    box(p, x0, y, x1 - x0 + 1, 1, ramp[1])
    dot(p, x0, y, ramp[3])
    dot(p, x1, y, ramp[0])
  }
  const [firstY, f0, f1] = spans[0]
  box(p, f0, firstY, f1 - f0 + 1, 1, ramp[3])
  const [lastY, l0, l1] = spans[spans.length - 1]
  box(p, l0, lastY, l1 - l0 + 1, 1, ramp[0])
}

export const WEAPON_PAINTERS: Record<string, ItemPainter> = {
  'rusted-longsword': (p) => sword(p, { blade: R.iron, guard: R.iron, grip: R.leather, pommel: R.copper, rust: true }),
  'riftforged-blade': (p) =>
    sword(p, { blade: R.steel, guard: R.gold, grip: R.leather, pommel: R.cyan, long: true, glow: R.cyan }),
  'hollow-greataxe': (p) => {
    stroke(p, 8, 1, 10, 14, R.wood[1], 2)
    stroke(p, 8, 1, 10, 14, R.wood[3], 1)
    box(p, 9, 13, 3, 2, R.iron[1])
    head(p, [[2, 3, 7], [3, 2, 7], [4, 1, 7], [5, 1, 7], [6, 1, 7], [7, 2, 7], [8, 3, 7], [9, 5, 7]], R.iron)
    head(p, [[2, 11, 14], [3, 11, 15], [4, 11, 15], [5, 11, 15], [6, 11, 15], [7, 11, 14], [8, 11, 13], [9, 11, 12]], R.iron)
    for (const [x, y] of [[4, 5], [5, 5], [12, 5], [13, 5]] as const) dot(p, x, y, R.violet[2])
    dot(p, 5, 4, R.violet[3])
    dot(p, 13, 4, R.violet[3])
    dot(p, 8, 0, R.violet[3])
    box(p, 8, 1, 2, 1, R.violet[1])
  },
  hatchet: (p) => {
    stroke(p, 7, 3, 12, 14, R.wood[1], 2)
    stroke(p, 7, 3, 12, 14, R.wood[3], 1)
    dot(p, 12, 15, R.leather[2])
    head(p, [[2, 4, 8], [3, 3, 8], [4, 2, 8], [5, 2, 8], [6, 3, 8], [7, 4, 8], [8, 6, 8]], R.steel)
  },
  'rift-dagger': (p) => {
    bar(p, 5, 9, 12, 3, R.steel, 2)
    stroke(p, 6, 8, 11, 4, R.cyan[2], 1)
    dot(p, 12, 2, R.cyan[3])
    stroke(p, 3, 8, 7, 12, R.gold[1], 2)
    stroke(p, 3, 8, 7, 12, R.gold[3], 1)
    stroke(p, 4, 12, 2, 14, R.leather[1], 1)
    dot(p, 2, 14, R.cyan[2])
  },
  'shadowfang-dagger': (p) => {
    // Curved blade: bows out to the right then flicks up.
    for (const [x, y, c] of [[5, 11, R.violet[1]], [6, 10, R.violet[1]], [7, 9, R.violet[1]], [8, 8, R.violet[1]], [9, 6, R.violet[1]], [10, 4, R.violet[1]], [11, 2, R.violet[2]]] as const) {
      box(p, x, y, 2, 2, c)
    }
    stroke(p, 5, 11, 11, 2, R.violet[3], 1)
    stroke(p, 6, 12, 12, 3, R.violet[0], 1)
    dot(p, 12, 2, R.violet[3])
    stroke(p, 3, 9, 7, 13, R.iron[2], 2)
    stroke(p, 4, 13, 2, 15, R.leather[0], 1)
    dot(p, 6, 11, R.red[2])
  },
  'hunters-bow': (p) => {
    // A simple bow: limb arcs on the left, string on the right.
    for (const [x, y] of [[9, 1], [7, 2], [6, 3], [5, 5], [4, 7], [4, 8], [5, 10], [6, 12], [7, 13], [9, 14]] as const) {
      box(p, x, y, 2, 2, R.wood[1])
      dot(p, x, y, R.wood[3])
    }
    stroke(p, 10, 2, 10, 14, R.bone[3], 1)
    box(p, 3, 7, 3, 3, R.leather[1])
    dot(p, 3, 7, R.leather[3])
    // Arrow nocked.
    stroke(p, 5, 8, 13, 8, R.wood[2], 1)
    box(p, 13, 7, 2, 3, R.steel[2])
    dot(p, 5, 7, R.red[2])
  },
  'wardens-longbow': (p) => {
    for (const [x, y] of [[10, 1], [8, 2], [6, 3], [5, 5], [4, 7], [4, 8], [5, 10], [6, 12], [8, 13], [10, 13]] as const) {
      box(p, x, y, 2, 2, R.wood[1])
      dot(p, x, y, R.wood[3])
    }
    for (const y of [3, 12]) dot(p, 6, y, R.moss[2])
    box(p, 3, 6, 3, 4, R.green[1])
    dot(p, 3, 6, R.green[3])
    box(p, 3, 8, 3, 1, R.gold[2])
    stroke(p, 11, 2, 11, 14, R.bone[2], 1)
    gem(p, 4, 9, R.moss, 1)
  },
  'apprentice-staff': (p) => {
    stroke(p, 4, 14, 10, 4, R.wood[1], 2)
    stroke(p, 4, 14, 10, 4, R.wood[3], 1)
    box(p, 9, 3, 2, 2, R.iron[2])
    ball(p, 12, 3, 2, R.blue[1])
    dot(p, 11, 2, R.blue[3])
    dot(p, 12, 3, R.blue[2])
    dot(p, 13, 4, R.blue[0])
    stroke(p, 5, 11, 7, 12, R.leather[2], 1)
  },
  'riftwood-staff': (p) => {
    // Twisted wood coiling around a floating crystal.
    stroke(p, 3, 14, 6, 10, R.wood[1], 2)
    stroke(p, 6, 10, 8, 7, R.wood[2], 2)
    stroke(p, 8, 7, 7, 4, R.wood[1], 2)
    dot(p, 9, 6, R.wood[3])
    dot(p, 5, 11, R.wood[3])
    for (const [x, y] of [[8, 1], [9, 2], [10, 3], [9, 4], [8, 3], [10, 1]] as const) box(p, x, y, 1, 1, R.cyan[1])
    box(p, 8, 2, 2, 2, R.cyan[2])
    dot(p, 8, 2, R.cyan[3])
    dot(p, 11, 0, R.cyan[3])
    dot(p, 6, 2, R.cyan[2])
  },
}
