import type {
  AlertChannel,
  AlertPreferences,
  AppState,
  ContextMode,
  DuckingBehaviour,
  EventCategoryId,
  EventOverride,
} from '../types'
import { getEventCategory } from '../state/defaults'

/**
 * The result of resolving a single event against the full settings hierarchy.
 */
export interface ResolvedAlert {
  /** Whether an alert actually fires. */
  fires: boolean
  /** The concrete preferences to play if it fires (channel/cue/pattern/etc). */
  prefs: AlertPreferences
  /** Audio ducking to apply (from the active mode; none for a non-firing alert). */
  ducking: DuckingBehaviour
  /** Which layer decided the modality: default | mode | event | critical. */
  source: 'default' | 'mode' | 'event' | 'critical'
  /** Whether this event is the critical (emergency) category. */
  critical: boolean
  /** Plain-language explanation of the decision, for the UI. */
  reason: string
}

/**
 * Resolve how an event of `category` should alert, given the full app state.
 *
 * PRECEDENCE (highest wins):
 *   1. Critical handling — emergency always fires; never suppressed by a mode.
 *   2. Event-specific override — a customised category wins on modality/cue/etc.
 *   3. Context-mode preference — the active mode's modality + ducking, and
 *      whether the (routine) category is enabled at all in this mode.
 *   4. Default preference — the global fallback.
 *
 * `relevant` lets a routine event be assumed off-path (e.g. adjacent traffic);
 * an irrelevant routine event never fires regardless of settings.
 */
export function resolveAlert(
  category: EventCategoryId,
  state: AppState,
  relevant = true,
): ResolvedAlert {
  const { alerts: def, overrides, contexts, activeContext } = state
  const mode = contexts[activeContext]
  const override = overrides[category]
  const isCritical = getEventCategory(category).critical

  // Start from the DEFAULT layer, then apply higher layers in order.
  let channel: AlertChannel = def.channel
  let source: ResolvedAlert['source'] = 'default'

  // Layer C: the mode may force a modality (unless it inherits).
  if (mode.preferredChannel !== 'inherit') {
    channel = mode.preferredChannel
    source = 'mode'
  }

  // Layer B: an enabled event override wins on modality.
  const ov = override.enabled ? override : null
  if (ov?.channel) {
    channel = ov.channel
    source = 'event'
  }

  const prefs: AlertPreferences = {
    channel,
    intensity: ov?.intensity ?? def.intensity,
    volume: def.volume,
    audioCue: ov?.audioCue ?? def.audioCue,
    hapticPattern: ov?.hapticPattern ?? def.hapticPattern,
    hapticSide: ov?.hapticSide ?? def.hapticSide,
  }

  // Layer 1: critical events always fire and ignore routine suppression.
  if (isCritical) {
    return {
      fires: true,
      prefs,
      // Emergencies briefly take over the audio regardless of mode ducking.
      ducking: 'pause',
      source: ov ? 'event' : 'critical',
      critical: true,
      reason: ov
        ? 'Emergency — always alerts. Using your custom emergency feedback.'
        : 'Emergency — always alerts and is never silenced by a mode.',
    }
  }

  // Routine events: must be relevant AND enabled in the active mode.
  if (!relevant) {
    return {
      fires: false,
      prefs,
      ducking: 'none',
      source,
      critical: false,
      reason:
        'Assumed not relevant to your path, so no routine alert is triggered.',
    }
  }

  const enabled = isCategoryEnabledInMode(mode, category)
  if (!enabled) {
    return {
      fires: false,
      prefs,
      ducking: 'none',
      source,
      critical: false,
      reason: `${mode.label} mode has “${getEventCategory(category).label}” turned off, so this cue stays silent.`,
    }
  }

  return {
    fires: true,
    prefs,
    ducking: mode.ducking,
    source,
    critical: false,
    reason: reasonForSource(source, mode),
  }
}

function isCategoryEnabledInMode(
  mode: ContextMode,
  category: EventCategoryId,
): boolean {
  if (category === 'emergency') return true
  return mode.enabledCategories[category] === true
}

function reasonForSource(
  source: ResolvedAlert['source'],
  mode: ContextMode,
): string {
  switch (source) {
    case 'event':
      return 'Using your event-specific setting for this category.'
    case 'mode':
      return `Using ${mode.label} mode's preferred feedback.`
    default:
      return 'Using your default feedback preference.'
  }
}

/** Does an event override actually change anything versus inheriting? */
export function overrideIsActive(ov: EventOverride): boolean {
  return (
    ov.enabled &&
    (ov.channel != null ||
      ov.audioCue != null ||
      ov.hapticPattern != null ||
      ov.intensity != null)
  )
}
