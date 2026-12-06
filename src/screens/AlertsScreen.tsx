import { useId, useState } from 'react'
import { useAppState } from '../state/AppContext'
import { audioCues } from '../state/defaults'
import { intensityOrder, intensityProfile } from '../lib/intensity'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import type {
  AlertChannel,
  AlertIntensity,
  AlertPreferences,
  AudioCueId,
  HapticPatternId,
  HapticSide,
} from '../types'
import { Button, Card, SegmentedControl, SimulatedLabel, Slider } from '../components/ui'
import { CheckIcon, ChevronIcon, PlayIcon } from '../components/ui/Icon'
import { HapticVisualizer } from '../components/HapticVisualizer'
import { HapticPatternPreview } from '../components/HapticPatternPreview'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

const channelOptions: { value: AlertChannel; label: string }[] = [
  { value: 'audio', label: 'Audio' },
  { value: 'haptic', label: 'Haptic' },
  { value: 'combined', label: 'Both' },
]

/** One-line explanation of what each modality means. */
const channelExplainer: Record<AlertChannel, string> = {
  audio: 'A sound plays in your earbuds.',
  haptic: 'A vibration you feel — shown here as a visual simulation.',
  combined: 'A sound and a vibration together.',
}

export function AlertsScreen() {
  const { state, dispatch } = useAppState()
  const { alerts } = state
  const playback = useAlertPlayback()

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Choose how your earbuds notify you. Your choice is used when you preview
        an alert in Try.
      </ScreenIntro>

      {/* Feedback modality — the main focus */}
      <Card>
        <h2 className="text-base font-semibold text-ink-900">Feedback type</h2>
        <p className="mt-0.5 mb-3 text-sm text-ink-500">
          {channelExplainer[alerts.channel]}
        </p>
        <AlertEditor
          value={alerts}
          onChannel={(channel) => dispatch({ type: 'SET_ALERT_CHANNEL', channel })}
          onCue={(cue) => dispatch({ type: 'SET_AUDIO_CUE', cue })}
          onPattern={(pattern) => dispatch({ type: 'SET_HAPTIC_PATTERN', pattern })}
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
      </Card>
    </div>
  )
}

/* ================================================================== */
/* Feedback editor — modality + conditional cue/pattern + prominence   */
/* ================================================================== */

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
      {/* Primary: feedback type (Audio / Haptic / Both) */}
      <SegmentedControl
        ariaLabel="Feedback type"
        options={channelOptions}
        value={value.channel}
        onChange={onChannel}
      />

      {/* Primary: a clear preview action */}
      <div className="flex items-center justify-between gap-4 rounded-card bg-ink-50 p-3">
        <div className="flex items-center gap-3">
          {hapticEnabled && <HapticVisualizer active={hapticActive} size="sm" />}
          <SimulatedLabel />
        </div>
        <Button size="sm" onClick={() => onPreview()} aria-label="Preview this feedback">
          <PlayIcon /> Preview
        </Button>
      </div>

      {/* Advanced: cue, haptic pattern, prominence, volume, phone vibration.
          Collapsed by default so the default view stays focused on the choice. */}
      <div className="rounded-card border border-ink-200">
        <button
          type="button"
          aria-expanded={advancedOpen}
          aria-controls={advancedId}
          onClick={() => setAdvancedOpen((o) => !o)}
          className="flex min-h-[44px] w-full items-center justify-between px-3 text-sm font-medium text-ink-700"
        >
          <span>Advanced settings</span>
          <ChevronIcon open={advancedOpen} />
        </button>
        {advancedOpen && (
          <div id={advancedId} className="space-y-4 border-t border-ink-100 px-3 pt-3 pb-3">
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

            {/* Audio volume */}
            {audioEnabled && (
              <Slider
                label="Audio volume"
                valueLabel={`${value.volume}%`}
                value={value.volume}
                onChange={onVolume}
              />
            )}

            {/* Optional experimental phone vibration */}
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
