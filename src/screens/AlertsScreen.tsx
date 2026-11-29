import { useState } from 'react'
import { useAppState } from '../state/AppContext'
import {
  audioCues,
  eventCategories,
  hapticPatterns,
} from '../state/defaults'
import { intensityOrder, intensityProfile } from '../lib/intensity'
import { channelLabel } from '../lib/describe'
import { overrideIsActive } from '../lib/resolveAlert'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import type {
  AlertChannel,
  AlertIntensity,
  AlertPreferences,
  AudioCueId,
  EventCategoryId,
  EventOverride,
  HapticPatternId,
} from '../types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  SegmentedControl,
  SimulatedLabel,
  Slider,
} from '../components/ui'
import { CheckIcon, PlayIcon } from '../components/ui/Icon'
import { HapticVisualizer } from '../components/HapticVisualizer'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

const channelOptions: { value: AlertChannel; label: string }[] = [
  { value: 'audio', label: 'Audio' },
  { value: 'haptic', label: 'Haptic' },
  { value: 'combined', label: 'Both' },
]

export function AlertsScreen() {
  const { state, dispatch } = useAppState()
  const { alerts, overrides } = state
  const playback = useAlertPlayback()

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Set a default that applies to every alert, then optionally customise
        specific event types. More specific settings win — see “How settings
        combine” at the bottom.
      </ScreenIntro>

      {/* A. DEFAULT PREFERENCE */}
      <Card>
        <CardHeader
          title="Default feedback"
          subtitle="The fallback for any event you haven't customised."
          action={<Badge tone="brand">{channelLabel(alerts)}</Badge>}
        />
        <AlertEditor
          value={alerts}
          onChannel={(channel) => dispatch({ type: 'SET_ALERT_CHANNEL', channel })}
          onCue={(cue) => dispatch({ type: 'SET_AUDIO_CUE', cue })}
          onPattern={(pattern) =>
            dispatch({ type: 'SET_HAPTIC_PATTERN', pattern })
          }
          onIntensity={(intensity) =>
            dispatch({ type: 'SET_ALERT_INTENSITY', intensity })
          }
          onPreview={(channel) => playback.preview(alerts, channel)}
          hapticActive={playback.hapticActive}
          vibrationSupported={playback.vibrationSupported}
        />
        <div className="mt-4">
          <Slider
            label="Audio volume"
            valueLabel={`${alerts.volume}%`}
            value={alerts.volume}
            onChange={(volume) => dispatch({ type: 'SET_VOLUME', volume })}
          />
        </div>
      </Card>

      {/* B. EVENT-SPECIFIC OVERRIDES */}
      <div>
        <h2 className="mb-2 px-1 text-sm font-semibold text-ink-700">
          Event-specific feedback
        </h2>
        <p className="mb-3 px-1 text-xs text-ink-500">
          Optional. Leave any category on “Use default” to keep things simple.
        </p>
        <div className="space-y-3">
          {eventCategories.map((cat) => (
            <EventOverrideCard
              key={cat.id}
              categoryId={cat.id}
              label={cat.label}
              description={cat.description}
              critical={cat.critical}
              override={overrides[cat.id]}
              fallback={alerts}
              playback={playback}
            />
          ))}
        </div>
      </div>

      {/* D. HIERARCHY EXPLAINER */}
      <HierarchyNote />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Reusable editor used by both the default section and each override  */
/* ------------------------------------------------------------------ */

type Playback = ReturnType<typeof useAlertPlayback>

function AlertEditor({
  value,
  onChannel,
  onCue,
  onPattern,
  onIntensity,
  onPreview,
  hapticActive,
  vibrationSupported,
}: {
  value: AlertPreferences
  onChannel: (c: AlertChannel) => void
  onCue: (c: AudioCueId) => void
  onPattern: (p: HapticPatternId) => void
  onIntensity: (i: AlertIntensity) => void
  onPreview: (channel?: AlertChannel) => void
  hapticActive: boolean
  vibrationSupported: boolean
}) {
  const audioEnabled = value.channel === 'audio' || value.channel === 'combined'
  const hapticEnabled = value.channel === 'haptic' || value.channel === 'combined'

  return (
    <div className="space-y-4">
      {/* Modality */}
      <div>
        <Label>Modality</Label>
        <SegmentedControl
          ariaLabel="Feedback modality"
          options={channelOptions}
          value={value.channel}
          onChange={onChannel}
        />
      </div>

      {/* Audio cue (only when audio is part of the modality) */}
      {audioEnabled && (
        <div>
          <Label>Audio cue</Label>
          <div className="space-y-2">
            {audioCues.map((cue) => (
              <OptionRow
                key={cue.id}
                selected={value.audioCue === cue.id}
                title={cue.label}
                description={cue.description}
                onSelect={() => onCue(cue.id)}
                onPreview={() => onPreview('audio')}
                previewLabel={`Preview ${cue.label} sound`}
                beforePreview={() => onCue(cue.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Haptic pattern (only when haptic is part of the modality) */}
      {hapticEnabled && (
        <div>
          <Label>Haptic pattern</Label>
          <p className="mb-2 text-xs text-ink-500">
            Shown on screen (and your phone may buzz). This stands in for the
            earbud haptic — the earbuds don't produce it.
          </p>
          <div className="space-y-2">
            {hapticPatterns.map((pat) => (
              <OptionRow
                key={pat.id}
                selected={value.hapticPattern === pat.id}
                title={pat.label}
                description={pat.description}
                onSelect={() => onPattern(pat.id)}
                onPreview={() => onPreview('haptic')}
                previewLabel={`Preview ${pat.label} vibration`}
                beforePreview={() => onPattern(pat.id)}
              />
            ))}
          </div>
          {!vibrationSupported && (
            <p className="mt-2 text-xs text-ink-400">
              This device has no vibration API, so haptics show as the animation
              only.
            </p>
          )}
        </div>
      )}

      {/* Prominence */}
      <div>
        <Label>Prominence</Label>
        <SegmentedControl
          ariaLabel="Feedback prominence"
          options={intensityOrder.map((id) => ({
            value: id,
            label: intensityProfile[id].label,
          }))}
          value={value.intensity}
          onChange={onIntensity}
        />
      </div>

      {/* Combined preview */}
      <div className="flex items-center justify-between gap-4 rounded-card bg-ink-50 p-3">
        <div className="flex items-center gap-3">
          {hapticEnabled && <HapticVisualizer active={hapticActive} size="sm" />}
          <SimulatedLabel />
        </div>
        <Button size="sm" onClick={() => onPreview()} aria-label="Preview this feedback">
          <PlayIcon /> Preview
        </Button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Event override card — collapsed to "Use default" until customised   */
/* ------------------------------------------------------------------ */

function EventOverrideCard({
  categoryId,
  label,
  description,
  critical,
  override,
  fallback,
  playback,
}: {
  categoryId: EventCategoryId
  label: string
  description: string
  critical: boolean
  override: EventOverride
  fallback: AlertPreferences
  playback: Playback
}) {
  const { dispatch } = useAppState()
  const [expanded, setExpanded] = useState(overrideIsActive(override))
  const active = overrideIsActive(override)

  // The effective preferences shown in the editor: override fields over default.
  const effective: AlertPreferences = {
    channel: override.channel ?? fallback.channel,
    intensity: override.intensity ?? fallback.intensity,
    volume: fallback.volume,
    audioCue: override.audioCue ?? fallback.audioCue,
    hapticPattern: override.hapticPattern ?? fallback.hapticPattern,
  }

  function enableCustom() {
    // Seed the override from the current default so toggling is non-destructive.
    dispatch({
      type: 'SET_OVERRIDE',
      category: categoryId,
      patch: {
        enabled: true,
        channel: fallback.channel,
        audioCue: fallback.audioCue,
        hapticPattern: fallback.hapticPattern,
        intensity: fallback.intensity,
      },
    })
    setExpanded(true)
  }

  function useDefault() {
    dispatch({ type: 'RESET_OVERRIDE', category: categoryId })
    setExpanded(false)
  }

  return (
    <Card>
      <CardHeader
        title={label}
        subtitle={description}
        action={
          critical ? (
            <Badge tone="alert">Critical</Badge>
          ) : active ? (
            <Badge tone="brand">Custom</Badge>
          ) : (
            <Badge tone="neutral">Default</Badge>
          )
        }
      />

      {critical && (
        <p className="mb-3 rounded-card bg-alert-400/10 px-3 py-2 text-xs text-alert-600">
          Emergencies always alert and are never silenced by a context mode. You
          can still choose how they feel.
        </p>
      )}

      {!active && !expanded ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-ink-500">
            Using your default ({channelLabel(fallback)}).
          </p>
          <Button variant="secondary" size="sm" onClick={enableCustom}>
            Customise
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <AlertEditor
            value={effective}
            onChannel={(channel) =>
              dispatch({ type: 'SET_OVERRIDE', category: categoryId, patch: { enabled: true, channel } })
            }
            onCue={(audioCue) =>
              dispatch({ type: 'SET_OVERRIDE', category: categoryId, patch: { enabled: true, audioCue } })
            }
            onPattern={(hapticPattern) =>
              dispatch({ type: 'SET_OVERRIDE', category: categoryId, patch: { enabled: true, hapticPattern } })
            }
            onIntensity={(intensity) =>
              dispatch({ type: 'SET_OVERRIDE', category: categoryId, patch: { enabled: true, intensity } })
            }
            onPreview={(channel) => playback.preview(effective, channel)}
            hapticActive={playback.hapticActive}
            vibrationSupported={playback.vibrationSupported}
          />
          <Button variant="ghost" size="sm" onClick={useDefault}>
            Reset to default
          </Button>
        </div>
      )}
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Small building blocks                                               */
/* ------------------------------------------------------------------ */

function Label({ children }: { children: string }) {
  return (
    <p className="mb-2 text-sm font-medium text-ink-700">{children}</p>
  )
}

function OptionRow({
  selected,
  title,
  description,
  onSelect,
  onPreview,
  previewLabel,
  beforePreview,
}: {
  selected: boolean
  title: string
  description: string
  onSelect: () => void
  onPreview: () => void
  previewLabel: string
  beforePreview?: () => void
}) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-card border p-3 transition-colors',
        selected ? 'border-brand-400 bg-brand-50' : 'border-ink-200 bg-white',
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className="flex min-h-[44px] flex-1 items-center gap-3 text-left"
      >
        <span
          aria-hidden
          className={cn(
            'flex h-6 w-6 shrink-0 items-center justify-center rounded-pill border',
            selected
              ? 'border-brand-500 bg-brand-500 text-white'
              : 'border-ink-300 text-transparent',
          )}
        >
          <CheckIcon />
        </span>
        <span>
          <span className="block text-sm font-semibold text-ink-900">{title}</span>
          <span className="block text-xs text-ink-500">{description}</span>
        </span>
      </button>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => {
          beforePreview?.()
          onPreview()
        }}
        aria-label={previewLabel}
      >
        <PlayIcon /> Preview
      </Button>
    </div>
  )
}

function HierarchyNote() {
  return (
    <Card className="border-dashed border-ink-300 bg-ink-50">
      <CardHeader title="How settings combine" action={<SimulatedLabel text="Prototype logic" />} />
      <ol className="space-y-2 text-sm text-ink-600">
        {[
          ['Emergencies', 'always alert — never silenced by a mode.'],
          ['Event-specific', 'a customised category wins over the mode and default.'],
          ['Context mode', 'decides which routine cues play and the audio ducking.'],
          ['Default', 'the fallback for anything not customised.'],
        ].map(([k, v], i) => (
          <li key={k} className="flex gap-2">
            <span className="font-semibold text-ink-900">{i + 1}.</span>
            <span>
              <span className="font-medium text-ink-800">{k}</span> — {v}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  )
}
