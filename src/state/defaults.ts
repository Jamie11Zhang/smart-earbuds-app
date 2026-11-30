import type {
  AppState,
  AudioCue,
  AudioCueId,
  ContextMode,
  ContextModeId,
  EventCategoryId,
  HapticPattern,
  HapticPatternId,
  RoutineCategoryId,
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
    // One short buzz.
    description: 'One short tap. The most subtle option.',
    pattern: [160],
  },
  {
    id: 'double',
    // Two short buzzes with a clear gap between them.
    label: 'Double tap',
    description: 'Two quick taps. Easy to distinguish from a single tap.',
    pattern: [130, 120, 130],
  },
  {
    id: 'triple',
    // Three short buzzes — the most noticeable, most urgent-feeling rhythm.
    label: 'Triple tap',
    description: 'Three quick taps. The most noticeable rhythm.',
    pattern: [110, 110, 110, 110, 110],
  },
]

export function getAudioCue(id: AudioCueId): AudioCue {
  return audioCues.find((c) => c.id === id) ?? audioCues[0]
}

export function getHapticPattern(id: HapticPatternId): HapticPattern {
  return hapticPatterns.find((p) => p.id === id) ?? hapticPatterns[0]
}

/**
 * Illustrative event categories the user can customise (layer B).
 * These are EXAMPLE categories for the concept, not a validated taxonomy, and
 * the prototype never claims to actually detect them. "emergency" is critical
 * and can never be suppressed by a mode.
 */
export interface EventCategory {
  id: EventCategoryId
  label: string
  description: string
  /** True for the critical category, which bypasses routine suppression. */
  critical: boolean
}

export const eventCategories: EventCategory[] = [
  {
    id: 'cyclist',
    label: 'Bicycle bell / cyclist',
    description:
      'A simulated rear-approach cue from the sensor clip, such as a cyclist behind you. Not a confirmation of any collision risk.',
    critical: false,
  },
  {
    id: 'traffic',
    label: 'Relevant road traffic',
    description:
      'A simulated cue for traffic assumed relevant to your path. Relevance is researcher-set in this prototype, not measured.',
    critical: false,
  },
  {
    id: 'emergency',
    label: 'Emergency sounds',
    description:
      'A simulated cue for sirens and similar urgent sounds. Treated as critical: always alerts, and cannot be silenced by a mode.',
    critical: true,
  },
]

/** Routine categories, narrowed so their ids are RoutineCategoryId. */
export const routineCategories = eventCategories.filter(
  (c): c is EventCategory & { id: RoutineCategoryId } => !c.critical,
)

export function getEventCategory(id: EventCategoryId): EventCategory {
  return eventCategories.find((c) => c.id === id) ?? eventCategories[0]
}

/**
 * Context modes as scenario-based listening profiles (layer C).
 * The defaults are sensible examples only — NOT validated by user testing.
 */
const contextModes: Record<ContextModeId, ContextMode> = {
  walking: {
    id: 'walking',
    label: 'Walking',
    description: 'Out on foot in the city.',
    purpose:
      'Stay aware of nearby cyclists and relevant traffic while you walk.',
    enabledCategories: { cyclist: true, traffic: true },
    preferredChannel: 'inherit',
    ducking: 'reduce',
  },
  transit: {
    id: 'transit',
    label: 'Transit',
    description: 'On a bus, train or tube.',
    purpose:
      'Fewer street-level alerts. Cyclist and traffic cues are muted since you are not on foot.',
    enabledCategories: { cyclist: false, traffic: false },
    preferredChannel: 'inherit',
    ducking: 'reduce',
  },
  stationary: {
    id: 'stationary',
    label: 'Stationary',
    description: 'Sitting or standing still.',
    purpose:
      'Relax with minimal interruptions. Routine cues are off; only emergencies get through.',
    enabledCategories: { cyclist: false, traffic: false },
    preferredChannel: 'inherit',
    ducking: 'none',
  },
}

