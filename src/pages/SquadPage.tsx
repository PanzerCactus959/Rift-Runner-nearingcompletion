import { useState } from 'react'
import { Link } from 'react-router-dom'
import { DevHeroPanel } from '@/components/game/DevHeroPanel'
import { HeroCollection } from '@/components/game/HeroCollection'
import { HeroPowerPanel, SquadPowerPanel } from '@/components/game/PowerBreakdown'
import { NoticeBanner } from '@/components/game/NoticeBanner'
import { SquadFormation } from '@/components/game/SquadFormation'
import { Page, PageHeader } from '@/components/ui/Primitives'
import { findHero, leadHero } from '@/game/systems/heroes'
import { gameActions, useGameState } from '@/game/state/store'

export default function SquadPage() {
  const profile = useGameState((s) => s.profile)
  const [picked, setPicked] = useState<string | null>(null)
  const inspected = (picked && findHero(profile, picked) ? picked : null) ?? leadHero(profile).id

  return (
    <Page wide>
      <PageHeader eyebrow="Squad" title="Heroes and Squad Power">
        Build a squad of up to four Heroes. The lead fights in the Rift; the others add their support to it. Squad Power is the
        number that decides which Rifts you may enter later on, and it counts only the Heroes in your squad.
      </PageHeader>

      <NoticeBanner />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-4">
          <SquadFormation onInspect={setPicked} />
          <HeroCollection selectedId={inspected} onSelect={setPicked} />
        </div>
        <div className="space-y-4">
          <SquadPowerPanel />
          <HeroPowerPanel heroId={inspected} />
          <Link
            to="/inventory"
            onClick={() => gameActions.selectHero(inspected)}
            className="btn-ghost w-full"
          >
            Manage this Hero's gear
          </Link>
        </div>
      </div>

      <div className="mt-4">
        <DevHeroPanel />
      </div>
    </Page>
  )
}
