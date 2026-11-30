import { useId, useState } from 'react'
import { useAppState } from '../state/AppContext'
import { audioCues, eventCategories, hapticPatterns } from '../state/defaults'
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
  HapticSide,
} from '../types'
import {
  Badge,
  Button,
  Card,
  SegmentedControl,
  SimulatedLabel,
  Slider,
} from '../components/ui'
import {
  BicycleIcon,
  CarIcon,
  CheckIcon,
  ChevronIcon,
  PlayIcon,
  SirenIcon,
} from '../components/ui/Icon'
import { HapticVisualizer } from '../components/HapticVisualizer'
import { HapticPatternPreview } from '../components/HapticPatternPreview'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

const channelOptions: { value: AlertChannel; label: string }[] = [
  { value: 'audio', label: 'Audio' },
  { value: 'haptic', label: 'Haptic' },
  { value: 'combined', label: 'Both' },
]

const categoryIcons: Record<EventCategoryId, () => React.ReactElement> = {
  cyclist: BicycleIcon,
  traffic: CarIcon,
  emergency: SirenIcon,
}

export function AlertsScreen() {
  const { state, dispatch } = useAppState()
  const { alerts, overrides } = state
  const playback = useAlertPlayback()

  // Only one event-specific card may be expanded at a time.
  const [openEvent, setOpenEvent] = useState<EventCategoryId | null>(null)

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Choose how your earbuds notify you. Audio and haptic feedback play on
        the earbuds; the sensor clip is the proposed source of rear-approach
        cues.
      </ScreenIntro>

      {/* 2. DEFAULT FEEDBACK (collapsible) */}
      <DefaultFeedbackCard alerts={alerts} dispatch={dispatch} playback={playback} />

      {/* 3. EVENT-SPECIFIC FEEDBACK */}
      <div>
        <h2 className="mb-2 px-1 text-sm font-semibold text-ink-700">
          Event-specific feedback
        </h2>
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
              expanded={openEvent === cat.id}
              onToggle={() =>
                setOpenEvent((cur) => (cur === cat.id ? null : cat.id))
              }
            />
          ))}
        </div>
      </div>

      {/* 4. HOW SETTINGS WORK (collapsed accordion) */}
      <HowSettingsWork />
    </div>
  )
}

/* ================================================================== */
/* Section 2 — Default Feedback card with progressive disclosure       */
/* ================================================================== */