/** Default per-event overrides: all inherit (disabled) to start. */
const defaultOverrides: Record<EventCategoryId, import('../types').EventOverride> = {
  cyclist: { enabled: false },
  traffic: { enabled: false },
  emergency: { enabled: false },
}

/** The initial, simulated app state used when the prototype loads. */
export const defaultAppState: AppState = {
  earbuds: {
    connected: true,
    batteryPercent: 78,
    deviceName: 'Aware Buds',
  },
  sensorClip: {
    connected: false,
    deviceName: 'Aware Clip',
    placement: 'Clips to a bag strap or collar, facing behind you.',
  },
  alerts: {
    channel: 'combined',
    intensity: 'standard',
    volume: 60,
    audioCue: 'chime',
    hapticPattern: 'double',
    hapticSide: 'both',
  },
  overrides: defaultOverrides,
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

/** The kind of step a scenario performs. */
export type ScenarioKind = 'event' | 'context-change'

/**
 * Scripted scenarios for a controlled, indoor evaluation. Each is manually
 * triggered. Event scenarios run through the shared resolution hierarchy, so
 * what the user configures genuinely changes the outcome. The copy is written
 * as a scripted assumption — never a claim of real-world detection.
 */
export interface Scenario {
  id: 'cyclist' | 'traffic' | 'sensor-off' | 'transit'
  letter: 'A' | 'B' | 'C' | 'D'
  title: string
  /** The simulated situation the facilitator reads out / the user imagines. */
  situation: string
  /** What the (simulated) system "detects". */
  detectedEvent: string
  /**
   * The simulated input source for step 2 of the pipeline, e.g. the sensor
   * clip or an assumed detection. Framed as researcher-controlled simulation.
   */
  source: string
  kind: ScenarioKind
  /** For an event scenario, which category it belongs to. */
  category?: EventCategoryId
  /**
   * Whether this scenario depends on the rear-approach sensor clip. If the
   * clip is simulated as disconnected, a sensor-dependent scenario cannot run
   * a detection-based alert.
   */
  requiresSensor?: boolean
  /**
   * For a traffic-style scenario, whether it is assumed relevant to the path.
   * An irrelevant routine event never alerts, independent of settings.
   */
  relevant?: boolean
  /** For a context-change scenario, the mode it switches to. */
  switchesTo?: ContextModeId
}

export const scenarios: Scenario[] = [
  {
    id: 'cyclist',
    letter: 'A',
    title: 'Approaching cyclist',
    situation:
      'You are walking and listening to music. A researcher triggers a simulated rear-approach event.',
    detectedEvent: 'Approaching cyclist (rear)',
    source: 'Sensor clip (simulated rear-approach input)',
    kind: 'event',
    category: 'cyclist',
    requiresSensor: true,
    relevant: true,
  },
  {
    id: 'traffic',
    letter: 'B',
    title: 'Passing traffic',
    situation:
      'Vehicles pass on a nearby road. The researcher marks this as not on your path.',
    detectedEvent: 'Passing traffic',
    source: 'Assumed detection (classified not relevant)',
    kind: 'event',
    category: 'traffic',
    relevant: false,
  },
  {
    id: 'sensor-off',
    letter: 'C',
    title: 'Rear sensing check',
    situation:
      'A researcher triggers a rear-approach event to show what happens when the sensor clip is unavailable.',
    detectedEvent: 'Approaching cyclist (rear)',
    source: 'Sensor clip (required)',
    kind: 'event',
    category: 'cyclist',
    requiresSensor: true,
    relevant: true,
  },
  {
    id: 'transit',
    letter: 'D',
    title: 'Entering public transport',
    situation: 'You board a bus or train. The researcher switches the context.',
    detectedEvent: 'Context change: Walking → Transit',
    source: 'Companion app (manual context switch)',
    kind: 'context-change',
    switchesTo: 'transit',
  },
]
