import { audioCues, hapticPatterns } from '../state/defaults'
import { priorityLabel } from './priority'
import type { AlertPreferences, ContextMode } from '../types'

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

/** Short label for the alert channel, e.g. for chips. */
export function channelLabel(alerts: AlertPreferences): string {
  switch (alerts.channel) {
    case 'audio':
      return 'Audio'
    case 'haptic':
      return 'Haptic'
    default:
      return 'Audio + Haptic'
  }
}

/** One-line summary of a context mode's notification rule. */
export function describeContextRule(mode: ContextMode): string {
  if (!mode.notificationsEnabled) return 'Notifications off'
  return `Alerts ${priorityLabel[mode.minPriority].toLowerCase()} priority and above`
}