function DefaultFeedbackCard({
  alerts,
  dispatch,
  playback,
}: {
  alerts: AlertPreferences
  dispatch: ReturnType<typeof useAppState>['dispatch']
  playback: Playback
}) {
  const [expanded, setExpanded] = useState(false)
  const panelId = useId()

  return (
    <Card className={cn(expanded && 'ring-1 ring-brand-200')}>
      {/* Summary row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-ink-900">Default feedback</h2>
          <p className="mt-0.5 text-sm text-ink-500">
            The fallback for any event you haven't customised.
          </p>
          {!expanded && (
            <dl className="mt-3 space-y-1.5">
              {prefSummaryRows(alerts).map(([k, v]) => (
                <div key={k} className="flex gap-2 text-sm">
                  <dt className="w-24 shrink-0 text-ink-500">{k}</dt>
                  <dd className="font-medium text-ink-800">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {!expanded && <Badge tone="brand">{channelLabel(alerts)}</Badge>}
      </div>

      {!expanded ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          aria-expanded={false}
          aria-controls={panelId}
          onClick={() => setExpanded(true)}
        >
          Customise
        </Button>
      ) : (
        <div id={panelId} className="mt-4 space-y-4">
          <AlertEditor
            value={alerts}
            onChannel={(channel) => dispatch({ type: 'SET_ALERT_CHANNEL', channel })}
            onCue={(cue) => dispatch({ type: 'SET_AUDIO_CUE', cue })}
            onPattern={(pattern) =>
              dispatch({ type: 'SET_HAPTIC_PATTERN', pattern })
            }
            onSide={(side) => dispatch({ type: 'SET_HAPTIC_SIDE', side })}
            onIntensity={(intensity) =>
              dispatch({ type: 'SET_ALERT_INTENSITY', intensity })
            }
            onVolume={(volume) => dispatch({ type: 'SET_VOLUME', volume })}
            onPreview={(channel) => playback.preview(alerts, channel)}
            onVibrate={() => playback.preview(alerts, 'haptic')}
            hapticActive={playback.hapticActive}
            vibrationSupported={playback.vibrationSupported}
          />
          <Button className="w-full" onClick={() => setExpanded(false)}>
            Done
          </Button>
        </div>
      )}
    </Card>
  )
}

/* ================================================================== */
/* Reusable editor (preserved) — now with collapsible Advanced section */
/* ================================================================== */

type Playback = ReturnType<typeof useAlertPlayback>

function AlertEditor({
  value,
  onChannel,
  onCue,
  onPattern,
  onSide,
  onIntensity,
  onVolume,
  onPreview,
  onVibrate,
  hapticActive,
  vibrationSupported,
}: {
  value: AlertPreferences
  onChannel: (c: AlertChannel) => void
  onCue: (c: AudioCueId) => void
  onPattern: (p: HapticPatternId) => void
  onSide: (s: HapticSide) => void
  onIntensity: (i: AlertIntensity) => void
  onVolume: (v: number) => void
  onPreview: (channel?: AlertChannel) => void
  onVibrate: () => void
  hapticActive: boolean
  vibrationSupported: boolean
}) {
  const audioEnabled = value.channel === 'audio' || value.channel === 'combined'
  const hapticEnabled = value.channel === 'haptic' || value.channel === 'combined'
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const advancedId = useId()

  return (
    <div className="space-y-4">
      {/* A. Modality */}
      <div>
        <Label>Modality</Label>
        <SegmentedControl
          ariaLabel="Feedback modality"
          options={channelOptions}
          value={value.channel}
          onChange={onChannel}
        />
      </div>

      {/* B. Conditional: Audio cue (only when audio is part of the modality) */}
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

      {/* B. Conditional: Haptic pattern (only when haptic is part of the modality) */}
      {hapticEnabled && (
        <div>
          <Label>Haptic pattern</Label>
          <HapticPatternPreview
            pattern={value.hapticPattern}
            side={value.hapticSide}
            onPatternChange={onPattern}
            onSideChange={onSide}
            vibrationSupported={vibrationSupported}
            onVibrate={onVibrate}
          />
        </div>
      )}

      {/* C. Prominence */}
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

      {/* D. Advanced settings (collapsed by default) */}
      <div className="rounded-card border border-ink-200">
        <button
          type="button"
          aria-expanded={advancedOpen}
          aria-controls={advancedId}
          onClick={() => setAdvancedOpen((o) => !o)}
          className="flex min-h-[44px] w-full items-center justify-between px-3 text-sm font-medium text-ink-700"
        >
          <span>Advanced</span>
          <ChevronIcon open={advancedOpen} />
        </button>
        {advancedOpen && (
          <div id={advancedId} className="space-y-4 px-3 pt-1 pb-3">
            {audioEnabled && (
              <Slider
                label="Audio volume"
                valueLabel={`${value.volume}%`}
                value={value.volume}
                onChange={onVolume}
              />
            )}
            <div className="flex items-center justify-between gap-3">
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
            <p className="text-xs text-ink-400">
              On-screen previews stand in for real earbud feedback; the app does
              not vibrate connected earbuds.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

/* ================================================================== */
/* Section 3 — Event-specific card (single-open accordion)             */
/* ================================================================== */

function EventOverrideCard({
  categoryId,
  label,
  description,
  critical,
  override,
  fallback,
  playback,
  expanded,
  onToggle,
}: {
  categoryId: EventCategoryId
  label: string
  description: string
  critical: boolean
  override: EventOverride
  fallback: AlertPreferences
  playback: Playback
  expanded: boolean
  onToggle: () => void
}) {
  const { dispatch } = useAppState()
  const active = overrideIsActive(override)
  const panelId = useId()
  const Icon = categoryIcons[categoryId]

  // The effective preferences shown in the editor: override fields over default.
  const effective: AlertPreferences = {
    channel: override.channel ?? fallback.channel,
    intensity: override.intensity ?? fallback.intensity,
    volume: fallback.volume,
    audioCue: override.audioCue ?? fallback.audioCue,
    hapticPattern: override.hapticPattern ?? fallback.hapticPattern,
    hapticSide: override.hapticSide ?? fallback.hapticSide,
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
        hapticSide: fallback.hapticSide,
        intensity: fallback.intensity,
      },
    })
  }

  function resetToDefault() {
    dispatch({ type: 'RESET_OVERRIDE', category: categoryId })
  }

  const statusText = active
    ? `Customised: ${channelLabel(effective)}`
    : 'Using default'

  return (
    <PanelCard className={cn(expanded && 'ring-1 ring-brand-200')}>
      {/* Accordion header */}
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex w-full items-center gap-3 p-4 text-left"
      >
        <span
          aria-hidden
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-pill',
            critical ? 'bg-alert-400/15 text-alert-600' : 'bg-brand-100 text-brand-700',
          )}
        >
          <Icon />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink-900">{label}</span>
          <span className="block text-xs text-ink-500">{statusText}</span>
        </span>
        {critical && <Badge tone="alert">Critical</Badge>}
        {!critical && active && <Badge tone="brand">Custom</Badge>}
        <span className="text-ink-400">
          <ChevronIcon open={expanded} />
        </span>
      </button>

      {/* Expanded panel */}
      {expanded && (
        <div id={panelId} className="space-y-4 border-t border-ink-100 p-4">
          <p className="text-xs text-ink-500">{description}</p>

          {critical && (
            <p className="rounded-card bg-alert-400/10 px-3 py-2 text-xs text-alert-600">
              Emergencies always alert and are never silenced by a context mode.
              You can still choose how they feel.
            </p>
          )}

          {/* Use default / Customise this event */}
          <SegmentedControl
            ariaLabel={`Feedback source for ${label}`}
            options={[
              { value: 'default', label: 'Use default' },
              { value: 'custom', label: 'Customise this event' },
            ]}
            value={active ? 'custom' : 'default'}
            onChange={(v) => (v === 'custom' ? enableCustom() : resetToDefault())}
          />

          {active ? (
            <>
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
                onSide={(hapticSide) =>
                  dispatch({ type: 'SET_OVERRIDE', category: categoryId, patch: { enabled: true, hapticSide } })
                }
                onIntensity={(intensity) =>
                  dispatch({ type: 'SET_OVERRIDE', category: categoryId, patch: { enabled: true, intensity } })
                }
                onVolume={(volume) =>
                  dispatch({ type: 'SET_VOLUME', volume })
                }
                onPreview={(channel) => playback.preview(effective, channel)}
                onVibrate={() => playback.preview(effective, 'haptic')}
                hapticActive={playback.hapticActive}
                vibrationSupported={playback.vibrationSupported}
              />
              <Button variant="ghost" size="sm" onClick={resetToDefault}>
                Reset to default
              </Button>
            </>
          ) : (
            <p className="text-sm text-ink-500">
              This event uses your default feedback ({channelLabel(fallback)}).
            </p>
          )}
        </div>
      )}
    </PanelCard>
  )
}

/* ================================================================== */
/* Section 4 — How settings work (collapsed accordion)                 */
/* ================================================================== */

function HowSettingsWork() {
  const [open, setOpen] = useState(false)
  const panelId = useId()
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
          How settings work
        </span>
        <span className="flex items-center gap-2 text-ink-400">
          <SimulatedLabel text="Prototype logic" />
          <ChevronIcon open={open} />
        </span>
      </button>
      {open && (
        <ol id={panelId} className="space-y-2 border-t border-ink-200 p-4 text-sm text-ink-600">
          {[
            ['Emergencies', 'always alert.'],
            ['Event-specific', 'beats the default when you customise a category.'],
            ['Context mode', 'picks which routine cues play and the audio ducking.'],
            ['Default', 'covers anything you haven\u2019t customised.'],
          ].map(([k, v], i) => (
            <li key={k} className="flex gap-2">
              <span className="font-semibold text-ink-900">{i + 1}.</span>
              <span>
                <span className="font-medium text-ink-800">{k}</span> — {v}
              </span>
            </li>
          ))}
        </ol>
      )}
    </PanelCard>
  )
}

/* ================================================================== */
/* Small building blocks (preserved)                                   */
/* ================================================================== */

/** Compact rows summarising a preference set for a collapsed card. */
function prefSummaryRows(p: AlertPreferences): [string, string][] {
  const rows: [string, string][] = [['Modality', channelLabel(p)]]
  const audio = p.channel === 'audio' || p.channel === 'combined'
  const haptic = p.channel === 'haptic' || p.channel === 'combined'
  if (audio) {
    rows.push(['Audio cue', audioCues.find((c) => c.id === p.audioCue)?.label ?? '—'])
  }
  if (haptic) {
    rows.push([
      'Haptic',
      hapticPatterns.find((h) => h.id === p.hapticPattern)?.label ?? '—',
    ])
  }
  rows.push(['Prominence', intensityProfile[p.intensity].label])
  return rows
}

/**
 * Card chrome without the default padding, so accordion headers/panels can
 * own their own spacing. Mirrors the shared Card's look (kept local to this
 * screen so the shared Card component — used elsewhere — is untouched).
 */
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

function Label({ children }: { children: string }) {
  return <p className="mb-2 text-sm font-medium text-ink-700">{children}</p>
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
