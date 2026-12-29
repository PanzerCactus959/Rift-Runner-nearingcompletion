import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ConnectKitButton } from 'connectkit'
import { Menu, Wallet, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { RiftMark } from './RiftMark'

export const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/overview', label: 'Overview' },
  { to: '/play', label: 'Play' },
  { to: '/world', label: 'World' },
  { to: '/hunters', label: 'Hunters' },
  { to: '/squad', label: 'Squad' },
  { to: '/inventory', label: 'Inventory' },
  { to: '/presale', label: 'Presale' },
  { to: '/roadmap', label: 'Roadmap' },
  { to: '/faq', label: 'FAQ' },
] as const

const linkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    'rounded-md px-3 py-2 font-display text-[13px] font-semibold uppercase tracking-[0.1em] transition-colors',
    isActive ? 'text-gold-soft' : 'text-mist hover:text-bone',
  )

function WalletButton() {
  return (
    <ConnectKitButton.Custom>
      {({ isConnected, isConnecting, show, truncatedAddress }) => (
        <button type="button" onClick={show} className="btn-ghost !min-h-[40px] !px-4 !text-xs">
          <Wallet size={15} aria-hidden />
          {isConnecting ? 'Connecting…' : isConnected ? truncatedAddress : 'Connect'}
        </button>
      )}
    </ConnectKitButton.Custom>
  )
}

export function Navbar() {
  const [open, setOpen] = useState(false)
  return (
    <header className="sticky top-0 z-40 border-b border-gold/10 bg-void/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-4 px-4 md:px-8">
        <Link to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <RiftMark />
          <span className="font-display text-lg font-bold tracking-[0.14em] text-bone">
            RIFT <span className="text-gold">RUNNERS</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={'end' in item ? item.end : undefined} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <WalletButton />
          <button
            type="button"
            className="btn-ghost !min-h-[40px] !px-3 lg:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-gold/10 bg-void px-4 py-3 lg:hidden" aria-label="Mobile">
          <ul className="grid grid-cols-2 gap-1">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={'end' in item ? item.end : undefined}
                  className={(s) => cn(linkClass(s), 'block min-h-[44px] leading-7')}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}
