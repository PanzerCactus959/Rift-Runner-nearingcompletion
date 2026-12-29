import { useEffect } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Navbar, NAV_ITEMS } from './Navbar'
import { ItemPreviewProvider } from '@/components/ui/ItemPreview'
import { RiftMark } from './RiftMark'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function Footer() {
  return (
    <footer className="mt-24 border-t border-gold/10 bg-night">
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 md:grid-cols-[1.2fr_2fr] md:px-8">
        <div>
          <div className="flex items-center gap-3">
            <RiftMark size={24} />
            <span className="font-display font-bold tracking-[0.14em]">RIFT RUNNERS</span>
          </div>
          <p className="mt-3 max-w-[40ch] text-sm leading-relaxed text-mist">
            Phase 1 prototype. Gameplay runs locally in your browser. No contracts are deployed, no tokens are sold and no
            transactions are sent.
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <Link to={item.to} className="inline-block py-1 text-mist transition-colors hover:text-gold-soft">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}

export function Layout() {
  return (
    <ItemPreviewProvider>
      <div className="flex min-h-dvh flex-col bg-void">
        <ScrollToTop />
        <Navbar />
        <main className="flex-1">
          <Outlet />
        </main>
        <Footer />
      </div>
    </ItemPreviewProvider>
  )
}
