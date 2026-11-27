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
  ContextModeId,
  EventPriority,
  HapticPatternId,
} from '../types'
import { defaultAppState } from './defaults'

/** Actions that can update the shared prototype state. */
type Action =
  | { type: 'TOGGLE_CONNECTION' }
  | { type: 'SET_ALERT_CHANNEL'; channel: AlertChannel }
  | { type: 'SET_ALERT_INTENSITY'; intensity: AlertIntensity }
  | { type: 'SET_VOLUME'; volume: number }
  | { type: 'SET_AUDIO_CUE'; cue: AudioCueId }
  | { type: 'SET_HAPTIC_PATTERN'; pattern: HapticPatternId }
  | { type: 'SET_ACTIVE_CONTEXT'; context: ContextModeId }
  | { type: 'TOGGLE_CONTEXT_NOTIFICATIONS'; context: ContextModeId }
  | { type: 'SET_CONTEXT_MIN_PRIORITY'; context: ContextModeId; priority: EventPriority }
  | { type: 'RESET_ALL' }

function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'TOGGLE_CONNECTION':
      return {
        ...state,
        earbuds: { ...state.earbuds, connected: !state.earbuds.connected },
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
    case 'SET_ACTIVE_CONTEXT':
      return { ...state, activeContext: action.context }
    case 'RESET_ALL':
      // Restore every preference to its default. Used by the reset control
      // so a facilitator can return to a known baseline between participants.
      return defaultAppState
    case 'TOGGLE_CONTEXT_NOTIFICATIONS': {
      const ctx = state.contexts[action.context]
      return {
        ...state,
        contexts: {
          ...state.contexts,
          [action.context]: {
            ...ctx,
            notificationsEnabled: !ctx.notificationsEnabled,
          },
        },
      }
    }
    case 'SET_CONTEXT_MIN_PRIORITY': {
      const ctx = state.contexts[action.context]
      return {
        ...state,
        contexts: {
          ...state.contexts,
          [action.context]: { ...ctx, minPriority: action.priority },
        },
      }
    }
    default:
      return state
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

const STORAGE_KEY = 'smart-earbuds-prototype-state'

/**
 * Load persisted state from localStorage, merged over the defaults so new
 * fields added in later versions still have sensible values. Persistence
 * keeps prototype settings across a page refresh; in-session navigation is
 * already covered by React context.
 */
function loadInitialState(): AppState {
  if (typeof window === 'undefined') return defaultAppState
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultAppState
    const parsed = JSON.parse(raw) as Partial<AppState>
    return {
      ...defaultAppState,
      ...parsed,
      earbuds: { ...defaultAppState.earbuds, ...parsed.earbuds },
      alerts: { ...defaultAppState.alerts, ...parsed.alerts },
      contexts: { ...defaultAppState.contexts, ...parsed.contexts },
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
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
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
