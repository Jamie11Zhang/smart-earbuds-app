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
