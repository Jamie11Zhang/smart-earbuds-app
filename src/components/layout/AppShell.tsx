import { Outlet, useLocation } from 'react-router-dom'
import { navItems } from './navigation'
import { TabBar } from './TabBar'
import { Badge } from '../ui'

/**
 * Mobile-first frame: a centred column (max-width) with a header, a
 * scrollable routed content area, and a persistent bottom tab bar.
 */
export function AppShell() {
  const location = useLocation()
  const current = navItems.find((item) =>
    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to),
  )

  return (
    <div className="flex min-h-dvh justify-center bg-ink-200/50">
      <div className="flex min-h-dvh w-full max-w-md flex-col bg-ink-100 shadow-xl">
        {/* Header */}
        <header
          className="sticky top-0 z-10 border-b border-ink-200 bg-ink-50/90 px-5 pt-4 pb-3 backdrop-blur"
          style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium tracking-wide text-ink-400 uppercase">
                Aware Buds
              </p>
              <h1 className="text-lg font-semibold text-ink-900">
                {current?.label ?? 'Companion'}
              </h1>
            </div>
            <Badge tone="neutral">Prototype</Badge>
          </div>
        </header>

        {/* Routed content */}
        <main className="flex-1 overflow-y-auto px-5 py-5">
          <Outlet />
        </main>

        {/* Bottom navigation */}
        <TabBar />
      </div>
    </div>
  )
}
