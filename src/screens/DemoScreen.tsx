import { useEffect, useRef, useState } from 'react'
import { useAppState } from '../state/AppContext'
import {
  getAudioCue,
  getHapticPattern,
  scenarios,
  type Scenario,
} from '../state/defaults'
import { channelLabel, describeContextRule } from '../lib/describe'
import { resolveAlert, type ResolvedAlert } from '../lib/resolveAlert'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import { useDemoAudio } from '../lib/useDemoAudio'
import { Badge, Button, Card, SegmentedControl, SimulatedLabel } from '../components/ui'
import { HapticPlayback } from '../components/HapticPlayback'
import {
  BicycleIcon,
  CarIcon,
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

/** One step of the compact result summary. */
interface ResultStep {
  label: string
  value: string
  muted?: boolean
}

interface PreviewResult {
  scenarioId: Scenario['id']
  headline: string
  kind: 'alert' | 'none' | 'mode'
  steps: ResultStep[]
  resolved?: ResolvedAlert
}

export function DemoScreen() {
  const { state, dispatch } = useAppState()
  const { activeContext, contexts, sensorClip } = state
  const mode = contexts[activeContext]
  const alertPlayback = useAlertPlayback()
  const music = useDemoAudio()

  const [selected, setSelected] = useState<Scenario['id']>('cyclist')
  const [result, setResult] = useState<PreviewResult | null>(null)
  // Bumped on every preview so the haptic animation replays in step.
  const [playKey, setPlayKey] = useState(0)

  // For the Entering transit preview: restore the user's mode shortly after.
  const restoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current)
    },
    [],
  )

  const scenario = scenarios.find((s) => s.id === selected)!

  function playResolved(resolved: ResolvedAlert) {
    // Only a delivered alert affects the music — suppressed previews never duck.
    const audio = resolved.prefs.channel !== 'haptic'
    if (music.playing && audio) music.duck(resolved.ducking, 1300)
    alertPlayback.preview(resolved.prefs)
  }

  function preview() {
    setPlayKey((k) => k + 1)
    // Entering transit: show the Transit profile, then restore the prior mode.
    if (scenario.kind === 'context-change' && scenario.switchesTo) {
      const previous = activeContext
      const target = contexts[scenario.switchesTo]
      dispatch({ type: 'SET_ACTIVE_CONTEXT', context: scenario.switchesTo })
      setResult({
        scenarioId: scenario.id,
        kind: 'mode',
        headline: `Switched to ${target.label}`,
        steps: [
          { label: 'Event', value: 'Entering transit (simulated)' },
          { label: 'Profile', value: `${target.label} now active` },
          { label: 'Behaviour', value: describeContextRule(target) },
        ],
      })
      // Restore the previously active mode after the demonstration.
      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current)
      restoreTimerRef.current = setTimeout(() => {
        dispatch({ type: 'SET_ACTIVE_CONTEXT', context: previous })
      }, 2600)
      return
    }

    // Cyclist / traffic: a scripted preview that works regardless of the clip.
    // The sensor clip only affects live monitoring (noted below) — not this
    // preview, which uses a simulated event.
    const category = scenario.category!
    const resolved = resolveAlert(category, state, scenario.relevant ?? true)

    if (resolved.fires) {
      playResolved(resolved)
      setResult({
        scenarioId: scenario.id,
        kind: 'alert',
        headline: resolved.critical ? 'Emergency alert' : 'Alert plays',
        steps: [
          { label: 'Event', value: `${scenario.detectedEvent} (simulated)` },
          { label: 'Feedback', value: feedbackSummary(resolved) },
          { label: 'Music', value: duckingWord(resolved.ducking) },
        ],
        resolved,
      })
    } else {
      setResult({
        scenarioId: scenario.id,
        kind: 'none',
        headline: 'Stays quiet',
        steps: [
          { label: 'Event', value: `${scenario.detectedEvent} (simulated)` },
          {
            label: 'Why',
            value:
              scenario.relevant === false
                ? 'Not relevant to your path'
                : `Muted in ${mode.label} mode`,
          },
          { label: 'Feedback', value: 'None', muted: true },
        ],
        resolved,
      })
    }
  }

  function selectScenario(id: Scenario['id']) {
    setSelected(id)
    setResult(null)
  }

  const showResult = result && result.scenarioId === selected

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <ScreenIntro>
          Preview how your earbuds respond to different situations.
        </ScreenIntro>
        <SimulatedLabel />
      </div>

      {/* Scenario selector — one at a time */}
      <SegmentedControl
        ariaLabel="Choose a situation to preview"
        options={scenarios.map((s) => ({ value: s.id, label: s.title }))}
        value={selected}
        onChange={selectScenario}
      />

      {/* Active scenario card */}
      <ScenarioCard
        scenario={scenario}
        sensorConnected={sensorClip.connected}
        onPreview={preview}
      />

      {/* Result (only after previewing the selected scenario) */}
      {showResult && (
        <>
          <ResultCard result={result} playKey={playKey} onReplay={preview} />
          <PreviewSummary result={result} />
        </>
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

      {/* Concise transparency note */}
      <p className="px-1 text-center text-xs text-ink-400">
        This is an interactive preview. Events and device feedback are simulated.
      </p>
    </div>
  )
}

