import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import type {
  AlertChannel,
  AlertIntensity,
  AppState,
  AudioCueId,
  ContextMode,
  ContextModeId,
  DuckingBehaviour,
  HapticPatternId,
  HapticSide,
  InheritableChannel,
  RoutineCategoryId,
} from '../types'
import { defaultAppState } from './defaults'

/** Actions that can update the shared prototype state. */
type Action =
  | { type: 'TOGGLE_CONNECTION' }
  | { type: 'TOGGLE_SENSOR_CONNECTION' }
  // Layer A — default preference
  | { type: 'SET_ALERT_CHANNEL'; channel: AlertChannel }
  | { type: 'SET_ALERT_INTENSITY'; intensity: AlertIntensity }
  | { type: 'SET_VOLUME'; volume: number }
  | { type: 'SET_AUDIO_CUE'; cue: AudioCueId }
  | { type: 'SET_HAPTIC_PATTERN'; pattern: HapticPatternId }
  | { type: 'SET_HAPTIC_SIDE'; side: HapticSide }
  // Layer C — context modes
  | { type: 'SET_ACTIVE_CONTEXT'; context: ContextModeId }
  | {
      type: 'TOGGLE_MODE_CATEGORY'
      context: ContextModeId
      category: RoutineCategoryId
    }
  | { type: 'SET_MODE_CHANNEL'; context: ContextModeId; channel: InheritableChannel }
  | { type: 'SET_MODE_DUCKING'; context: ContextModeId; ducking: DuckingBehaviour }
  | { type: 'RESET_ALL' }

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'TOGGLE_CONNECTION':
      return {
        ...state,
        earbuds: { ...state.earbuds, connected: !state.earbuds.connected },
      }
    case 'TOGGLE_SENSOR_CONNECTION':
      return {
        ...state,
        sensorClip: {
          ...state.sensorClip,
          connected: !state.sensorClip.connected,
        },
      }
    case 'SET_ALERT_CHANNEL':
      return { ...state, alerts: { ...state.alerts, channel: action.channel } }
    case 'SET_ALERT_INTENSITY':
      return { ...state, alerts: { ...state.alerts, intensity: action.intensity } }
    case 'SET_VOLUME':
      return {
        ...state,
        alerts: { ...state.alerts, volume: clamp(action.volume, 0, 100) },
      }
    case 'SET_AUDIO_CUE':
      return { ...state, alerts: { ...state.alerts, audioCue: action.cue } }
    case 'SET_HAPTIC_PATTERN':
      return {
        ...state,
        alerts: { ...state.alerts, hapticPattern: action.pattern },
      }
    case 'SET_HAPTIC_SIDE':
      return {
        ...state,
        alerts: { ...state.alerts, hapticSide: action.side },
      }
    case 'SET_ACTIVE_CONTEXT':
      return { ...state, activeContext: action.context }
    case 'TOGGLE_MODE_CATEGORY': {
      const ctx = state.contexts[action.context]
      return {
        ...state,
        contexts: {
          ...state.contexts,
          [action.context]: {
            ...ctx,
            enabledCategories: {
              ...ctx.enabledCategories,
              [action.category]: !ctx.enabledCategories[action.category],
            },
          },
        },
      }
    }
    case 'SET_MODE_CHANNEL': {
      const ctx = state.contexts[action.context]
      return {
        ...state,
        contexts: {
          ...state.contexts,
          [action.context]: { ...ctx, preferredChannel: action.channel },
        },
      }
    }
    case 'SET_MODE_DUCKING': {
      const ctx = state.contexts[action.context]
      return {
        ...state,
        contexts: {
          ...state.contexts,
          [action.context]: { ...ctx, ducking: action.ducking },
        },
      }
    }
    case 'RESET_ALL':
      // Restore every preference to its default. Used by the reset control
      // so a facilitator can return to a known baseline between participants.
      return defaultAppState
    default:
      return state
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

