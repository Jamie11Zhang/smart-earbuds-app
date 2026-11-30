import { useId, useState } from 'react'
import { useAppState } from '../state/AppContext'
import { getHapticPattern, scenarios, type Scenario } from '../state/defaults'
import { channelLabel, describeContextRule } from '../lib/describe'
import { resolveAlert, type ResolvedAlert } from '../lib/resolveAlert'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import { useDemoAudio } from '../lib/useDemoAudio'
import { Badge, Button, Card, SegmentedControl, SimulatedLabel } from '../components/ui'
import { HapticVisualizer } from '../components/HapticVisualizer'
import {
  BicycleIcon,
  CarIcon,
  ChevronIcon,
  PlayIcon,
  SpeakerIcon,
  TrainIcon,
} from '../components/ui/Icon'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

const scenarioIcons: Record<Scenario['id'], () => React.ReactElement> = {
  cyclist: BicycleIcon,
  traffic: CarIcon,
  transit: TrainIcon,
}

/** One step of the compact pipeline shown in the result. */
interface PipelineStep {
  label: string
  value: string
  muted?: boolean
}

interface RunResult {
  scenarioId: Scenario['id']
  headline: string
  kind: 'alert' | 'none' | 'unavailable' | 'mode'
  steps: PipelineStep[]
  resolved?: ResolvedAlert
}

export function DemoScreen() {
  const { state, dispatch } = useAppState()
  const { activeContext, contexts, sensorClip } = state
  const mode = contexts[activeContext]
  const alertPlayback = useAlertPlayback()
  const music = useDemoAudio()

  const [selected, setSelected] = useState<Scenario['id']>('cyclist')
  const [result, setResult] = useState<RunResult | null>(null)

  const scenario = scenarios.find((s) => s.id === selected)!

  function playResolved(resolved: ResolvedAlert) {
    // Only an alert that actually fires affects the music — suppressed and
    // unavailable outcomes never duck or pause it.
    const audio = resolved.prefs.channel !== 'haptic'
    if (music.playing && audio) music.duck(resolved.ducking, 1300)
    alertPlayback.preview(resolved.prefs)
  }

  /** Run the selected scenario. `sensorDemo` forces the disconnected walkthrough. */
  function run(sensorDemo = false) {
    // Entering transit: simulate the context switch, then its profile applies.
    if (scenario.kind === 'context-change' && scenario.switchesTo) {
      dispatch({ type: 'SET_ACTIVE_CONTEXT', context: scenario.switchesTo })
      const target = contexts[scenario.switchesTo]
      setResult({
        scenarioId: scenario.id,
        kind: 'mode',
        headline: `Context changed to ${target.label}`,
        steps: [
          { label: 'Input', value: `${scenario.source} (simulated)` },
          { label: 'Decision', value: `${target.label} profile now applies` },
          { label: 'Behaviour', value: describeContextRule(target) },
        ],
      })
      return
    }

    // Approaching cyclist with the clip disconnected (or the explicit
    // disconnected demo): rear sensing is unavailable — no detection claimed.
    if (scenario.requiresSensor && (!sensorClip.connected || sensorDemo)) {
      setResult({
        scenarioId: scenario.id,
        kind: 'unavailable',
        headline: 'Rear sensing unavailable',
        steps: [
          { label: 'Input', value: `${sensorClip.deviceName} not connected` },
          { label: 'Decision', value: 'No rear-approach event assessed' },
          { label: 'Feedback', value: 'None', muted: true },
        ],
      })
      return
    }

    // Cyclist / traffic: resolve through the full settings hierarchy.
    const category = scenario.category!
    const resolved = resolveAlert(category, state, scenario.relevant ?? true)
    const inputValue = scenario.requiresSensor
      ? `${sensorClip.deviceName} (connected)`
      : `${scenario.source} (simulated)`

    if (resolved.fires) {
      playResolved(resolved)
      setResult({
        scenarioId: scenario.id,
        kind: 'alert',
        headline: resolved.critical ? 'Emergency alert' : 'Alert delivered',
        steps: [
          { label: 'Input', value: inputValue },
          { label: 'Decision', value: 'Notify' },
          { label: 'Feedback', value: feedbackSummary(resolved) },
          { label: 'Music', value: duckingWord(resolved.ducking) },
        ],
        resolved,
      })
    } else {
      setResult({
        scenarioId: scenario.id,
        kind: 'none',
        headline: 'No alert',
        steps: [
          { label: 'Input', value: inputValue },
          { label: 'Decision', value: 'Do not notify' },
          { label: 'Feedback', value: 'None — suppressed', muted: true },
        ],
        resolved,
      })
    }
  }

  function selectScenario(id: Scenario['id']) {
    setSelected(id)
    setResult(null) // result area only appears after running the selected one
  }

  /** Clears only the current scenario result. */
  function resetScenario() {
    setResult(null)
  }

  /** Restores the documented initial demonstration state (all defaults). */
  function resetSession() {
    music.stop()
    setResult(null)
    dispatch({ type: 'RESET_ALL' })
    setSelected('cyclist')
  }

  const showResult = result && result.scenarioId === selected

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <ScreenIntro>
            Experience how your earbuds respond in different situations.
          </ScreenIntro>
        </div>
        <SimulatedLabel />
      </div>

      {/* Compact status: context + sensor clip (managed on Home) */}
      <Card compact className="bg-ink-50">
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className="font-medium text-ink-800">{mode.label} mode</span>
          <span className="flex items-center gap-1.5 text-ink-500">
            <span
              aria-hidden
              className={cn(
                'h-2 w-2 rounded-pill',
                sensorClip.connected ? 'bg-emerald-500' : 'bg-ink-300',
              )}
            />
            {sensorClip.deviceName}:{' '}
            {sensorClip.connected ? 'connected' : 'not connected'}
          </span>
        </div>
      </Card>

      {/* Scenario selector — one scenario visible at a time */}
      <SegmentedControl
        ariaLabel="Choose a scenario"
        options={scenarios.map((s) => ({ value: s.id, label: s.title }))}
        value={selected}
        onChange={selectScenario}
      />

      {/* Active scenario card */}
      <ScenarioCard
        scenario={scenario}
        sensorConnected={sensorClip.connected}
        onRun={() => run(false)}
        onSensorDemo={() => run(true)}
      />

      {/* Result (only after running the selected scenario) */}
      {showResult && (
        <ResultCard
          result={result}
          hapticActive={alertPlayback.hapticActive}
          onReplay={() => result.resolved && playResolved(result.resolved)}
        />
      )}

      {/* Shared compact demo music player */}
      <Card compact>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-ink-500">
              <SpeakerIcon />
            </span>
            <div>
              <p className="text-sm font-medium text-ink-800">Demo music</p>
              <p className="text-xs text-ink-500">
                {music.playing
                  ? music.ducked
                    ? 'Lowered for an alert…'
                    : 'Playing'
                  : 'Stopped'}
              </p>
            </div>
            <SimulatedLabel text="Synth loop" />
          </div>
          <Button
            variant={music.playing ? 'secondary' : 'primary'}
            size="sm"
            onClick={() => (music.playing ? music.stop() : music.start())}
          >
            {music.playing ? 'Stop music' : 'Play music'}
          </Button>
        </div>
      </Card>

      {/* Researcher controls (collapsed) */}
      <ResearcherControls
        sensorConnected={sensorClip.connected}
        onResetScenario={resetScenario}
        onResetSession={resetSession}
      />
    </div>
  )
}

