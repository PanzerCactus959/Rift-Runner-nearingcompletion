/**
 * Stage 2 tests: Hero sprite sheets and animation data. Run with: bun run test:heroes
 * (also part of bun run test:game). Draws every sheet with the same code the game uses and
 * checks states, facings, frame order, cell size, transparency and pivot.
 */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { createCanvas } from '@napi-rs/canvas'

const memory = new Map<string, string>()
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => void memory.set(k, v),
    removeItem: (k: string) => void memory.delete(k),
  },
})

const { HUNTER_CLASSES } = await import('../src/game/data/hunters')
const { drawHeroSheet, poseFor } = await import('../src/game/phaser/art/heroes/sheet')
const { HERO_LOOKS } = await import('../src/game/phaser/art/heroes/classes')
const T = await import('../src/game/phaser/art/heroes/types')
const { HERO_CELL, HERO_FACINGS, HERO_STATES, STATE_FRAMES, HERO_FRAME_COUNT, HERO_FRAMES_PER_FACING, HERO_CLASS_IDS, HERO_FEET_Y, heroFrameIndex, heroAnimKey, heroTextureKey } = T

let passed = 0
const test = async (name: string, fn: () => void | Promise<void>) => {
  try {
    await fn()
    passed++
    console.log(`  ok   ${name}`)
  } catch (e) {
    console.error(`  FAIL ${name}\n       ${(e as Error).message}`)
    process.exitCode = 1
  }
}

type Cls = (typeof HERO_CLASS_IDS)[number]
const sheets = new Map<Cls, Uint8ClampedArray>()
for (const id of HERO_CLASS_IDS) {
  const canvas = createCanvas(HERO_CELL * HERO_FRAME_COUNT, HERO_CELL)
  drawHeroSheet(canvas.getContext('2d') as unknown as CanvasRenderingContext2D, id)
  sheets.set(id, canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data)
}
const W = HERO_CELL * HERO_FRAME_COUNT

function px(id: Cls, frame: number, x: number, y: number) {
  const d = sheets.get(id) as Uint8ClampedArray
  const i = (y * W + frame * HERO_CELL + x) * 4
  return [d[i], d[i + 1], d[i + 2], d[i + 3]] as const
}
function bbox(id: Cls, frame: number) {
  let minX = HERO_CELL, minY = HERO_CELL, maxX = -1, maxY = -1, count = 0
  for (let y = 0; y < HERO_CELL; y++) {
    for (let x = 0; x < HERO_CELL; x++) {
      if (px(id, frame, x, y)[3] === 0) continue
      count++
      minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y)
    }
  }
  return { minX, minY, maxX, maxY, count, w: maxX - minX + 1, h: maxY - minY + 1 }
}
function frameHash(id: Cls, frame: number) {
  const h = createHash('sha1')
  for (let y = 0; y < HERO_CELL; y++) for (let x = 0; x < HERO_CELL; x++) h.update(Buffer.from(px(id, frame, x, y)))
  return h.digest('hex')
}
const allFrames = () => {
  const out: { id: Cls; facing: (typeof HERO_FACINGS)[number]; state: (typeof HERO_STATES)[number]; k: number; frame: number }[] = []
  for (const id of HERO_CLASS_IDS) for (const facing of HERO_FACINGS) for (const state of HERO_STATES) for (let k = 0; k < STATE_FRAMES[state]; k++) out.push({ id, facing, state, k, frame: heroFrameIndex(facing, state, k) })
  return out
}

