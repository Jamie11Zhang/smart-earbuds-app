import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppState } from '../state/AppContext'
import { getHapticPattern, scenarios, type Scenario } from '../state/defaults'
import { intensityProfile } from '../lib/intensity'
import { channelLabel, describeChannel, describeContextRule } from '../lib/describe'
import { resolveAlert, type ResolvedAlert } from '../lib/resolveAlert'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import { useDemoAudio } from '../lib/useDemoAudio'
import { Badge, Button, Card, CardHeader, SimulatedLabel } from '../components/ui'
import { HapticVisualizer } from '../components/HapticVisualizer'
import { PlayIcon, SpeakerIcon } from '../components/ui/Icon'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

interface RunResult {
  scenario: Scenario
  decidedContext: string
  headline: string
  detail: string
  resolved?: ResolvedAlert
}

export function DemoScreen() {
  const { state, dispatch } = useAppState()
  const { activeContext, contexts } = state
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
    // Context-change scenario: switch mode, then its rules apply.
    if (scenario.kind === 'context-change' && scenario.switchesTo) {
      dispatch({ type: 'SET_ACTIVE_CONTEXT', context: scenario.switchesTo })
      const target = contexts[scenario.switchesTo]
      setResult({
        scenario,
        decidedContext: target.label,
        headline: `Context changed to ${target.label}`,
        detail: `${target.label} mode now applies — ${describeContextRule(
          target,
        ).toLowerCase()}. Re-run another scenario to compare how it behaves here.`,
      })
      return
    }

    // Event scenario: resolve through the full settings hierarchy.
    const category = scenario.category!
    const resolved = resolveAlert(category, state, scenario.relevant ?? true)

    if (resolved.fires) {
      playResolved(resolved)
      setResult({
        scenario,
        decidedContext: mode.label,
        headline: resolved.critical ? 'Emergency alert' : 'Alert triggered',
        detail: `${describeChannel(resolved.prefs)} at ${intensityProfile[
          resolved.prefs.intensity
        ].label.toLowerCase()} prominence. ${resolved.reason}`,
        resolved,
      })
    } else {
      setResult({
        scenario,
        decidedContext: mode.label,
        headline: 'No alert',
        detail: resolved.reason,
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
        A controlled walkthrough for indoor testing. You trigger each scenario;
        the prototype resolves it through your settings and shows what happens.
        Nothing here detects the real world.
      </ScreenIntro>

      {/* Status strip */}
      <Card compact className="bg-ink-50">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-medium text-ink-800">Context: {mode.label}</p>
            <p className="mt-0.5 text-ink-500">{describeContextRule(mode)}</p>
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

      {/* Scenarios */}
      <div className="space-y-3">
        {scenarios.map((scenario) => (
          <ScenarioCard
            key={scenario.id}
            scenario={scenario}
            onRun={() => runScenario(scenario)}
            active={result?.scenario.id === scenario.id}
          />
        ))}
      </div>

      {/* Result */}
      {result && (
        <Card
          className={cn(
            result.resolved?.critical
              ? 'border-alert-400 bg-alert-400/10'
              : result.resolved?.fires
                ? 'border-brand-300 bg-brand-50'
                : 'border-ink-200',
          )}
        >
          <CardHeader
            title={result.headline}
            subtitle={`Scenario ${result.scenario.letter} — ${result.scenario.title}`}
            action={<SimulatedLabel text="Assumed decision" />}
          />
          <dl className="space-y-2 text-sm">
            <Row label="Context" value={result.decidedContext} />
            <Row label="Detected event" value={result.scenario.detectedEvent} />
            {result.resolved && (
              <Row
                label="Decision"
                value={result.resolved.fires ? 'Notify' : 'Do not notify'}
              />
            )}
            {result.resolved?.fires && (
              <Row label="Feedback" value={feedbackSummary(result.resolved)} />
            )}
          </dl>
          <p className="mt-3 text-sm text-ink-700">{result.detail}</p>

          {result.resolved?.fires && (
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
  onRun,
  active,
}: {
  scenario: Scenario
  onRun: () => void
  active: boolean
}) {
  const { tone, label } = scenarioBadge(scenario)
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
  if (scenario.category === 'emergency') return { tone: 'alert', label: 'Critical' }
  if (scenario.relevant === false) return { tone: 'neutral', label: 'Not relevant' }
  return { tone: 'brand', label: 'Routine event' }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-500">{label}</dt>
      <dd className="text-right font-medium text-ink-800">{value}</dd>
    </div>
  )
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
