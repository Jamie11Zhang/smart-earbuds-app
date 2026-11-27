import { useAppState } from '../state/AppContext'
import { audioCues, hapticPatterns } from '../state/defaults'
import { intensityOrder, intensityProfile } from '../lib/intensity'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import type { AlertChannel, AlertPreferences } from '../types'
import {
  Badge,
  Button,
  Card,
  CardHeader,
  SegmentedControl,
  SimulatedLabel,
  Slider,
} from '../components/ui'
import { CheckIcon, PlayIcon, SpeakerIcon, WaveIcon } from '../components/ui/Icon'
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
  const { alerts } = state
  const { preview, hapticActive, isPlaying, vibrationSupported } = useAlertPlayback()

  const audioEnabled = alerts.channel === 'audio' || alerts.channel === 'combined'
  const hapticEnabled = alerts.channel === 'haptic' || alerts.channel === 'combined'

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Choose how your earbuds notify you about relevant events, so alerts stay
        useful without unnecessarily interrupting what you're listening to.
      </ScreenIntro>

      {/* 1. Alert modality */}
      <Card>
        <CardHeader
          title="Alert modality"
          subtitle="How an alert reaches you."
        />
        <SegmentedControl
          ariaLabel="Alert modality"
          options={channelOptions}
          value={alerts.channel}
          onChange={(channel) => dispatch({ type: 'SET_ALERT_CHANNEL', channel })}
        />
        <p className="mt-3 text-sm text-ink-500">
          {alerts.channel === 'audio' &&
            'A sound plays in your earbuds. No vibration.'}
          {alerts.channel === 'haptic' &&
            'A vibration only. Nothing plays over your audio.'}
          {alerts.channel === 'combined' &&
            'A sound and a vibration together, for the clearest signal.'}
        </p>
      </Card>

      {/* 2. Audio cue preview */}
      <Card aria-disabled={!audioEnabled} className={cn(!audioEnabled && 'opacity-50')}>
        <CardHeader
          title="Audio cue"
          subtitle="Pick a simple, distinct notification sound."
          action={
            <Badge tone="brand">
              <SpeakerIcon /> Audio
            </Badge>
          }
        />
        <div className="space-y-2">
          {audioCues.map((cue) => {
            const selected = alerts.audioCue === cue.id
            return (
              <SelectableRow
                key={cue.id}
                selected={selected}
                disabled={!audioEnabled}
                title={cue.label}
                description={cue.description}
                onSelect={() => dispatch({ type: 'SET_AUDIO_CUE', cue: cue.id })}
                onPreview={() =>
                  preview({ ...alerts, audioCue: cue.id }, 'audio')
                }
                previewLabel={`Preview ${cue.label} sound`}
              />
            )
          })}
        </div>
      </Card>

      {/* 3. Haptic patterns */}
      <Card aria-disabled={!hapticEnabled} className={cn(!hapticEnabled && 'opacity-50')}>
        <CardHeader
          title="Haptic pattern"
          subtitle="Pick how a vibration feels."
          action={
            <Badge tone="brand">
              <WaveIcon /> Haptic
            </Badge>
          }
        />
        <p className="mb-3 text-xs text-ink-500">
          Previews are shown as an on-screen animation (and your phone may buzz).
          This stands in for the earbud haptic — the earbuds are not producing it.
        </p>
        <div className="space-y-2">
          {hapticPatterns.map((pat) => {
            const selected = alerts.hapticPattern === pat.id
            return (
              <SelectableRow
                key={pat.id}
                selected={selected}
                disabled={!hapticEnabled}
                title={pat.label}
                description={pat.description}
                onSelect={() =>
                  dispatch({ type: 'SET_HAPTIC_PATTERN', pattern: pat.id })
                }
                onPreview={() =>
                  preview({ ...alerts, hapticPattern: pat.id }, 'haptic')
                }
                previewLabel={`Preview ${pat.label} vibration`}
              />
            )
          })}
        </div>
        {!vibrationSupported && (
          <p className="mt-3 text-xs text-ink-400">
            Your device doesn't expose a vibration API, so haptics show as the
            animation only.
          </p>
        )}
      </Card>

      {/* 4. Intensity */}
      <Card>
        <CardHeader
          title="Intensity"
          subtitle="From subtle to prominent feedback."
        />
        <SegmentedControl
          ariaLabel="Alert intensity"
          options={intensityOrder.map((id) => ({
            value: id,
            label: intensityProfile[id].label,
          }))}
          value={alerts.intensity}
          onChange={(intensity) =>
            dispatch({ type: 'SET_ALERT_INTENSITY', intensity })
          }
        />
        {audioEnabled && (
          <div className="mt-4">
            <Slider
              label="Audio volume"
              valueLabel={`${alerts.volume}%`}
              value={alerts.volume}
              onChange={(volume) => dispatch({ type: 'SET_VOLUME', volume })}
            />
          </div>
        )}
      </Card>

      {/* 5. Live preview */}
      <LivePreview
        alerts={alerts}
        hapticActive={hapticActive}
        hapticEnabled={hapticEnabled}
        isPlaying={isPlaying}
        onPreview={() => preview(alerts)}
      />
    </div>
  )
}

/** A selectable option row with its own inline preview button. */
function SelectableRow({
  selected,
  disabled,
  title,
  description,
  onSelect,
  onPreview,
  previewLabel,
}: {
  selected: boolean
  disabled?: boolean
  title: string
  description: string
  onSelect: () => void
  onPreview: () => void
  previewLabel: string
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
        disabled={disabled}
        onClick={onSelect}
        aria-pressed={selected}
        className="flex flex-1 items-center gap-3 text-left disabled:cursor-not-allowed"
      >
        <span
          aria-hidden
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-pill border',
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
        disabled={disabled}
        onClick={onPreview}
        aria-label={previewLabel}
      >
        <PlayIcon /> Preview
      </Button>
    </div>
  )
}

/** The combined "how it would behave" preview. */
function LivePreview({
  alerts,
  hapticActive,
  hapticEnabled,
  isPlaying,
  onPreview,
}: {
  alerts: AlertPreferences
  hapticActive: boolean
  hapticEnabled: boolean
  isPlaying: boolean
  onPreview: () => void
}) {
  const summary = describe(alerts)
  return (
    <Card className="border-brand-200 bg-gradient-to-b from-brand-50 to-white">
      <CardHeader
        title="Live preview"
        subtitle="How this combination would behave."
        action={<SimulatedLabel />}
      />
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1">
          <p className="text-sm text-ink-700">{summary}</p>
        </div>
        {hapticEnabled && <HapticVisualizer active={hapticActive} />}
      </div>
      <Button
        className="mt-4 w-full"
        size="lg"
        onClick={onPreview}
        aria-label="Play a preview of the current alert settings"
      >
        <PlayIcon />
        {isPlaying ? 'Playing…' : 'Preview this alert'}
      </Button>
    </Card>
  )
}

function describe(alerts: AlertPreferences): string {
  const cue = audioCues.find((c) => c.id === alerts.audioCue)?.label ?? ''
  const pat = hapticPatterns.find((p) => p.id === alerts.hapticPattern)?.label ?? ''
  const intensity = intensityProfile[alerts.intensity].label.toLowerCase()
  switch (alerts.channel) {
    case 'audio':
      return `Plays the "${cue}" sound at ${intensity} intensity.`
    case 'haptic':
      return `A "${pat}" vibration at ${intensity} intensity, with no sound.`
    default:
      return `Plays "${cue}" with a "${pat}" vibration, both at ${intensity} intensity.`
  }
}
