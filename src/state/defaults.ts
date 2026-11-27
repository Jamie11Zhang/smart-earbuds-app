import type {
  AppState,
  AudioCue,
  AudioCueId,
  ContextMode,
  ContextModeId,
  HapticPattern,
  HapticPatternId,
  SimulatedEvent,
} from '../types'

/**
 * Audio cue catalogue. Each cue is a short sequence of pure tones that the
 * Web Audio API synthesises at runtime — distinct, simple and recognisable,
 * with no external audio files to licence.
 */
export const audioCues: AudioCue[] = [
  {
    id: 'chime',
    label: 'Chime',
    description: 'A soft two-note rise. Gentle and unobtrusive.',
    tones: [
      { frequency: 660, duration: 0.14 },
      { frequency: 880, duration: 0.18 },
    ],
  },
  {
    id: 'ping',
    label: 'Ping',
    description: 'A single clear tone. Quick and easy to notice.',
    tones: [{ frequency: 988, duration: 0.18 }],
  },
  {
    id: 'marimba',
    label: 'Marimba',
    description: 'Three warm notes. Distinct without being sharp.',
    tones: [
      { frequency: 523, duration: 0.12 },
      { frequency: 659, duration: 0.12 },
      { frequency: 784, duration: 0.16 },
    ],
  },
]

/**
 * Haptic pattern catalogue. Durations follow the Vibration API shape
 * ([vibrate, pause, vibrate, ...] in ms). These drive an on-screen
 * animation (and navigator.vibrate on supported phones) — never the earbuds.
 */
export const hapticPatterns: HapticPattern[] = [
  {
    id: 'single',
    label: 'Single tap',
    description: 'One short tap. The most subtle option.',
    pattern: [120],
  },
  {
    id: 'double',
    label: 'Double tap',
    description: 'Two quick taps. Easy to distinguish from a single tap.',
    pattern: [90, 90, 90],
  },
  {
    id: 'pulse',
    label: 'Long pulse',
    description: 'One longer buzz. The most noticeable option.',
    pattern: [400],
  },
]

export function getAudioCue(id: AudioCueId): AudioCue {
  return audioCues.find((c) => c.id === id) ?? audioCues[0]
}

export function getHapticPattern(id: HapticPatternId): HapticPattern {
  return hapticPatterns.find((p) => p.id === id) ?? hapticPatterns[0]
}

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
    audioCue: 'chime',
    hapticPattern: 'double',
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

/** The kind of outcome a scenario step produces. */
export type ScenarioOutcome = 'alert' | 'ignored' | 'context-change'

/**
 * The three scripted scenarios for a controlled, indoor evaluation.
 * Each is manually triggered. The "assumed decision" copy is written so it is
 * clearly a scripted assumption, never a claim of real-world detection.
 */
export interface Scenario {
  id: 'cyclist' | 'traffic' | 'transit'
  letter: 'A' | 'B' | 'C'
  title: string
  /** The simulated situation the facilitator reads out / the user imagines. */
  situation: string
  /** What the (simulated) system "detects". */
  detectedEvent: string
  /** The outcome kind, which drives what the prototype does. */
  outcome: ScenarioOutcome
  /** The mode this scenario assumes you start in. */
  assumedContext: ContextModeId
  /** For a context-change scenario, the mode it switches to. */
  switchesTo?: ContextModeId
  /** Plain-language explanation of the decision shown to the user. */
  decisionNote: string
}

export const scenarios: Scenario[] = [
  {
    id: 'cyclist',
    letter: 'A',
    title: 'Approaching cyclist',
    situation:
      'You are walking and listening to music. A cyclist approaches from behind.',
    detectedEvent: 'Approaching cyclist (relevant to your path)',
    outcome: 'alert',
    assumedContext: 'walking',
    decisionNote:
      'Treated as relevant while walking, so the prototype triggers your selected alert and briefly lowers the music.',
  },
  {
    id: 'traffic',
    letter: 'B',
    title: 'Adjacent road traffic',
    situation:
      'Vehicles pass on a nearby road, but they are not on your walking path.',
    detectedEvent: 'Passing traffic (assumed not relevant to your path)',
    outcome: 'ignored',
    assumedContext: 'walking',
    decisionNote:
      'Assumed not relevant to your route, so no routine notification is triggered. Your music continues uninterrupted.',
  },
  {
    id: 'transit',
    letter: 'C',
    title: 'Entering public transport',
    situation: 'You board a bus or train. Your context changes.',
    detectedEvent: 'Context change: Walking → Transit',
    outcome: 'context-change',
    assumedContext: 'walking',
    switchesTo: 'transit',
    decisionNote:
      'The simulated context switches to Transit, and that mode\u2019s notification preferences take over.',
  },
]
