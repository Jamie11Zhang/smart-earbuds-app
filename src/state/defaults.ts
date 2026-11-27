import type { AppState, ContextMode, ContextModeId, SimulatedEvent } from '../types'

/** Default notification rules for each context mode. */
const contextModes: Record<ContextModeId, ContextMode> = {
  walking: {
    id: 'walking',
    label: 'Walking',
    description: 'Out on foot. Stay aware of your surroundings.',
    notificationsEnabled: true,
    minPriority: 'medium',
  },
  transit: {
    id: 'transit',
    label: 'Transit',
    description: 'On a bus, train or tube. Fewer street-level alerts.',
    notificationsEnabled: true,
    minPriority: 'high',
  },
  stationary: {
    id: 'stationary',
    label: 'Stationary',
    description: 'Sitting or standing still. Relax with minimal interruptions.',
    notificationsEnabled: false,
    minPriority: 'high',
  },
}

/** The initial, simulated app state used when the prototype loads. */
export const defaultAppState: AppState = {
  earbuds: {
    connected: true,
    batteryPercent: 78,
    deviceName: 'Aware Buds',
  },
  alerts: {
    channel: 'combined',
    intensity: 'standard',
    volume: 60,
  },
  activeContext: 'walking',
  contexts: contextModes,
}

/**
 * Catalogue of simulated environmental events for the Scenario Demo.
 * These are manually triggered — the app does not detect anything real.
 */
export const simulatedEvents: SimulatedEvent[] = [
  {
    id: 'cyclist',
    label: 'Approaching cyclist',
    description: 'A cyclist is coming up behind you on the left.',
    priority: 'high',
  },
  {
    id: 'crossing',
    label: 'Pedestrian crossing',
    description: 'You are nearing a signalled crossing.',
    priority: 'medium',
  },
  {
    id: 'announcement',
    label: 'Transit announcement',
    description: 'Your stop is coming up next.',
    priority: 'medium',
  },
  {
    id: 'doorbell',
    label: 'Phone / doorbell',
    description: 'A paired device is ringing.',
    priority: 'low',
  },
]
