import { useEffect, useId, useRef, useState } from 'react'
import { useAppState } from '../state/AppContext'
import { routineCategories } from '../state/defaults'
import { inheritableChannelLabel } from '../lib/describe'
import type {
  ContextMode,
  ContextModeId,
  DuckingBehaviour,
  InheritableChannel,
} from '../types'
import {
  Badge,
  Button,
  Card,
  SegmentedControl,
  SimulatedLabel,
  Toggle,
} from '../components/ui'
import { ChevronIcon } from '../components/ui/Icon'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

const modeOrder: ContextModeId[] = ['walking', 'transit', 'stationary']

const channelOptions: { value: InheritableChannel; label: string }[] = [
  { value: 'inherit', label: 'Default' },
  { value: 'audio', label: 'Audio' },
  { value: 'haptic', label: 'Haptic' },
  { value: 'combined', label: 'Both' },
]

const duckingOptions: { value: DuckingBehaviour; label: string }[] = [
  { value: 'none', label: 'No change' },
  { value: 'reduce', label: 'Lower' },
  { value: 'pause', label: 'Pause' },
]

const duckingWord: Record<DuckingBehaviour, string> = {
  none: 'No change',
  reduce: 'Lower',
  pause: 'Pause',
}

// Short labels used only in the compact collapsed summary (full labels are
// shown in the expanded toggles). Keyed by routine category id.
const shortCueLabel: Record<string, string> = {
  cyclist: 'Cyclist',
  traffic: 'Traffic',
}

export function ContextsScreen() {
  const { state, dispatch } = useAppState()
  const { activeContext, contexts } = state

  // Only one profile card may be expanded at a time.
  const [openMode, setOpenMode] = useState<ContextModeId | null>(null)

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Choose how your earbuds behave in different situations. Each profile
        sets which routine cues alert and how. Switch modes yourself — the app
        does not detect your activity.
      </ScreenIntro>

      {/* 2. CURRENT MODE */}
      <Card>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink-900">Current mode</h2>
          <SimulatedLabel />
        </div>
        <SegmentedControl
          ariaLabel="Active context mode"
          options={modeOrder.map((id) => ({ value: id, label: contexts[id].label }))}
          value={activeContext}
          onChange={(context) => dispatch({ type: 'SET_ACTIVE_CONTEXT', context })}
        />
        <p className="mt-3 text-sm text-ink-500">
          {contexts[activeContext].purpose}
        </p>
      </Card>

      {/* 3. PROFILES (single-open accordion) */}
      <div>
        <h2 className="mb-2 px-1 text-sm font-semibold text-ink-700">Profiles</h2>
        <div className="space-y-3">
          {modeOrder.map((id) => (
            <ModeCard
              key={id}
              mode={contexts[id]}
              active={id === activeContext}
              expanded={openMode === id}
              onToggle={() => setOpenMode((cur) => (cur === id ? null : id))}
            />
          ))}
        </div>
      </div>

      {/* 5. AUTO-SWITCHING DEMO (collapsed) */}
      <AutoSwitchDemo activeContext={activeContext} />
    </div>
  )
}

/* ================================================================== */
/* Profile card — single-open accordion                               */
/* ================================================================== */

function ModeCard({
  mode,
  active,
  expanded,
  onToggle,
}: {
  mode: ContextMode
  active: boolean
  expanded: boolean
  onToggle: () => void
}) {
  const { dispatch } = useAppState()
  const panelId = useId()

  const enabledCues = routineCategories
    .filter((c) => mode.enabledCategories[c.id])
    .map((c) => shortCueLabel[c.id] ?? c.label)
  const cuesSummary =
    enabledCues.length > 0 ? enabledCues.join(', ') : 'Emergencies only'

  return (
    <PanelCard
      className={cn(active ? 'border-brand-300 ring-1 ring-brand-200' : undefined)}
    >
      {/* Accordion header with collapsed summary */}
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="text-sm font-semibold text-ink-900">{mode.label}</span>
            {active && <Badge tone="success">Active</Badge>}
          </span>
          <span className="mt-0.5 block text-xs text-ink-500">{mode.description}</span>
          {!expanded && (
            <span className="mt-2 block text-xs text-ink-500">
              Cues: {cuesSummary} · Feedback:{' '}
              {inheritableChannelLabel(mode.preferredChannel)} · Audio:{' '}
              {duckingWord[mode.ducking]}
            </span>
          )}
        </span>
        <span className="mt-0.5 text-ink-400">
          <ChevronIcon open={expanded} />
        </span>
      </button>

      {/* Expanded settings */}
      {expanded && (
        <div id={panelId} className="space-y-4 border-t border-ink-100 p-4">
          {/* A. Routine cues */}
          <div>
            <p className="mb-1 text-sm font-medium text-ink-800">Routine cues</p>
            <p className="mb-2 text-xs text-ink-500">
              Simulated sensor-clip cues this mode allows. Emergencies always
              alert.
            </p>
            <div className="space-y-2">
              {routineCategories.map((cat) => (
                <div key={cat.id} className="flex items-center justify-between gap-3">
                  <span className="text-sm text-ink-700">{cat.label}</span>
                  <Toggle
                    checked={mode.enabledCategories[cat.id] === true}
                    onChange={() =>
                      dispatch({
                        type: 'TOGGLE_MODE_CATEGORY',
                        context: mode.id,
                        category: cat.id,
                      })
                    }
                    label={`${cat.label} in ${mode.label} mode`}
                  />
                </div>
              ))}
              {/* Emergency — always on, not toggleable */}
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-ink-700">Emergency sounds</span>
                <Badge tone="alert">Always on</Badge>
              </div>
            </div>
          </div>

          {/* B. Preferred feedback */}
          <div>
            <p className="mb-2 text-sm font-medium text-ink-800">Preferred feedback</p>
            <SegmentedControl
              ariaLabel={`Preferred feedback in ${mode.label} mode`}
              options={channelOptions}
              value={mode.preferredChannel}
              onChange={(channel) =>
                dispatch({ type: 'SET_MODE_CHANNEL', context: mode.id, channel })
              }
            />
          </div>

          {/* C. Audio ducking */}
          <div>
            <p className="mb-2 text-sm font-medium text-ink-800">
              Your audio when an alert fires
            </p>
            <SegmentedControl
              ariaLabel={`Audio ducking in ${mode.label} mode`}
              options={duckingOptions}
              value={mode.ducking}
              onChange={(ducking) =>
                dispatch({ type: 'SET_MODE_DUCKING', context: mode.id, ducking })
              }
            />
            <p className="mt-2 text-xs text-ink-500">
              {mode.ducking === 'none' && 'Your music keeps playing at full volume.'}
              {mode.ducking === 'reduce' &&
                'Your music briefly lowers so the alert is clear.'}
              {mode.ducking === 'pause' && 'Your music briefly pauses for the alert.'}
            </p>
          </div>

          {/* D. Done */}
          <Button className="w-full" onClick={onToggle}>
            Done
          </Button>
        </div>
      )}
    </PanelCard>
  )
}

