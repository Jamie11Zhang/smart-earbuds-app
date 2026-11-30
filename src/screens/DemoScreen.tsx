import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppState } from '../state/AppContext'
import { getHapticPattern, scenarios, type Scenario } from '../state/defaults'
import { channelLabel, describeContextRule } from '../lib/describe'
import { resolveAlert, type ResolvedAlert } from '../lib/resolveAlert'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import { useDemoAudio } from '../lib/useDemoAudio'
import { Badge, Button, Card, CardHeader, SimulatedLabel } from '../components/ui'
import { HapticVisualizer } from '../components/HapticVisualizer'
import { PlayIcon, SpeakerIcon } from '../components/ui/Icon'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

/** One step of the compact pipeline shown in the result. */
interface PipelineStep {
  label: string
  value: string
  /** Muted when this step did not apply (e.g. no feedback when suppressed). */
  muted?: boolean
}

interface RunResult {
  scenario: Scenario
  headline: string
  /** 'alert' fires feedback, 'none' suppressed, 'unavailable' sensor off, 'mode' context change. */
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
  const [result, setResult] = useState<RunResult | null>(null)

  function playResolved(resolved: ResolvedAlert) {
    const audio = resolved.prefs.channel !== 'haptic'
    if (music.playing && audio) music.duck(resolved.ducking, 1300)
    alertPlayback.preview(resolved.prefs)
  }

  function runScenario(scenario: Scenario) {
    // D. Context-change scenario: switch mode, then its rules apply.
    if (scenario.kind === 'context-change' && scenario.switchesTo) {
      dispatch({ type: 'SET_ACTIVE_CONTEXT', context: scenario.switchesTo })
      const target = contexts[scenario.switchesTo]
      setResult({
        scenario,
        kind: 'mode',
        headline: `Context changed to ${target.label}`,
        steps: [
          { label: '1 · Event', value: scenario.detectedEvent },
          { label: '2 · Source', value: scenario.source },
          {
            label: '3 · Decision',
            value: `${target.label} profile now applies`,
          },
          {
            label: '4 · Behaviour',
            value: describeContextRule(target),
          },
          { label: '5 · Audio', value: `Ducking: ${target.ducking}` },
        ],
      })
      return
    }

    // C. Sensor-dependent scenario but the clip is simulated as disconnected:
    // rear-approach detection is unavailable — do NOT fire a detection alert.
    if (scenario.requiresSensor && !sensorClip.connected) {
      setResult({
        scenario,
        kind: 'unavailable',
        headline: 'Rear sensing unavailable',
        steps: [
          { label: '1 · Event', value: scenario.detectedEvent },
          {
            label: '2 · Source',
            value: `${sensorClip.deviceName} not connected`,
          },
          {
            label: '3 · Decision',
            value: 'Cannot assess a rear-approach event',
          },
          { label: '4 · Feedback', value: 'None', muted: true },
          { label: '5 · Audio', value: 'Unchanged', muted: true },
        ],
      })
      return
    }

    // A / B. Event scenario: resolve through the full settings hierarchy.
    const category = scenario.category!
    const resolved = resolveAlert(category, state, scenario.relevant ?? true)
    const sourceValue = scenario.requiresSensor
      ? `${sensorClip.deviceName} (connected)`
      : scenario.source

    if (resolved.fires) {
      playResolved(resolved)
      setResult({
        scenario,
        kind: 'alert',
        headline: resolved.critical ? 'Emergency alert' : 'Alert delivered',
        steps: [
          { label: '1 · Event', value: scenario.detectedEvent },
          { label: '2 · Source', value: sourceValue },
          { label: '3 · Decision', value: 'Notify' },
          { label: '4 · Feedback', value: feedbackSummary(resolved) },
          { label: '5 · Audio', value: duckingWord(resolved.ducking) },
        ],
        resolved,
      })
    } else {
      setResult({
        scenario,
        kind: 'none',
        headline: 'No alert',
        steps: [
          { label: '1 · Event', value: scenario.detectedEvent },
          { label: '2 · Source', value: sourceValue },
          { label: '3 · Decision', value: 'Do not notify' },
          { label: '4 · Feedback', value: 'None', muted: true },
          { label: '5 · Audio', value: 'Unchanged', muted: true },
        ],
        resolved,
      })
    }
  }

  function reset() {
    music.stop()
    setResult(null)
    dispatch({ type: 'RESET_ALL' })
  }

  const resultHaptic =
    result?.resolved?.fires && result.resolved.prefs.channel !== 'audio'

