import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppState } from '../state/AppContext'
import { priorityLabel } from '../lib/priority'
import { channelLabel, describeContextRule } from '../lib/describe'
import type { ContextMode, ContextModeId, EventPriority } from '../types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  SegmentedControl,
  SimulatedLabel,
  Toggle,
} from '../components/ui'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

const modeOrder: ContextModeId[] = ['walking', 'transit', 'stationary']
const priorityOptions: { value: EventPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

export function ContextsScreen() {
  const { state, dispatch } = useAppState()
  const { activeContext, contexts, alerts } = state

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Each mode carries its own notification rules. You set <em>how</em> alerts
        feel on the{' '}
        <Link to="/alerts" className="font-medium text-brand-600 underline">
          Alerts
        </Link>{' '}
        screen; here you choose <em>when</em> each mode interrupts you.
      </ScreenIntro>

      {/* Manual mode switch */}
      <Card>
        <CardHeader
          title="Current mode"
          subtitle="Switch manually at any time."
          action={<SimulatedLabel />}
        />
        <SegmentedControl
          ariaLabel="Active context mode"
          options={modeOrder.map((id) => ({
            value: id,
            label: contexts[id].label,
          }))}
          value={activeContext}
          onChange={(context) => dispatch({ type: 'SET_ACTIVE_CONTEXT', context })}
        />
        <p className="mt-3 text-sm text-ink-500">
          {contexts[activeContext].description}
        </p>
        <div className="mt-2">
          <Badge tone="brand">Alert style: {channelLabel(alerts)}</Badge>
        </div>
      </Card>

      {/* Per-mode editable rules */}
      {modeOrder.map((id) => (
        <ModeCard
          key={id}
          mode={contexts[id]}
          active={id === activeContext}
          onToggleNotifications={() =>
            dispatch({ type: 'TOGGLE_CONTEXT_NOTIFICATIONS', context: id })
          }
          onSetMinPriority={(priority) =>
            dispatch({ type: 'SET_CONTEXT_MIN_PRIORITY', context: id, priority })
          }
        />
      ))}

      {/* Labelled simulated auto-switch demo */}
      <AutoSwitchDemo activeContext={activeContext} />
    </div>
  )
}

function ModeCard({
  mode,
  active,
  onToggleNotifications,
  onSetMinPriority,
}: {
  mode: ContextMode
  active: boolean
  onToggleNotifications: () => void
  onSetMinPriority: (priority: EventPriority) => void
}) {
  return (
    <Card className={cn(active && 'border-brand-300 ring-1 ring-brand-200')}>
      <CardHeader
        title={mode.label}
        subtitle={mode.description}
        action={active ? <Badge tone="success">Active</Badge> : undefined}
      />

      <div className="flex items-center justify-between border-t border-ink-100 pt-3">
        <div>
          <p className="text-sm font-medium text-ink-800">Notifications</p>
          <p className="text-xs text-ink-500">{describeContextRule(mode)}</p>
        </div>
        <Toggle
          checked={mode.notificationsEnabled}
          onChange={onToggleNotifications}
          label={`Notifications in ${mode.label} mode`}
        />
      </div>

      {mode.notificationsEnabled && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-medium text-ink-800">
            Only alert at or above
          </p>
          <SegmentedControl
            ariaLabel={`Minimum alert priority in ${mode.label} mode`}
            options={priorityOptions}
            value={mode.minPriority}
            onChange={onSetMinPriority}
          />
          <p className="mt-2 text-xs text-ink-500">
            Lower-priority events are kept silent in {mode.label} mode.
            Currently: {priorityLabel[mode.minPriority]} and above.
          </p>
        </div>
      )}
    </Card>
  )
}

/**
 * A clearly-labelled SIMULATED demonstration of automatic mode switching.
 * It steps through the three modes on a timer to illustrate the concept.
 * It does NOT use any sensor, location or activity recognition — the steps
 * are scripted, and the UI says so.
 */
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
  // -1 means "not running"; 0..2 is the current step of the scripted sequence.
  const [step, setStep] = useState(-1)
  const script = autoSwitchScript
  const running = step >= 0 && step < script.length
  // Remember the mode selected before the demo, so it can be restored when the
  // demonstration ends — it never silently leaves the active mode changed.
  const restoreToRef = useRef<ContextModeId | null>(null)

  // The effect reacts to the current step: switch to that step's mode and
  // schedule the next step. All state changes originate from the timer (an
  // external system) or event handlers, not synchronously in the effect body.
  useEffect(() => {
    if (step < 0 || step >= script.length) return
    dispatch({ type: 'SET_ACTIVE_CONTEXT', context: script[step].context })
    const isLast = step === script.length - 1
    const timer = setTimeout(() => {
      if (isLast) {
        // Sequence complete: restore the user's original mode and reset.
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
    <Card className="border-dashed border-ink-300 bg-ink-50">
      <CardHeader
        title="Auto-switching (demonstration)"
        subtitle="Illustrates how the concept would change modes for you."
        action={<SimulatedLabel />}
      />
      <p className="text-sm text-ink-600">
        A scripted walkthrough, not real detection. It steps through the three
        modes to show the idea, then restores the mode you had selected.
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

      <div className="mt-4 flex gap-2">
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
    </Card>
  )
}