/* ================================================================== */
/* Active scenario card                                                */
/* ================================================================== */

function ScenarioCard({
  scenario,
  sensorConnected,
  onRun,
  onSensorDemo,
}: {
  scenario: Scenario
  sensorConnected: boolean
  onRun: () => void
  onSensorDemo: () => void
}) {
  const Icon = scenarioIcons[scenario.id]
  const { tone, label } = scenarioBadge(scenario)
  const sensorBlocked = scenario.requiresSensor && !sensorConnected

  return (
    <Card>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill bg-brand-100 text-brand-700"
        >
          <Icon />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink-900">
              {scenario.title}
            </h2>
            <Badge tone={tone}>{label}</Badge>
          </div>
          <p className="mt-1 text-sm text-ink-500">{scenario.situation}</p>

          {sensorBlocked ? (
            <>
              <p className="mt-3 rounded-card bg-alert-400/10 px-3 py-2 text-xs text-alert-600">
                Sensor clip not connected — rear sensing is unavailable. Connect
                it on Home to run this event.
              </p>
              <Button
                variant="secondary"
                className="mt-3 w-full"
                onClick={onSensorDemo}
              >
                Show disconnected state
              </Button>
            </>
          ) : (
            <Button className="mt-3 w-full" onClick={onRun}>
              <PlayIcon /> {runLabel(scenario)}
            </Button>
          )}
        </div>
      </div>
    </Card>
  )
}

function runLabel(scenario: Scenario): string {
  if (scenario.kind === 'context-change') return 'Simulate entering transit'
  if (scenario.requiresSensor) return 'Trigger rear-approach event'
  return 'Run scenario'
}

