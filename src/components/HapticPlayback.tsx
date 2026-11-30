import { useEffect } from 'react'
import { getHapticPattern } from '../state/defaults'
import { useHapticAnimation } from '../lib/useHapticAnimation'
import type { HapticPatternId, HapticSide } from '../types'
import { SimulatedLabel } from './ui'
import { cn } from '../lib/cn'

/**
 * Compact, pattern-driven haptic animation for a RESOLVED alert.
 *
 * Unlike HapticVisualizer (a single on/off pulse), this steps through the
 * pattern's [vibrate, pause, ...] timing via the shared useHapticAnimation
 * hook, so Single/Double/Triple tap show one/two/three discrete pulses, and
 * the left/right earbud lights according to `side`. Purely visual — it is a
 * simulation of earbud haptics, not real vibration.
 *
 * It (re)plays whenever `playKey` changes, so the Try Alerts result and its
 * "Try again" action stay in sync with each preview trigger.
 */
export function HapticPlayback({
  pattern,
  side,
  playKey,
}: {
  pattern: HapticPatternId
  side: HapticSide
  /** Changing this value triggers a fresh play of the animation. */
  playKey: number
}) {
  const anim = useHapticAnimation()
  const def = getHapticPattern(pattern)
  const { play } = anim

  // Replay the animation each time playKey changes (initial mount + Try again),
  // or if the resolved pattern changes. Reads the pattern for the current
  // render, so no ref is written during render.
  useEffect(() => {
    play(getHapticPattern(pattern).pattern)
  }, [playKey, pattern, play])

  const leftActive = anim.active && side !== 'right'
  const rightActive = anim.active && side !== 'left'

  const sideWord =
    side === 'both' ? 'both earbuds' : side === 'left' ? 'the left earbud' : 'the right earbud'
  const taps = Math.ceil(def.pattern.length / 2)
  const label = `${def.label}: ${taps} ${taps === 1 ? 'pulse' : 'pulses'} on ${sideWord}`

  return (
    <div
      className="flex flex-col items-center gap-2"
      role="img"
      aria-label={label}
    >
      <div className="flex items-end gap-5">
        <Bud label="L" active={leftActive} dimmed={side === 'right'} />
        <Bud label="R" active={rightActive} dimmed={side === 'left'} />
      </div>
      <SimulatedLabel text="Simulated vibration" />
    </div>
  )
}

function Bud({
  label,
  active,
  dimmed,
}: {
  label: string
  active: boolean
  dimmed: boolean
}) {
  return (
    <div className={cn('flex flex-col items-center gap-1', dimmed && 'opacity-30')}>
      <div className="relative flex h-9 w-7 items-center justify-center">
        <span
          aria-hidden
          className={cn(
            'absolute inset-0 rounded-[40%] bg-brand-400/40',
            active ? 'animate-ping' : 'opacity-0',
          )}
        />
        <svg
          aria-hidden
          viewBox="0 0 48 64"
          className={cn(
            'relative h-9 w-7 transition-colors duration-75',
            active ? 'text-brand-500' : 'text-ink-300',
          )}
          fill="currentColor"
        >
          <ellipse cx="24" cy="20" rx="16" ry="18" />
          <rect x="18" y="30" width="12" height="28" rx="6" />
        </svg>
      </div>
      <span
        className={cn(
          'flex h-5 w-5 items-center justify-center rounded-pill text-[11px] font-semibold transition-colors',
          active ? 'bg-brand-500 text-white' : 'bg-ink-200 text-ink-600',
        )}
      >
        {label}
      </span>
    </div>
  )
}