/* ================================================================== */
/* Auto-switching demo (collapsed accordion; logic preserved)          */
/* ================================================================== */

// Scripted sequence with the "assumed" reason shown to the user.
const autoSwitchScript: { context: ContextModeId; assumption: string }[] = [
  { context: 'walking', assumption: 'Assuming you have started walking.' },
  { context: 'transit', assumption: 'Assuming you have boarded a bus or train.' },
  {
    context: 'stationary',
    assumption: 'Assuming you have sat down and stopped moving.',
  },
]

function AutoSwitchDemo({ activeContext }: { activeContext: ContextModeId }) {
  const { dispatch } = useAppState()
  const [open, setOpen] = useState(false)
  // -1 means "not running"; 0..2 is the current step of the scripted sequence.
  const [step, setStep] = useState(-1)
  const script = autoSwitchScript
  const running = step >= 0 && step < script.length
  const panelId = useId()
  // Remember the mode selected before the demo, restored when it ends so the
  // demonstration never silently leaves the active mode changed.
  const restoreToRef = useRef<ContextModeId | null>(null)

  // The effect reacts to the current step: switch to that step's mode and
  // schedule the next. State changes originate from the timer (an external
  // system) or event handlers, not synchronously in the effect body.
  useEffect(() => {
    if (step < 0 || step >= script.length) return
    dispatch({ type: 'SET_ACTIVE_CONTEXT', context: script[step].context })
    const isLast = step === script.length - 1
    const timer = setTimeout(() => {
      if (isLast) {
        const restore = restoreToRef.current
        if (restore) dispatch({ type: 'SET_ACTIVE_CONTEXT', context: restore })
        restoreToRef.current = null
        setStep(-1)
      } else {
        setStep((s) => s + 1)
      }
    }, 2200)
    return () => clearTimeout(timer)
  }, [step, dispatch, script])

  function start() {
    restoreToRef.current = activeContext
    setStep(0)
  }

  function stop() {
    const restore = restoreToRef.current
    if (restore) dispatch({ type: 'SET_ACTIVE_CONTEXT', context: restore })
    restoreToRef.current = null
    setStep(-1)
  }

  const currentAssumption = running ? script[step].assumption : null

  return (
    <PanelCard className="border-dashed border-ink-300 bg-ink-50">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 p-4 text-left"
      >
        <span className="text-sm font-semibold text-ink-800">
          Auto-switching demo
        </span>
        <span className="flex items-center gap-2 text-ink-400">
          <SimulatedLabel />
          <ChevronIcon open={open} />
        </span>
      </button>

      {open && (
        <div id={panelId} className="border-t border-ink-200 p-4">
          <p className="text-sm text-ink-600">
            A scripted prototype demo, not real context detection. It steps
            through the three modes, then restores the mode you had selected.
          </p>

          <div className="mt-3 flex items-center gap-2">
            {script.map((s, i) => (
              <div
                key={s.context}
                className={cn(
                  'flex-1 rounded-pill px-2 py-1 text-center text-xs font-medium transition-colors',
                  running && i === step
                    ? 'bg-brand-500 text-white'
                    : activeContext === s.context
                      ? 'bg-brand-100 text-brand-700'
                      : 'bg-white text-ink-400',
                )}
              >
                {s.context.charAt(0).toUpperCase() + s.context.slice(1)}
              </div>
            ))}
          </div>

          {currentAssumption && (
            <p className="mt-3 rounded-card bg-white px-3 py-2 text-sm text-ink-700">
              <span className="font-medium text-ink-900">Assumed: </span>
              {currentAssumption}
            </p>
          )}

          <div className="mt-4">
            {!running ? (
              <Button size="sm" onClick={start}>
                Play demonstration
              </Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={stop}>
                Stop
              </Button>
            )}
          </div>
        </div>
      )}
    </PanelCard>
  )
}

/* ================================================================== */
/* Local card chrome without default padding (shared Card untouched)   */
/* ================================================================== */

function PanelCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-card border border-ink-200/70 bg-white shadow-sm',
        className,
      )}
    >
      {children}
    </div>
  )
}
