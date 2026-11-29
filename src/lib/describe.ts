import { audioCues, hapticPatterns, routineCategories } from '../state/defaults'
import type {
  AlertChannel,
  AlertPreferences,
  ContextMode,
  InheritableChannel,
} from '../types'

/** Human-readable summary of what an alert will feel/sound like. */
export function describeChannel(alerts: AlertPreferences): string {
  const cue = audioCues.find((c) => c.id === alerts.audioCue)?.label ?? 'sound'
  const pat =
    hapticPatterns.find((p) => p.id === alerts.hapticPattern)?.label ?? 'vibration'
  switch (alerts.channel) {
    case 'audio':
      return `"${cue}" sound`
    case 'haptic':
      return `"${pat}" vibration`
    default:
      return `"${cue}" sound and "${pat}" vibration`
  }
}

/** Short label for an alert channel, e.g. for chips. Accepts prefs or a raw channel. */
export function channelLabel(input: AlertPreferences | AlertChannel): string {
  const channel = typeof input === 'string' ? input : input.channel
  switch (channel) {
    case 'audio':
      return 'Audio'
    case 'haptic':
      return 'Haptic'
    default:
      return 'Audio + Haptic'
  }
}

/** Label for a mode's preferred-channel setting, including the inherit case. */
export function inheritableChannelLabel(channel: InheritableChannel): string {
  return channel === 'inherit' ? 'Use default' : channelLabel(channel)
}

/** One-line summary of which routine categories a mode allows. */
export function describeContextRule(mode: ContextMode): string {
  const on = routineCategories
    .filter((c) => mode.enabledCategories[c.id])
    .map((c) => c.label)
  if (on.length === 0) return 'Routine cues off · emergencies only'
  return `Routine: ${on.join(', ')}`
}
