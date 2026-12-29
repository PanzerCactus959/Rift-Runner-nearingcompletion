import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/layout/Layout'
import HomePage from '@/pages/HomePage'
import OverviewPage from '@/pages/OverviewPage'
import HuntersPage from '@/pages/HuntersPage'
import WorldPage from '@/pages/WorldPage'
import SquadPage from '@/pages/SquadPage'
import InventoryPage from '@/pages/InventoryPage'
import PresalePage from '@/pages/PresalePage'
import RoadmapPage from '@/pages/RoadmapPage'
import FaqPage from '@/pages/FaqPage'

// The play page pulls in the game UI, so it loads on demand.
const PlayPage = lazy(() => import('@/pages/PlayPage'))

const Loading = () => <p className="grid min-h-[50vh] place-items-center font-pixel text-sm text-mist">Loading…</p>

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="overview" element={<OverviewPage />} />
          <Route
            path="play"
            element={
              <Suspense fallback={<Loading />}>
                <PlayPage />
              </Suspense>
            }
          />
          <Route path="world" element={<WorldPage />} />
          <Route path="hunters" element={<HuntersPage />} />
          <Route path="squad" element={<SquadPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="presale" element={<PresalePage />} />
          <Route path="roadmap" element={<RoadmapPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
