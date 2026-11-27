import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppState } from '../state/AppContext'
import { scenarios, type Scenario } from '../state/defaults'
import { intensityProfile } from '../lib/intensity'
import { channelLabel, describeChannel, describeContextRule } from '../lib/describe'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import { useDemoAudio } from '../lib/useDemoAudio'
import { Badge, Button, Card, CardHeader, SimulatedLabel } from '../components/ui'
import { HapticVisualizer } from '../components/HapticVisualizer'
import { PlayIcon, SpeakerIcon } from '../components/ui/Icon'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

interface RunResult {
  scenario: Scenario
  notified: boolean
  headline: string
  detail: string
}

export function DemoScreen() {
  const { state, dispatch } = useAppState()
  const { alerts, activeContext, contexts } = state
  const mode = contexts[activeContext]
  const alertPlayback = useAlertPlayback()
  const music = useDemoAudio()
  const [result, setResult] = useState<RunResult | null>(null)

  const hapticEnabled = alerts.channel === 'haptic' || alerts.channel === 'combined'
  const audioEnabled = alerts.channel === 'audio' || alerts.channel === 'combined'

  function runScenario(scenario: Scenario) {
    // Scenario C changes the simulated context; others assume their context.
    if (scenario.outcome === 'context-change' && scenario.switchesTo) {
      dispatch({ type: 'SET_ACTIVE_CONTEXT', context: scenario.switchesTo })
      const target = contexts[scenario.switchesTo]
      setResult({
        scenario,
        notified: false,
        headline: `Context changed to ${target.label}`,
        detail: `${target.label} mode now applies: ${describeContextRule(
          target,
        ).toLowerCase()}. Try Scenario A again to compare how the same event is handled in a different mode.`,
      })
      return
    }

    if (scenario.outcome === 'ignored') {
      setResult({
        scenario,
        notified: false,
        headline: 'No alert triggered',
        detail: scenario.decisionNote,
      })
      return
    }

    // outcome === 'alert' — respect the user's channel/intensity choices.
    const intensity = intensityProfile[alerts.intensity].label.toLowerCase()
    if (music.playing && audioEnabled) music.duck(1300)
    alertPlayback.preview(alerts)
    setResult({
      scenario,
      notified: true,
      headline: 'Alert triggered',
      detail: `${describeChannel(alerts)} at ${intensity} intensity.${
        audioEnabled && music.playing
          ? ' The demo music briefly lowered so the alert is audible.'
          : ''
      }`,
    })
  }

  function reset() {
    music.stop()
    setResult(null)
    dispatch({ type: 'RESET_ALL' })
  }

  return (
    <div className="space-y-4">
      <ScreenIntro>
        A controlled walkthrough for indoor testing. You trigger each scenario;
        the prototype shows the simulated event, the assumed decision, and the
        resulting alert using your current settings. Nothing here detects the
        real world.
      </ScreenIntro>

      {/* Status strip: current context + alert style + music */}
      <Card compact className="bg-ink-50">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-medium text-ink-800">
              Context: {mode.label} · {channelLabel(alerts)}
            </p>
            <p className="mt-0.5 text-ink-500">{describeContextRule(mode)}</p>
          </div>
          <Link
            to="/alerts"
            className="shrink-0 rounded-pill border border-ink-200 bg-white px-3 py-1.5 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50"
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
            result.notified ? 'border-brand-300 bg-brand-50' : 'border-ink-200',
          )}
        >
          <CardHeader
            title={result.headline}
            subtitle={`Scenario ${result.scenario.letter} — ${result.scenario.title}`}
            action={<SimulatedLabel text="Assumed decision" />}
          />
          <dl className="space-y-2 text-sm">
            <Row label="Context" value={contexts[activeContext].label} />
            <Row label="Detected event" value={result.scenario.detectedEvent} />
            <Row
              label="Decision"
              value={result.notified ? 'Notify' : 'Do not notify'}
            />
          </dl>
          <p className="mt-3 text-sm text-ink-700">{result.detail}</p>

          {result.notified && (
            <div className="mt-4 flex items-center justify-between gap-4">
              {hapticEnabled && (
                <HapticVisualizer active={alertPlayback.hapticActive} size="sm" />
              )}
              <Button
                variant="secondary"
                size="sm"
                className="ml-auto"
                onClick={() => {
                  if (music.playing && audioEnabled) music.duck(1300)
                  alertPlayback.preview(alerts)
                }}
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
  const tone =
    scenario.outcome === 'alert'
      ? 'alert'
      : scenario.outcome === 'context-change'
        ? 'brand'
        : 'neutral'
  const outcomeLabel =
    scenario.outcome === 'alert'
      ? 'Triggers alert'
      : scenario.outcome === 'context-change'
        ? 'Changes mode'
        : 'No alert'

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
            <h2 className="text-base font-semibold text-ink-900">
              {scenario.title}
            </h2>
            <Badge tone={tone}>{outcomeLabel}</Badge>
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-500">{label}</dt>
      <dd className="text-right font-medium text-ink-800">{value}</dd>
    </div>
  )
}
