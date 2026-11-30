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
export type HapticPatternId = 'single' | 'double' | 'triple'

/** Which earbud(s) a haptic pattern plays on. */
export type HapticSide = 'left' | 'right' | 'both'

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

/**
 * Simulated status of the wearable sensor clip — the proposed device that
 * would sense objects approaching from behind. Connection is simulated and
 * stored in shared state so a later Scenario Demo update can read it. There is
 * no Bluetooth or real sensing.
 */
export interface SensorClipStatus {
  /** Whether the (simulated) sensor clip is connected. */
  connected: boolean
  /** Friendly device name shown in the UI. */
  deviceName: string
  /** Short placement hint, e.g. "Clips to a bag strap or collar". */
  placement: string
}

/**
 * The DEFAULT alert preference (layer A). Acts as the fallback for any event
 * without a more specific override. Volume is shared across the prototype.
 */
export interface AlertPreferences {
  channel: AlertChannel
  intensity: AlertIntensity
  /** Master volume for audio previews, 0–100. */
  volume: number
  /** Which audio cue is used for the audio part of an alert. */
  audioCue: AudioCueId
  /** Which haptic pattern is used for the haptic part of an alert. */
  hapticPattern: HapticPatternId
  /** Which earbud(s) the haptic plays on. */
  hapticSide: HapticSide
}

/**
 * Illustrative routine event categories the user can customise. These are
 * example categories for the concept, not a validated taxonomy, and the app
 * never claims to truly detect them. "emergency" is handled as a critical
 * category (see the resolution hierarchy) and is intentionally listed here so
 * its modality can be tuned, but it can never be suppressed.
 */
export type EventCategoryId = 'cyclist' | 'traffic' | 'emergency'

/** How the active mode changes the user's own audio when an alert fires. */
export type DuckingBehaviour = 'none' | 'reduce' | 'pause'

/** When a mode defers to the default modality rather than forcing one. */
export type InheritableChannel = AlertChannel | 'inherit'

/**
 * Per-event override (layer B). When `enabled` is false the event inherits
 * from the mode / default. Individual fields are optional so a user can
 * override only the modality, say, and inherit the cue.
 */
export interface EventOverride {
  enabled: boolean
  channel?: AlertChannel
  audioCue?: AudioCueId
  hapticPattern?: HapticPatternId
  hapticSide?: HapticSide
  intensity?: AlertIntensity
}

/**
 * A context mode as a scenario-based listening profile (layer C). Replaces the
 * old abstract minimum-priority rule with meaningful, category-based controls.
 */
export interface ContextMode {
  id: ContextModeId
  label: string
  /** Short description of when this mode applies. */
  description: string
  /** Explains the listening profile's intent to the user. */
  purpose: string
  /** Which routine categories are allowed to alert in this mode. */
  enabledCategories: Record<RoutineCategoryId, boolean>
  /** Preferred modality for this mode, or 'inherit' to use the default. */
  preferredChannel: InheritableChannel
  /** What happens to the user's own audio when an alert fires in this mode. */
  ducking: DuckingBehaviour
}

/** Routine (non-critical) categories — the ones a mode can enable/disable. */
export type RoutineCategoryId = Exclude<EventCategoryId, 'emergency'>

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
  /** Simulated wearable sensor clip (proposed rear-approach sensing). */
  sensorClip: SensorClipStatus
  /** Layer A — the default feedback preference (fallback for all events). */
  alerts: AlertPreferences
  /** Layer B — optional per-event-category overrides. */
  overrides: Record<EventCategoryId, EventOverride>
  activeContext: ContextModeId
  /** Layer C — scenario-based listening profiles. */
  contexts: Record<ContextModeId, ContextMode>
}