/* ================================================================== */
/* Result card — compact pipeline                                      */
/* ================================================================== */

function ResultCard({
  result,
  hapticActive,
  onReplay,
}: {
  result: RunResult
  hapticActive: boolean
  onReplay: () => void
}) {
  const showHaptic =
    result.kind === 'alert' &&
    result.resolved &&
    result.resolved.prefs.channel !== 'audio'

  return (
    <Card
      className={cn(
        result.resolved?.critical
          ? 'border-alert-400 bg-alert-400/10'
          : result.kind === 'alert'
            ? 'border-brand-300 bg-brand-50'
            : result.kind === 'unavailable'
              ? 'border-alert-400/60 bg-alert-400/5'
              : 'border-ink-200',
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-ink-900">{result.headline}</h3>
        <SimulatedLabel text="Simulated" />
      </div>

      <dl className="space-y-2">
        {result.steps.map((step) => (
          <div
            key={step.label}
            className={cn('flex gap-3 text-sm', step.muted && 'opacity-55')}
          >
            <dt className="w-20 shrink-0 text-ink-500">{step.label}</dt>
            <dd className="font-medium text-ink-800">{step.value}</dd>
          </div>
        ))}
      </dl>

      {result.kind === 'alert' && (
        <div className="mt-4 flex items-center justify-between gap-4">
          {showHaptic && <HapticVisualizer active={hapticActive} size="sm" />}
          <Button
            variant="secondary"
            size="sm"
            className="ml-auto"
            onClick={onReplay}
          >
            <PlayIcon /> Replay alert
          </Button>
        </div>
      )}
    </Card>
  )
}

/* ================================================================== */
/* Researcher controls (collapsed)                                     */
/* ================================================================== */

function ResearcherControls({
  sensorConnected,
  onResetScenario,
  onResetSession,
}: {
  sensorConnected: boolean
  onResetScenario: () => void
  onResetSession: () => void
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div className="overflow-hidden rounded-card border border-dashed border-ink-300 bg-ink-50">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 p-4 text-left"
      >
        <span className="text-sm font-semibold text-ink-800">
          Researcher controls
        </span>
        <span className="flex items-center gap-2 text-ink-400">
          <SimulatedLabel text="Prototype tools" />
          <ChevronIcon open={open} />
        </span>
      </button>

      {open && (
        <div id={panelId} className="space-y-3 border-t border-ink-200 p-4">
          <p className="text-xs text-ink-500">
            Sensor-clip connection is managed on the Home page
            {sensorConnected ? ' (currently connected).' : ' (currently not connected).'}{' '}
            The Approaching cyclist scenario offers a disconnected-state
            demonstration when the clip is off.
          </p>

          <div className="flex items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-medium text-ink-800">Reset scenario</p>
              <p className="text-xs text-ink-500">Clears only the current result.</p>
            </div>
            <Button variant="secondary" size="sm" onClick={onResetScenario}>
              Reset
            </Button>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-ink-200 pt-3">
            <div className="text-sm">
              <p className="font-medium text-ink-800">Reset participant session</p>
              <p className="text-xs text-ink-500">
                Restores the initial demo state and all default preferences.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={onResetSession}>
              Reset all
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

/* ================================================================== */
/* Helpers (preserved)                                                 */
/* ================================================================== */

function scenarioBadge(scenario: Scenario): {
  tone: 'alert' | 'brand' | 'neutral'
  label: string
} {
  if (scenario.kind === 'context-change') return { tone: 'brand', label: 'Mode change' }
  if (scenario.relevant === false) return { tone: 'neutral', label: 'Not relevant' }
  return { tone: 'brand', label: 'Rear-approach' }
}

function duckingWord(d: ResolvedAlert['ducking']): string {
  switch (d) {
    case 'pause':
      return 'Paused, then resumed'
    case 'reduce':
      return 'Lowered, then restored'
    default:
      return 'Unchanged'
  }
}

/** Feedback summary including the haptic pattern + side when haptic is used. */
function feedbackSummary(resolved: ResolvedAlert): string {
  const base = channelLabel(resolved.prefs)
  if (resolved.prefs.channel === 'audio') return base
  const pat = getHapticPattern(resolved.prefs.hapticPattern).label
  const side =
    resolved.prefs.hapticSide === 'both'
      ? 'both'
      : resolved.prefs.hapticSide === 'left'
        ? 'left'
        : 'right'
  return `${base} · ${pat} (${side})`
}