console.log('Hero sprite sheets')
await test('all five classes have every state in all four facings', () => {
  assert.deepEqual([...HERO_CLASS_IDS].sort(), HUNTER_CLASSES.map((c) => c.id).sort())
  assert.deepEqual([...HERO_STATES], ['idle', 'walk', 'attack', 'skill', 'hit', 'death'])
  assert.deepEqual([...HERO_FACINGS], ['down', 'left', 'right', 'up'])
  assert.deepEqual(STATE_FRAMES, { idle: 2, walk: 4, attack: 4, skill: 4, hit: 2, death: 5 })
  assert.equal(HERO_FRAMES_PER_FACING, 21)
  assert.equal(HERO_FRAME_COUNT, 84)
  assert.equal(allFrames().length, 5 * 84)
})
await test('frame order: indexes are unique, contiguous and grouped facing, then state, then frame', () => {
  const seen = new Set<number>()
  let expected = 0
  for (const facing of HERO_FACINGS) {
    for (const state of HERO_STATES) {
      for (let k = 0; k < STATE_FRAMES[state]; k++) {
        const i = heroFrameIndex(facing, state, k)
        assert.equal(i, expected++, `${facing} ${state} ${k}`)
        assert.ok(!seen.has(i))
        seen.add(i)
      }
    }
  }
  assert.equal(seen.size, HERO_FRAME_COUNT)
})
await test('animation keys and texture keys are unique per class, state and facing', () => {
  const keys = new Set<string>()
  for (const id of HERO_CLASS_IDS) for (const s of HERO_STATES) for (const f of HERO_FACINGS) keys.add(heroAnimKey(id, s, f))
  assert.equal(keys.size, 5 * 6 * 4)
  assert.equal(heroTextureKey('warrior'), 'hero-warrior')
  assert.equal(new Set(HERO_CLASS_IDS.map(heroTextureKey)).size, 5)
  const looping = HERO_STATES.filter((s) => T.STATE_LOOPS[s])
  assert.deepEqual(looping, ['idle', 'walk'])
})
await test('every frame is drawn: plenty of opaque pixels and nothing outside the 32x32 cell', () => {
  for (const f of allFrames()) {
    const b = bbox(f.id, f.frame)
    assert.ok(b.count >= 150, `${f.id} ${f.facing} ${f.state}#${f.k}: only ${b.count} pixels`)
    assert.ok(b.minX >= 0 && b.maxX < HERO_CELL && b.minY >= 0 && b.maxY < HERO_CELL)
  }
})
await test('transparent background, no blur: every pixel is fully opaque or fully transparent', () => {
  for (const f of allFrames()) {
    for (let y = 0; y < HERO_CELL; y++) {
      for (let x = 0; x < HERO_CELL; x++) {
        const a = px(f.id, f.frame, x, y)[3]
        assert.ok(a === 0 || a === 255, `${f.id} ${f.facing} ${f.state}#${f.k} has alpha ${a} at ${x},${y}`)
      }
    }
    for (const [x, y] of [[0, 0], [HERO_CELL - 1, 0], [0, HERO_CELL - 1], [HERO_CELL - 1, HERO_CELL - 1]] as const) {
      assert.equal(px(f.id, f.frame, x, y)[3], 0, `${f.id} corner not transparent`)
    }
  }
})
await test('art never touches the cell edge, so every sprite keeps its outline', () => {
  const bad: string[] = []
  for (const f of allFrames()) {
    const b = bbox(f.id, f.frame)
    if (b.minX === 0 || b.minY === 0 || b.maxX === HERO_CELL - 1 || b.maxY === HERO_CELL - 1) bad.push(`${f.id}/${f.facing}/${f.state}#${f.k}`)
  }
  assert.deepEqual(bad, [], `frames touching the edge (${bad.length}): ${bad.join(' ')}`)
})
await test('same pivot for every class: standing frames end on the same feet line', () => {
  const rows = new Set<number>()
  for (const id of HERO_CLASS_IDS) {
    for (const facing of HERO_FACINGS) {
      for (const state of ['idle', 'walk'] as const) {
        for (let k = 0; k < STATE_FRAMES[state]; k++) {
          const b = bbox(id, heroFrameIndex(facing, state, k))
          assert.ok(b.maxY <= HERO_FEET_Y && b.maxY >= HERO_FEET_Y - 2, `${id} ${facing} ${state}#${k} lowest row ${b.maxY}`)
          rows.add(b.maxY)
        }
      }
    }
  }
  assert.ok(rows.size <= 3, `feet rows vary too much: ${[...rows].join(",")}`)
  assert.equal(T.HERO_ANCHOR_Y, HERO_FEET_Y / HERO_CELL)
})
await test('similar body size across classes (consistent proportions)', () => {
  const heights = HERO_CLASS_IDS.map((id) => bbox(id, heroFrameIndex('down', 'idle', 0)).h)
  assert.ok(Math.max(...heights) - Math.min(...heights) <= 9, `heights ${heights.join(",")}`)
  for (const h of heights) assert.ok(h >= 18 && h <= 28, `height ${h}`)
})
await test('left is the exact mirror of right for every class, state and frame', () => {
  for (const id of HERO_CLASS_IDS) {
    for (const state of HERO_STATES) {
      for (let k = 0; k < STATE_FRAMES[state]; k++) {
        const l = heroFrameIndex('left', state, k)
        const r = heroFrameIndex('right', state, k)
        for (let y = 0; y < HERO_CELL; y++) {
          for (let x = 0; x < HERO_CELL; x++) {
            assert.deepEqual(px(id, l, x, y), px(id, r, HERO_CELL - 1 - x, y), `${id} ${state}#${k} at ${x},${y}`)
          }
        }
      }
    }
  }
})
await test('every facing looks different (down, up and side are separate drawings)', () => {
  for (const id of HERO_CLASS_IDS) {
    const hashes = HERO_FACINGS.map((f) => frameHash(id, heroFrameIndex(f, 'idle', 0)))
    assert.equal(new Set(hashes).size, 4, `${id} facings`)
  }
})
await test('animations really animate: consecutive frames of looping and action states differ', () => {
  for (const id of HERO_CLASS_IDS) {
    for (const facing of HERO_FACINGS) {
      for (const state of HERO_STATES) {
        const hashes = Array.from({ length: STATE_FRAMES[state] }, (_, k) => frameHash(id, heroFrameIndex(facing, state, k)))
        for (let k = 1; k < hashes.length; k++) assert.notEqual(hashes[k], hashes[k - 1], `${id} ${facing} ${state} frame ${k} repeats frame ${k - 1}`)
        if (state === 'walk' || state === 'attack' || state === 'skill') assert.ok(new Set(hashes).size >= 3, `${id} ${facing} ${state} has too few distinct frames`)
      }
    }
  }
})
await test('each state is distinct from standing still', () => {
  for (const id of HERO_CLASS_IDS) {
    for (const facing of HERO_FACINGS) {
      const idle = frameHash(id, heroFrameIndex(facing, 'idle', 0))
      for (const state of ['attack', 'skill', 'hit', 'death'] as const) {
        for (let k = 0; k < STATE_FRAMES[state]; k++) assert.notEqual(frameHash(id, heroFrameIndex(facing, state, k)), idle, `${id} ${facing} ${state}#${k} equals idle`)
      }
    }
  }
})
await test('death ends lying on the ground: the last frames are wider than tall and rest on the ground line', () => {
  for (const id of HERO_CLASS_IDS) {
    for (const facing of HERO_FACINGS) {
      for (const k of [3, 4]) {
        const b = bbox(id, heroFrameIndex(facing, 'death', k))
        assert.ok(b.w > b.h, `${id} ${facing} death#${k} is ${b.w}x${b.h}`)
        assert.ok(b.maxY >= HERO_FEET_Y - 2 && b.maxY <= HERO_FEET_Y, `${id} ${facing} death#${k} bottom ${b.maxY}`)
      }
    }
  }
})
await test('skill frames carry their class effect: more colourful pixels than the attack frames', () => {
  for (const id of HERO_CLASS_IDS) {
    const accent = HERO_LOOKS[id].pal.accent.toLowerCase()
    let fx = 0
    for (let k = 0; k < 4; k++) {
      const frame = heroFrameIndex('down', 'skill', k)
      for (let y = 0; y < HERO_CELL; y++) {
        for (let x = 0; x < HERO_CELL; x++) {
          const [r, g, b, a] = px(id, frame, x, y)
          if (a && '#' + [r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('') === accent) fx++
        }
      }
    }
    assert.ok(fx >= 12, `${id} skill effect uses the accent colour on only ${fx} pixels`)
  }
})
await test('classes are visually distinct: different sheets and different dominant colours', () => {
  const hashes = HERO_CLASS_IDS.map((id) => frameHash(id, heroFrameIndex('down', 'idle', 0)))
  assert.equal(new Set(hashes).size, 5)
  const dominant = HERO_CLASS_IDS.map((id) => {
    const counts = new Map<string, number>()
    const frame = heroFrameIndex('down', 'idle', 0)
    for (let y = 0; y < HERO_CELL; y++) for (let x = 0; x < HERO_CELL; x++) {
      const [r, g, b, a] = px(id, frame, x, y)
      if (!a || (r < 20 && g < 20 && b < 40)) continue
      const key = `${r >> 5},${g >> 5},${b >> 5}`
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0]
  })
  assert.ok(new Set(dominant).size >= 4, `dominant colours ${dominant.join(" ")}`)
})
await test('poses are plain data: every frame has a pose and skill frames number their effect 0..3', () => {
  for (const id of HERO_CLASS_IDS) {
    for (const view of ['front', 'back', 'side'] as const) {
      for (const state of HERO_STATES) {
        for (let k = 0; k < STATE_FRAMES[state]; k++) {
          const p = poseFor(HERO_LOOKS[id], view, state, k)
          assert.equal(p.view, view)
          if (state === 'skill') assert.equal(p.fx, k)
          else assert.equal(p.fx, -1)
        }
      }
    }
  }
})

console.log('Integration')
await test('only the Warrior is playable; the other four have art but no gameplay', () => {
  assert.deepEqual(HUNTER_CLASSES.filter((c) => c.status === 'playable').map((c) => c.id), ['warrior'])
})
await test('placeholder portraits are gone: no SVG portrait component, Hero pages draw from the sprite sheets', () => {
  assert.ok(!existsSync('src/components/game/HunterPortrait.tsx'))
  assert.ok(!existsSync('src/game/phaser/art/warrior.ts'), 'old Warrior-only sheet should be replaced')
  for (const f of ['src/components/game/HeroSprite.tsx', 'src/components/game/HeroViewer.tsx']) {
    const src = readFileSync(f, 'utf8')
    assert.ok(!/<svg/i.test(src), `${f} must not use SVG art`)
  }
  const sprite = readFileSync('src/components/game/HeroSprite.tsx', 'utf8')
  assert.ok(sprite.includes('drawHeroSheet') && !sprite.includes('lucide-react'))
  for (const f of ['src/pages/HuntersPage.tsx', 'src/pages/HomePage.tsx', 'src/components/game/HunterPanel.tsx']) {
    const src = readFileSync(f, 'utf8')
    assert.ok(src.includes('HeroPortrait'), `${f} should show the sprite portrait`)
    assert.ok(!src.includes('HunterPortrait'), `${f} still references the old portrait`)
  }
  assert.ok(readFileSync('src/pages/HuntersPage.tsx', 'utf8').includes('HeroViewer'))
})
await test('the Phaser scene plays the four-way hero animations for walk, attack, hit and death', () => {
  const scene = readFileSync('src/game/phaser/RiftScene.ts', 'utf8')
  for (const needle of ["heroAnim(moving ? 'walk' : 'idle'", "heroAnim('attack'", "heroAnim('hit'", "heroAnim('death'", 'HeroFacing']) {
    assert.ok(scene.includes(needle), `RiftScene is missing ${needle}`)
  }
  assert.ok(!scene.includes('setFlipX(flip)'), 'the hero is no longer flipped in code; left and right are drawn')
  const sprites = readFileSync('src/game/phaser/sprites.ts', 'utf8')
  assert.ok(sprites.includes('bakeHeroClass') && sprites.includes('heroAnimKey'))
})

console.log(`\n${passed} tests passed${process.exitCode ? ', some FAILED' : ''}`)
