/** Logo mark: a split-open Rift under a moon. Pure SVG, no assets. */
export function RiftMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden>
      <rect x="2" y="2" width="28" height="28" rx="4" fill="#121828" stroke="#c9a45c" strokeOpacity="0.5" />
      <path d="M16 4 L19 13 L15 17 L20 22 L16 28 L13 21 L17 16 L12 11 Z" fill="#5b8bb8" />
      <path d="M16 4 L19 13 L15 17 L20 22 L16 28" stroke="#a8ecf7" strokeWidth="1" strokeLinejoin="round" />
      <circle cx="24" cy="8" r="2" fill="#e0c488" />
    </svg>
  )
}
