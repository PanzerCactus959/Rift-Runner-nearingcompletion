import { useMemo } from 'react'
import { seasonBannerUrl } from './seasonBanner'

export function SeasonBanner({ mapId, name }: { mapId: string; name: string }) {
  const url = useMemo(() => seasonBannerUrl(mapId), [mapId])
  return <img src={url} alt={`${name}: pixel-art view of the map and its monsters`} className="block h-auto w-full" style={{ imageRendering: 'pixelated' }} draggable={false} />
}