/* ================================================================== */
/* Active scenario card                                                */
/* ================================================================== */

function ScenarioCard({
  scenario,
  sensorConnected,
  onPreview,
}: {
  scenario: Scenario
  sensorConnected: boolean
  onPreview: () => void
}) {
  const Icon = scenarioIcons[scenario.id]
  const { tone, label } = scenarioBadge(scenario)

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
          <p className="mt-1 text-sm text-ink-500">{scenario.consumerBlurb}</p>

          <Button className="mt-3 w-full" onClick={onPreview}>
            <PlayIcon /> {previewLabel(scenario)}
          </Button>

          {/* Unobtrusive clip note: affects live monitoring only, not preview. */}
          {scenario.requiresSensor && !sensorConnected && (
            <p className="mt-2 text-xs text-ink-400">
              Live rear monitoring needs the sensor clip (connect it on Home).
              This preview still works.
            </p>
          )}
        </div>
      </div>
    </Card>
  )
}

function previewLabel(scenario: Scenario): string {
  if (scenario.kind === 'context-change') return 'Preview transit mode'
  return 'Preview alert'
}

/* ================================================================== */
/* Result card — compact, friendly                                     */
/* ================================================================== */

function ResultCard({
  result,
  playKey,
  onReplay,
}: {
  result: PreviewResult
  playKey: number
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
            : 'border-ink-200',
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-semibold text-ink-900">{result.headline}</h3>
        <SimulatedLabel text="Preview" />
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

      <div className="mt-4 flex items-center justify-between gap-4">
        {showHaptic && result.resolved && (
          <HapticPlayback
            pattern={result.resolved.prefs.hapticPattern}
            side={result.resolved.prefs.hapticSide}
            playKey={playKey}
          />
        )}
        <Button
          variant="secondary"
          size="sm"
          className="ml-auto"
          onClick={onReplay}
        >
          <PlayIcon /> Try again
        </Button>
      </div>
    </Card>
  )
}

/* ================================================================== */
/* Alert Preview Summary — reuses the SAME resolved settings           */
/* ================================================================== */

function PreviewSummary({ result }: { result: PreviewResult }) {
  const scenario = scenarios.find((s) => s.id === result.scenarioId)!
  const r = result.resolved

  // Context-change scenario: summarise the mode change, not a hazard alert.
  if (result.kind === 'mode') {
    return (
      <SummaryCard
        rows={[
          ['Scenario', scenario.title],
          ['Context', result.headline.replace('Switched to ', '')],
          ['Notifications', result.steps.find((s) => s.label === 'Behaviour')?.value ?? '—'],
          ['Result', 'Context changed (simulated)'],
        ]}
      />
    )
  }

  // Suppressed: no output; show the reason — never fake audio/haptic.
  if (!r || !r.fires) {
    const why =
      result.steps.find((s) => s.label === 'Why')?.value ??
      r?.reason ??
      'No alert'
    return (
      <SummaryCard
        rows={[
          ['Scenario', scenario.title],
          ['Result', 'No alert'],
          ['Reason', why],
        ]}
      />
    )
  }

  // Delivered alert: read the exact resolved prefs that drove playback.
  const audioOn = r.prefs.channel !== 'haptic'
  const hapticOn = r.prefs.channel !== 'audio'
  const audioValue = audioOn ? getAudioCue(r.prefs.audioCue).label : 'Off'
  const hapticValue = hapticOn
    ? `${getHapticPattern(r.prefs.hapticPattern).label} · ${sideLabel(r.prefs.hapticSide)}`
    : 'Off'

  return (
    <SummaryCard
      rows={[
        ['Scenario', scenario.title],
        ['Audio cue', audioValue],
        ['Haptic feedback', hapticValue],
        ['Music behaviour', duckingLabel(r.ducking)],
        ['Result', 'Alert delivered (simulated)'],
      ]}
    />
  )
}

function SummaryCard({ rows }: { rows: [string, string][] }) {
  return (
    <Card compact>
      <h3 className="mb-2 text-sm font-semibold text-ink-900">Preview summary</h3>
      <dl className="space-y-1.5">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-3 text-sm">
            <dt className="w-28 shrink-0 text-ink-500">{k}</dt>
            <dd className="font-medium text-ink-800">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-ink-400">
        Interactive preview — sensing and haptic output are simulated.
      </p>
    </Card>
  )
}

function sideLabel(side: ResolvedAlert['prefs']['hapticSide']): string {
  switch (side) {
    case 'left':
      return 'Left earbud'
    case 'right':
      return 'Right earbud'
    default:
      return 'Both earbuds'
  }
}

function duckingLabel(d: ResolvedAlert['ducking']): string {
  switch (d) {
    case 'pause':
      return 'Pause'
    case 'reduce':
      return 'Lower'
    default:
      return 'No change'
  }
}

/* ================================================================== */
/* Helpers                                                             */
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
