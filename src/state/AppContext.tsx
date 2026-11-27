import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  type ReactNode,
} from 'react'
import type {
  AlertChannel,
  AlertIntensity,
  AppState,
  ContextModeId,
  EventPriority,
} from '../types'
import { defaultAppState } from './defaults'

/** Actions that can update the shared prototype state. */
type Action =
  | { type: 'TOGGLE_CONNECTION' }
  | { type: 'SET_ALERT_CHANNEL'; channel: AlertChannel }
  | { type: 'SET_ALERT_INTENSITY'; intensity: AlertIntensity }
  | { type: 'SET_VOLUME'; volume: number }
  | { type: 'SET_ACTIVE_CONTEXT'; context: ContextModeId }
  | { type: 'TOGGLE_CONTEXT_NOTIFICATIONS'; context: ContextModeId }
  | { type: 'SET_CONTEXT_MIN_PRIORITY'; context: ContextModeId; priority: EventPriority }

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
    case 'SET_ACTIVE_CONTEXT':
      return { ...state, activeContext: action.context }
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

interface AppContextValue {
  state: AppState
  dispatch: React.Dispatch<Action>
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, defaultAppState)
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
