import { NavLink } from 'react-router-dom'
import { cn } from '../../lib/cn'
import { navItems } from './navigation'

/** Persistent bottom tab bar for the four primary destinations. */
export function TabBar() {
  return (
    <nav
      aria-label="Primary"
      className="border-t border-ink-200 bg-white/95 backdrop-blur"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-around">
        {navItems.map((item) => (
          <li key={item.to} className="flex-1">
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors',
                  isActive ? 'text-brand-600' : 'text-ink-400 hover:text-ink-600',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cn(
                      'flex h-7 w-7 items-center justify-center',
                      isActive && 'text-brand-600',
                    )}
                  >
                    {item.icon}
                  </span>
                  <span>{item.tabLabel}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
