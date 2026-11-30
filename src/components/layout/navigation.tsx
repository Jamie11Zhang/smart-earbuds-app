import type { ReactNode } from 'react'

export interface NavItem {
  to: string
  label: string
  /** Short label for the compact bottom tab bar. */
  tabLabel: string
  icon: ReactNode
}

/** Minimal inline SVG icons keep the prototype dependency-free. */
const iconProps = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export const navItems: NavItem[] = [
  {
    to: '/',
    label: 'Home',
    tabLabel: 'Home',
    icon: (
      <svg {...iconProps} aria-hidden>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V21h14V9.5" />
      </svg>
    ),
  },
  {
    to: '/alerts',
    label: 'Alert Customisation',
    tabLabel: 'Alerts',
    icon: (
      <svg {...iconProps} aria-hidden>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.7 21a2 2 0 0 1-3.4 0" />
      </svg>
    ),
  },
  {
    to: '/contexts',
    label: 'Context Modes',
    tabLabel: 'Contexts',
    icon: (
      <svg {...iconProps} aria-hidden>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2m10-10 2-2" />
      </svg>
    ),
  },
  {
    // Route path stays /demo so existing links/bookmarks keep working.
    to: '/demo',
    label: 'Try Alerts',
    tabLabel: 'Try',
    icon: (
      <svg {...iconProps} aria-hidden>
        <path d="m7 4 13 8L7 20V4z" />
      </svg>
    ),
  },
]