const STORAGE_KEY = 'smart-earbuds-prototype-state'

/**
 * Schema version for the persisted state. Bump this whenever the AppState
 * shape changes in a way that older saved data cannot safely satisfy. On load,
 * state saved under a different version is discarded in favour of the current
 * defaults — this prevents a stale/incompatible saved shape (e.g. an old
 * `activeContext` value, or context modes lacking the newer per-category
 * fields) from crashing a screen that reads those fields.
 */
const STATE_VERSION = 4

interface PersistedState {
  version: number
  state: AppState
}

/** True only if a context mode object has all the fields current screens read. */
function isValidMode(m: unknown): m is ContextMode {
  const mode = m as Partial<ContextMode> | null
  return (
    !!mode &&
    typeof mode.label === 'string' &&
    typeof mode.purpose === 'string' &&
    !!mode.enabledCategories &&
    typeof mode.preferredChannel === 'string' &&
    typeof mode.ducking === 'string'
  )
}

/**
 * Load persisted state from localStorage. Validates the version and the
 * critical invariants (every context mode well-formed; activeContext points at
 * a real mode). Anything missing or incompatible falls back to defaults, so a
 * returning visitor with old data always gets a working app rather than a
 * blank screen.
 */
function loadInitialState(): AppState {
  if (typeof window === 'undefined') return defaultAppState
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultAppState

    const parsed = JSON.parse(raw) as Partial<PersistedState>
    // Discard any state from an older/unknown schema version.
    if (!parsed || parsed.version !== STATE_VERSION || !parsed.state) {
      return defaultAppState
    }
    const s = parsed.state

    // Deep-merge each context mode over its default so missing fields are
    // always present, and drop anything that still isn't a valid mode.
    const contexts = { ...defaultAppState.contexts }
    for (const id of Object.keys(defaultAppState.contexts) as ContextModeId[]) {
      const merged = { ...defaultAppState.contexts[id], ...s.contexts?.[id] }
      contexts[id] = isValidMode(merged) ? merged : defaultAppState.contexts[id]
    }

    // Guard activeContext against stale/unknown keys.
    const activeContext: ContextModeId =
      s.activeContext && s.activeContext in contexts
        ? s.activeContext
        : defaultAppState.activeContext

    return {
      ...defaultAppState,
      ...s,
      // Keep persisted connection state, but always take the device names and
      // placement from defaults so a product rename (e.g. → "Nudge") reaches
      // returning users rather than showing a stale saved name.
      earbuds: {
        ...defaultAppState.earbuds,
        connected: s.earbuds?.connected ?? defaultAppState.earbuds.connected,
        batteryPercent:
          s.earbuds?.batteryPercent ?? defaultAppState.earbuds.batteryPercent,
      },
      sensorClip: {
        ...defaultAppState.sensorClip,
        connected:
          s.sensorClip?.connected ?? defaultAppState.sensorClip.connected,
      },
      alerts: { ...defaultAppState.alerts, ...s.alerts },
      // Migration: event-specific overrides were retired from the UI. Always
      // reset them to the (disabled) defaults so no legacy enabled override
      // persisted from an older build can still affect the Try preview. All
      // other saved preferences (modality, cue, pattern, contexts, …) are kept.
      overrides: defaultAppState.overrides,
      contexts,
      activeContext,
    }
  } catch {
    return defaultAppState
  }
}

interface AppContextValue {
  state: AppState
  dispatch: React.Dispatch<Action>
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState)

  useEffect(() => {
    try {
      const envelope: PersistedState = { version: STATE_VERSION, state }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
    } catch {
      // Storage may be unavailable (private mode); preferences still persist
      // in memory for the running session.
    }
  }, [state])

  const value = useMemo(() => ({ state, dispatch }), [state])
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

/** Access the shared prototype state and dispatcher. */
export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext)
  if (!ctx) {
    throw new Error('useAppState must be used within an AppProvider')
  }
  return ctx
}
