import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, SimulatedLabel, Toggle } from '../components/ui'
import { ChevronIcon } from '../components/ui/Icon'
import { useAppState } from '../state/AppContext'
import { channelLabel } from '../lib/describe'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

export function HomeScreen() {
  const { state, dispatch } = useAppState()
  const { earbuds, sensorClip, activeContext, contexts, alerts } = state
  const activeMode = contexts[activeContext]

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Your Aware Buds system. Connection and sensing are simulated.
      </ScreenIntro>

      {/* A. EARBUDS — feedback device */}
      <DeviceCard
        name={earbuds.deviceName}
        role="Audio + haptic feedback"
        connected={earbuds.connected}
        onToggle={() => dispatch({ type: 'TOGGLE_CONNECTION' })}
        toggleLabel="Toggle simulated earbud connection"
      >
        <div className="flex items-center gap-2 border-t border-ink-100 pt-3 text-sm">
          <span className="text-ink-500">Feedback</span>
          <Badge tone="brand">{channelLabel(alerts)}</Badge>
          {earbuds.connected && (
            <span className="ml-auto text-ink-500">
              Battery {earbuds.batteryPercent}%
            </span>
          )}
        </div>
      </DeviceCard>

      {/* B. SENSOR CLIP — sensing device (kept visually distinct) */}
      <DeviceCard
        name={sensorClip.deviceName}
        role="Proposed rear-approach sensing"
        connected={sensorClip.connected}
        onToggle={() => dispatch({ type: 'TOGGLE_SENSOR_CONNECTION' })}
        toggleLabel="Toggle simulated sensor clip connection"
      >
        <PlacementDetail placement={sensorClip.placement} />
      </DeviceCard>

      {/* C. CURRENT CONTEXT */}
      <Card>
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex items-center gap-2">
              <h2 className="text-sm font-medium text-ink-500">Current context</h2>
              <SimulatedLabel />
            </div>
            <p className="text-lg font-semibold text-ink-900">{activeMode.label}</p>
            <p className="mt-0.5 text-sm text-ink-500">{activeMode.description}</p>
          </div>
          <Link
            to="/contexts"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-pill border border-ink-200 bg-white px-4 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50"
          >
            Change
          </Link>
        </div>
      </Card>

      {/* D. NAVIGATION */}
      <nav aria-label="Manage your system">
        <h2 className="mb-2 px-1 text-sm font-semibold text-ink-700">Manage</h2>
        <div className="space-y-2">
          <NavRow to="/alerts" title="Alert Customisation" summary={channelLabel(alerts)} />
          <NavRow to="/contexts" title="Context Modes" summary={activeMode.label} />
          <NavRow to="/demo" title="Try Alerts" summary="Preview how alerts feel" />
        </div>
      </nav>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* A compact device card with a simulated connection toggle           */
/* ------------------------------------------------------------------ */

function DeviceCard({
  name,
  role,
  connected,
  onToggle,
  toggleLabel,
  children,
}: {
  name: string
  role: string
  connected: boolean
  onToggle: () => void
  toggleLabel: string
  children?: React.ReactNode
}) {
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-0.5 flex items-center gap-2">
            <h2 className="text-base font-semibold text-ink-900">{name}</h2>
            <SimulatedLabel />
          </div>
          <p className="text-sm text-ink-500">{role}</p>
          <div className="mt-1.5">
            <Badge tone={connected ? 'success' : 'neutral'}>
              {connected ? 'Connected' : 'Not connected'}
            </Badge>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Toggle checked={connected} onChange={onToggle} label={toggleLabel} />
          <span className="text-xs text-ink-400">Connection</span>
        </div>
      </div>
      {children && <div className="mt-3">{children}</div>}
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Progressive disclosure for optional device (placement) info         */
/* ------------------------------------------------------------------ */

function PlacementDetail({ placement }: { placement: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-t border-ink-100 pt-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 text-left text-sm text-ink-600"
      >
        <span>Placement</span>
        <ChevronIcon open={open} />
      </button>
      {open && <p className="pb-1 text-sm text-ink-500">{placement}</p>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* A navigation row to a management screen                             */
/* ------------------------------------------------------------------ */

function NavRow({
  to,
  title,
  summary,
}: {
  to: string
  title: string
  summary: string
}) {
  return (
    <Link
      to={to}
      className={cn(
        'flex min-h-[56px] items-center justify-between gap-3 rounded-card border border-ink-200 bg-white px-4 py-3',
        'transition-colors hover:bg-ink-50',
      )}
    >
      <span>
        <span className="block text-sm font-semibold text-ink-900">{title}</span>
        <span className="block text-xs text-ink-500">{summary}</span>
      </span>
      <span aria-hidden className="-rotate-90 text-ink-400">
        <ChevronIcon />
      </span>
    </Link>
  )
}
