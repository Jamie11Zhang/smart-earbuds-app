/**
 * Shared domain types for the Smart Earbuds companion prototype.
 *
 * NOTE: This is an interactive concept prototype. Earbud connection,
 * context recognition and environmental events are all SIMULATED using
 * local state — there is no Bluetooth, sensing, or backend.
 */

/** How an alert is delivered to the wearer. */
export type AlertChannel = 'audio' | 'haptic' | 'combined'

/** The three context modes the companion app supports. */
export type ContextModeId = 'walking' | 'transit' | 'stationary'

/** Relative strength of an alert. */
export type AlertIntensity = 'subtle' | 'standard' | 'strong'

/** Identifier of a selectable audio notification cue. */
export type AudioCueId = 'chime' | 'ping' | 'marimba'

/** Identifier of a selectable haptic pattern. */
export type HapticPatternId = 'single' | 'double' | 'pulse'

/**
 * A short audio notification cue. Tones are synthesised at runtime with the
 * Web Audio API, so the prototype ships no audio files and needs no licensing.
 */
export interface AudioCue {
  id: AudioCueId
  label: string
  description: string
  /** Frequencies (Hz) played in sequence to form the cue. */
  tones: { frequency: number; duration: number }[]
}

/**
 * A haptic pattern, expressed as a sequence of on/off durations in
 * milliseconds (the same shape the Vibration API uses). In the prototype
 * this drives an on-screen animation and, where supported, navigator.vibrate
 * on the phone — it never drives real earbud hardware.
 */
export interface HapticPattern {
  id: HapticPatternId
  label: string
  description: string
  /** [vibrate, pause, vibrate, ...] durations in ms. */
  pattern: number[]
}

/** Simulated earbud hardware status. */
export interface EarbudStatus {
  /** Whether the (simulated) earbuds are paired/connected. */
  connected: boolean
  /** Battery percentage 0–100 (simulated). */
  batteryPercent: number
  /** Friendly device name shown in the UI. */
  deviceName: string
}

/** User-tunable alert preferences. */
export interface AlertPreferences {
  channel: AlertChannel
  intensity: AlertIntensity
  /** Master volume for audio previews, 0–100. */
  volume: number
  /** Which audio cue is used for the audio part of an alert. */
  audioCue: AudioCueId
  /** Which haptic pattern is used for the haptic part of an alert. */
  hapticPattern: HapticPatternId
}

/** A single context mode and its notification rules. */
export interface ContextMode {
  id: ContextModeId
  label: string
  /** Short description of when this mode applies. */
  description: string
  /** Whether notifications are enabled at all in this mode. */
  notificationsEnabled: boolean
  /** Only notify for events at or above this priority in this mode. */
  minPriority: EventPriority
}

/** Priority of a simulated environmental event. */
export type EventPriority = 'low' | 'medium' | 'high'

/** A simulated environmental event used in the Scenario Demo. */
export interface SimulatedEvent {
  id: string
  label: string
  description: string
  priority: EventPriority
}

/** The complete app state shared across screens. */
export interface AppState {
  earbuds: EarbudStatus
  alerts: AlertPreferences
  activeContext: ContextModeId
  contexts: Record<ContextModeId, ContextMode>
}
