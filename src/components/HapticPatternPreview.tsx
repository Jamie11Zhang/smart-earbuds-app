import { hapticPatterns, getHapticPattern } from '../state/defaults'
import { useHapticAnimation } from '../lib/useHapticAnimation'
import type { HapticPatternId, HapticSide } from '../types'
import { Button, SegmentedControl, SimulatedLabel } from './ui'
import { PlayIcon } from './ui/Icon'
import { cn } from '../lib/cn'

const sideOptions: { value: HapticSide; label: string }[] = [
  { value: 'left', label: 'Left' },
  { value: 'both', label: 'Both' },
  { value: 'right', label: 'Right' },
]

const patternOptions: { value: HapticPatternId; label: string }[] =
  hapticPatterns.map((p) => ({ value: p.id, label: p.label }))

/**
 * Interactive, data-driven haptic preview.
 *
 * Shows a left/right earbud diagram, lets the user pick a pattern and which
 * earbud(s) play, and animates the pattern's real timing on a Preview/Replay
 * button. A timing strip below the earbuds visualises the vibrate/pause
 * segments. Everything is on-screen only — it never drives real earbuds.
 */
export function HapticPatternPreview({
  pattern,
  side,
  onPatternChange,
  onSideChange,
  vibrationSupported,
  onVibrate,
}: {
  pattern: HapticPatternId
  side: HapticSide
  onPatternChange: (p: HapticPatternId) => void
  onSideChange: (s: HapticSide) => void
  /** Whether the optional experimental phone vibration is available. */
  vibrationSupported?: boolean
  /** Fire the optional experimental phone vibration (separate from the visual). */
  onVibrate?: () => void
}) {
  const anim = useHapticAnimation()
  const def = getHapticPattern(pattern)

  const leftActive = anim.active && side !== 'right'
  const rightActive = anim.active && side !== 'left'

  const sideWord =
    side === 'both' ? 'both earbuds' : side === 'left' ? 'the left earbud' : 'the right earbud'
  const tapCount = Math.ceil(def.pattern.length / 2)
  const description = `${def.label}: ${tapCount} ${
    tapCount === 1 ? 'tap' : 'taps'
  } on ${sideWord}.`

  function preview() {
    anim.play(def.pattern)
  }

  return (
    <div className="space-y-4">
      {/* Pattern selector */}
      <div>
        <p className="mb-2 text-sm font-medium text-ink-700">Pattern</p>
        <SegmentedControl
          ariaLabel="Haptic pattern"
          options={patternOptions}
          value={pattern}
          onChange={onPatternChange}
        />
        <p className="mt-2 text-xs text-ink-500">{def.description}</p>
      </div>

      {/* Earbud(s) selector */}
      <div>
        <p className="mb-2 text-sm font-medium text-ink-700">Earbuds</p>
        <SegmentedControl
          ariaLabel="Which earbuds vibrate"
          options={sideOptions}
          value={side}
          onChange={onSideChange}
        />
      </div>

      {/* Earbud diagram */}
      <div
        className="rounded-card border border-ink-200 bg-ink-50 p-4"
        role="img"
        aria-label={description}
      >
        <div className="flex items-end justify-center gap-10">
          <Earbud label="L" active={leftActive} dimmed={side === 'right'} />
          <Earbud label="R" active={rightActive} dimmed={side === 'left'} />
        </div>

        {/* Timing strip */}
        <div className="mt-5">
          <p className="mb-1.5 text-center text-[11px] font-medium tracking-wide text-ink-400 uppercase">
            Timing
          </p>
          <TimingStrip pattern={def.pattern} playing={anim.playing} />
        </div>

        {/* Accessible live description + simulated label */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <SimulatedLabel text="On-screen only" />
          <p className="sr-only" aria-live="polite">
            {anim.playing ? `Playing ${description}` : description}
          </p>
        </div>
      </div>

      {/* Note: explicitly not real earbud haptics */}
      <p className="text-xs text-ink-500">
        This is a visual representation of the rhythm and position only. It is
        not the same as real earbud haptic feedback, and the app does not
        vibrate connected earbuds.
      </p>

      {/* Preview / replay */}
      <Button
        className="w-full"
        onClick={preview}
        aria-label={`${anim.playing ? 'Replaying' : 'Preview'} ${description}`}
      >
        <PlayIcon />
        {anim.playing ? 'Playing…' : 'Preview pattern'}
      </Button>

      {/* Optional experimental phone vibration */}
      {onVibrate && (
        <div className="flex items-center justify-between gap-3 rounded-card border border-dashed border-ink-300 p-3">
          <div>
            <p className="text-sm font-medium text-ink-800">
              Phone vibration
              <span className="ml-1 text-xs font-normal text-ink-400">
                (experimental)
              </span>
            </p>
            <p className="text-xs text-ink-500">
              {vibrationSupported
                ? 'Optionally buzz this phone as an extra demonstration.'
                : 'Not available on this device.'}
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={!vibrationSupported}
            onClick={onVibrate}
          >
            Buzz phone
          </Button>
        </div>
      )}
    </div>
  )
}

/** A single stylised earbud that lights up and ripples when active. */
function Earbud({
  label,
  active,
  dimmed,
}: {
  label: string
  active: boolean
  dimmed: boolean
}) {
  return (
    <div className={cn('flex flex-col items-center gap-2', dimmed && 'opacity-30')}>
      <div className="relative flex h-16 w-12 items-center justify-center">
        {/* Ripple while active */}
        <span
          aria-hidden
          className={cn(
            'absolute inset-0 rounded-[40%] bg-brand-400/40',
            active ? 'animate-ping' : 'opacity-0',
          )}
        />
        {/* Earbud body: a rounded capsule with a stem */}
        <svg
          aria-hidden
          viewBox="0 0 48 64"
          className={cn(
            'relative h-16 w-12 transition-colors duration-100',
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
          'flex h-6 w-6 items-center justify-center rounded-pill text-xs font-semibold transition-colors',
          active ? 'bg-brand-500 text-white' : 'bg-ink-200 text-ink-600',
        )}
      >
        {label}
      </span>
    </div>
  )
}

/**
 * A simple proportional timing strip: brand-coloured blocks for vibrate
 * segments, gaps for pauses. Driven by the same pattern data as the animation.
 */
function TimingStrip({ pattern, playing }: { pattern: number[]; playing: boolean }) {
  const total = pattern.reduce((sum, ms) => sum + ms, 0)
  return (
    <div
      className="flex h-6 w-full items-stretch overflow-hidden rounded-pill bg-white ring-1 ring-ink-200"
      aria-hidden
    >
      {pattern.map((ms, i) => {
        const on = i % 2 === 0
        const widthPct = (ms / total) * 100
        return (
          <div
            key={i}
            style={{ width: `${widthPct}%` }}
            className={cn(
              'transition-opacity',
              on ? (playing ? 'bg-brand-500' : 'bg-brand-400') : 'bg-transparent',
            )}
          />
        )
      })}
    </div>
  )
}