  return (
    <div className="space-y-4">
      <ScreenIntro>
        A researcher-controlled walkthrough. Every event, detection and decision
        here is a simulation — nothing is sensed in the real world.
      </ScreenIntro>

      {/* Researcher status strip: context + sensor clip + settings shortcut */}
      <Card compact className="bg-ink-50">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-medium text-ink-800">Context: {mode.label}</p>
            <p className="mt-0.5 flex items-center gap-1.5 text-ink-500">
              <span
                aria-hidden
                className={cn(
                  'h-2 w-2 rounded-pill',
                  sensorClip.connected ? 'bg-emerald-500' : 'bg-ink-300',
                )}
              />
              {sensorClip.deviceName}:{' '}
              {sensorClip.connected ? 'connected' : 'not connected'}
            </p>
          </div>
          <Link
            to="/alerts"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-pill border border-ink-200 bg-white px-4 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50"
          >
            Edit
          </Link>
        </div>
      </Card>

      {/* Demo music control */}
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

      {/* Scenario triggers (researcher controls) */}
      <div className="space-y-3">
        {scenarios.map((scenario) => (
          <ScenarioCard
            key={scenario.id}
            scenario={scenario}
            sensorConnected={sensorClip.connected}
            onRun={() => runScenario(scenario)}
            active={result?.scenario.id === scenario.id}
          />
        ))}
      </div>

      {/* Participant-facing result: the 5-step pipeline */}
      {result && (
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
          <CardHeader
            title={result.headline}
            subtitle={`Scenario ${result.scenario.letter} — ${result.scenario.title}`}
            action={<SimulatedLabel text="Simulated" />}
          />

          <ol className="space-y-2">
            {result.steps.map((step) => (
              <li
                key={step.label}
                className={cn(
                  'flex gap-3 text-sm',
                  step.muted && 'opacity-55',
                )}
              >
                <span className="w-24 shrink-0 text-ink-500">{step.label}</span>
                <span className="font-medium text-ink-800">{step.value}</span>
              </li>
            ))}
          </ol>

          {result.kind === 'unavailable' && (
            <p className="mt-3 rounded-card bg-white px-3 py-2 text-xs text-ink-600">
              Connect {result.scenario.requiresSensor ? 'the sensor clip' : 'the clip'} on
              the Home page to run rear-approach scenarios. Without it, the system
              does not assume a cyclist is present.
            </p>
          )}

          {result.kind === 'alert' && (
            <div className="mt-4 flex items-center justify-between gap-4">
              {resultHaptic && (
                <HapticVisualizer active={alertPlayback.hapticActive} size="sm" />
              )}
              <Button
                variant="secondary"
                size="sm"
                className="ml-auto"
                onClick={() => result.resolved && playResolved(result.resolved)}
              >
                <PlayIcon /> Replay alert
              </Button>
            </div>
          )}
        </Card>
      )}

      {/* Reset for usability testing */}
      <Card compact className="border-dashed border-ink-300">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-medium text-ink-800">Reset for next participant</p>
            <p className="text-xs text-ink-500">
              Clears the result, stops the music and restores all default
              settings.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={reset}>
            Reset
          </Button>
        </div>
      </Card>
    </div>
  )
}

function ScenarioCard({
  scenario,
  sensorConnected,
  onRun,
  active,
}: {
  scenario: Scenario
  sensorConnected: boolean
  onRun: () => void
  active: boolean
}) {
  const { tone, label } = scenarioBadge(scenario)
  const sensorBlocked = scenario.requiresSensor && !sensorConnected
  return (
    <Card>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-brand-100 text-sm font-semibold text-brand-700"
        >
          {scenario.letter}
        </span>
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-ink-900">
              {scenario.title}
            </h3>
            <Badge tone={tone}>{label}</Badge>
          </div>
          <p className="mt-1 text-sm text-ink-500">{scenario.situation}</p>
          {sensorBlocked && (
            <p className="mt-2 text-xs text-alert-600">
              Sensor clip not connected — rear sensing unavailable.
            </p>
          )}
          <Button
            className={cn('mt-3 w-full', active && 'ring-2 ring-brand-300')}
            onClick={onRun}
          >
            <PlayIcon /> Run scenario {scenario.letter}
          </Button>
        </div>
      </div>
    </Card>
  )
}

function scenarioBadge(scenario: Scenario): {
  tone: 'alert' | 'brand' | 'neutral'
  label: string
} {
  if (scenario.kind === 'context-change') return { tone: 'brand', label: 'Mode change' }
  if (scenario.id === 'sensor-off') return { tone: 'neutral', label: 'Sensor check' }
  if (scenario.relevant === false) return { tone: 'neutral', label: 'Not relevant' }
  return { tone: 'brand', label: 'Rear-approach' }
}

function duckingWord(d: ResolvedAlert['ducking']): string {
  switch (d) {
    case 'pause':
      return 'Music briefly paused, then restored'
    case 'reduce':
      return 'Music briefly lowered, then restored'
    default:
      return 'Music unchanged'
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
