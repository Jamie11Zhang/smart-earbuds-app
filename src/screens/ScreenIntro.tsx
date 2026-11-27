import type { ReactNode } from 'react'

/** Small intro block reused at the top of each screen. */
export function ScreenIntro({ children }: { children: ReactNode }) {
  return <p className="mb-4 text-sm leading-relaxed text-ink-500">{children}</p>
}
