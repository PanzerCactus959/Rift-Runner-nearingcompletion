import { useMemo } from 'react'
import { createRng } from '@/game/systems/rng'

function pines(seed: number, count: number, baseY: number, minH: number, maxH: number, fill: string) {
  const rng = createRng(seed)
  const parts: string[] = []
  for (let i = 0; i < count; i++) {
    const x = (i / count) * 1600 + rng() * 40 - 20
    const h = minH + rng() * (maxH - minH)
    const w = h * 0.38
    // Three stacked triangles per pine.
    for (let t = 0; t < 3; t++) {
      const top = baseY - h + t * h * 0.22
      const bottom = baseY - h * (0.72 - t * 0.26)
      const half = w * (0.5 + t * 0.28)
      parts.push(`M${x.toFixed(1)} ${top.toFixed(1)} L${(x + half).toFixed(1)} ${bottom.toFixed(1)} L${(x - half).toFixed(1)} ${bottom.toFixed(1)} Z`)
    }
    parts.push(`M${(x - 3).toFixed(1)} ${baseY - 4} h6 v14 h-6 Z`)
  }
  return { d: parts.join(' '), fill }
}

/** Layered pine silhouettes under a moon, generated once. Pure SVG. */
export function ForestHero() {
  const layers = useMemo(
    () => [
      pines(11, 26, 560, 160, 260, '#0d1424'),
      pines(23, 30, 600, 190, 310, '#0a1019'),
      pines(37, 24, 660, 260, 420, '#070a12'),
    ],
    [],
  )
  return (
    <svg
      viewBox="0 0 1600 700"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
      role="img"
      aria-label="Moonlit pine forest silhouette"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0b1226" />
          <stop offset="0.6" stopColor="#14213a" />
          <stop offset="1" stopColor="#1d2c44" />
        </linearGradient>
        <radialGradient id="moon" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#e6e1d3" stopOpacity="0.9" />
          <stop offset="0.35" stopColor="#c9b88a" stopOpacity="0.25" />
          <stop offset="1" stopColor="#c9b88a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rift" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a8ecf7" stopOpacity="0" />
          <stop offset="0.5" stopColor="#7fd7e8" stopOpacity="0.9" />
          <stop offset="1" stopColor="#5b8bb8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1600" height="700" fill="url(#sky)" />
      <circle cx="1180" cy="170" r="260" fill="url(#moon)" />
      <circle cx="1180" cy="170" r="46" fill="#e6e1d3" />
      <circle cx="1166" cy="160" r="9" fill="#cfc9b8" />
      <circle cx="1196" cy="186" r="6" fill="#cfc9b8" />
      {/* The Rift: a vertical tear between the trees */}
      <path d="M470 120 L500 300 L470 380 L505 560 L482 640" stroke="url(#rift)" strokeWidth="5" fill="none" strokeLinejoin="round" />
      <path d="M470 120 L500 300 L470 380 L505 560 L482 640" stroke="#7fd7e8" strokeOpacity="0.25" strokeWidth="22" fill="none" strokeLinejoin="round" />
      {layers.map((layer) => (
        <path key={layer.fill} d={layer.d} fill={layer.fill} />
      ))}
      <rect y="560" width="1600" height="140" fill="#070a12" />
    </svg>
  )
}
