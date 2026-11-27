import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppState } from '../state/AppContext'
import { scenarios, type Scenario } from '../state/defaults'
import { intensityProfile } from '../lib/intensity'
import { meetsThreshold, priorityLabel } from '../lib/priority'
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
  /** The context label at the moment the decision was made. */
  decidedContext: string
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
    // Scenario C: the context changes, then that mode's rules take over.
    if (scenario.outcome === 'context-change' && scenario.switchesTo) {
      dispatch({ type: 'SET_ACTIVE_CONTEXT', context: scenario.switchesTo })
      const target = contexts[scenario.switchesTo]
      setResult({
        scenario,
        decidedContext: target.label,
        notified: false,
        headline: `Context changed to ${target.label}`,
        detail: `${target.label} mode now applies: ${describeContextRule(
          target,
        ).toLowerCase()}. Re-run Scenario A to compare how the same event is handled in this mode.`,
      })
      return
    }

    // The decision is computed from the ACTIVE mode's rules — not hard-coded —
    // so changing settings on the Contexts screen genuinely changes the result.
    const relevant = scenario.relevant
    const notificationsOn = mode.notificationsEnabled
    const clearsThreshold = meetsThreshold(scenario.priority, mode.minPriority)
    const notified = relevant && notificationsOn && clearsThreshold

    let detail: string
    if (!relevant) {
      detail =
        'Assumed not relevant to your walking path, so no notification is triggered. Your music keeps playing.'
    } else if (!notificationsOn) {
      detail = `${mode.label} mode has notifications switched off, so this event stays silent.`
    } else if (!clearsThreshold) {
      detail = `${mode.label} mode only alerts for ${priorityLabel[
        mode.minPriority
      ].toLowerCase()}-priority events and above. This event is ${priorityLabel[
        scenario.priority
      ].toLowerCase()} priority, so it is filtered out.`
    } else {
      const intensity = intensityProfile[alerts.intensity].label.toLowerCase()
      if (music.playing && audioEnabled) music.duck(1300)
      alertPlayback.preview(alerts)
      detail = `${describeChannel(alerts)} at ${intensity} intensity.${
        audioEnabled && music.playing
          ? ' The demo music briefly lowered so the alert is audible.'
          : ''
      }`
    }

    setResult({
      scenario,
      decidedContext: mode.label,
      notified,
      headline: notified ? 'Alert triggered' : 'No alert triggered',
      detail,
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
            result.notified ? 'border-brand-300 bg-brand-50' : 'border-ink-200',
          )}
        >
          <CardHeader
            title={result.headline}
            subtitle={`Scenario ${result.scenario.letter} — ${result.scenario.title}`}
            action={<SimulatedLabel text="Assumed decision" />}
          />
          <dl className="space-y-2 text-sm">
            <Row label="Context" value={result.decidedContext} />
            <Row
              label="Detected event"
              value={`${result.scenario.detectedEvent} (${priorityLabel[
                result.scenario.priority
              ].toLowerCase()} priority)`}
            />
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
  // Describes the nature of the scenario. The actual alert decision depends
  // on the active mode's rules and is shown in the result, not pre-judged here.
  const outcomeLabel =
    scenario.outcome === 'alert'
      ? 'Relevant event'
      : scenario.outcome === 'context-change'
        ? 'Mode change'
        : 'Not relevant'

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
