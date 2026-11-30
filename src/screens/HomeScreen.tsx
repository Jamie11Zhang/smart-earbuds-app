import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, Toggle } from '../components/ui'
import { ChevronIcon } from '../components/ui/Icon'
import { useAppState } from '../state/AppContext'
import { channelLabel } from '../lib/describe'
import { cn } from '../lib/cn'

export function HomeScreen() {
  const { state, dispatch } = useAppState()
  const { earbuds, sensorClip, activeContext, contexts, alerts } = state
  const activeMode = contexts[activeContext]

  return (
    <div className="space-y-5">
      {/* 1. CURRENT LISTENING CONTEXT */}
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wide text-ink-400 uppercase">
              Listening now
            </p>
            <p className="mt-1 text-xl font-semibold text-ink-900">
              {activeMode.label}
            </p>
            <p className="mt-0.5 text-sm text-ink-500">{activeMode.description}</p>
          </div>
          <Link
            to="/contexts"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-pill border border-ink-200 bg-white px-4 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50"
          >
            Change
          </Link>
        </div>
        <div className="mt-3 flex items-center gap-2 border-t border-ink-100 pt-3 text-sm">
          <span className="text-ink-500">Default feedback</span>
          <Badge tone="brand">{channelLabel(alerts)}</Badge>
        </div>
      </Card>

      {/* 2. YOUR DEVICES */}
      <section aria-labelledby="devices-heading">
        <h2
          id="devices-heading"
          className="mb-2 px-1 text-sm font-semibold text-ink-700"
        >
          Your devices
        </h2>
        <div className="space-y-3">
          {/* Aware Buds — feedback device */}
          <DeviceCard
            name={earbuds.deviceName}
            role="Plays your audio and haptic alerts"
            connected={earbuds.connected}
            onToggle={() => dispatch({ type: 'TOGGLE_CONNECTION' })}
            toggleLabel="Toggle simulated earbud connection"
          >
            <div className="flex items-center gap-2 border-t border-ink-100 pt-3 text-sm">
              <span className="text-ink-500">Feedback</span>
              <Badge tone="brand">{channelLabel(alerts)}</Badge>
            </div>
          </DeviceCard>

          {/* Aware Clip — sensing device */}
          <DeviceCard
            name={sensorClip.deviceName}
            role="Proposed rear-approach sensing"
            connected={sensorClip.connected}
            onToggle={() => dispatch({ type: 'TOGGLE_SENSOR_CONNECTION' })}
            toggleLabel="Toggle simulated sensor clip connection"
          >
            {!sensorClip.connected && (
              <div className="flex items-center justify-between gap-3 border-t border-ink-100 pt-3">
                <p className="text-xs text-ink-500">
                  Connect the clip to enable rear-approach cues. You can still
                  preview alerts without it.
                </p>
                <Button
                  size="sm"
                  onClick={() => dispatch({ type: 'TOGGLE_SENSOR_CONNECTION' })}
                >
                  Set up
                </Button>
              </div>
            )}
            <PlacementDetail placement={sensorClip.placement} />
          </DeviceCard>
        </div>
      </section>

      {/* 3. YOUR PREFERENCES */}
      <nav aria-label="Your preferences">
        <h2 className="mb-2 px-1 text-sm font-semibold text-ink-700">
          Your preferences
        </h2>
        <div className="space-y-2">
          <NavRow
            to="/alerts"
            title="Alert Customisation"
            summary={`Default: ${channelLabel(alerts)}`}
          />
          <NavRow
            to="/contexts"
            title="Context Modes"
            summary={`Active: ${activeMode.label}`}
          />
          <NavRow
            to="/demo"
            title="Try Alerts"
            summary="Preview how alerts feel"
          />
        </div>
      </nav>

      {/* Unobtrusive prototype note */}
      <p className="px-1 text-center text-xs text-ink-400">
        Device connections and environmental sensing are simulated in this
        prototype.
      </p>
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
          <h3 className="text-base font-semibold text-ink-900">{name}</h3>
          <p className="mt-0.5 text-sm text-ink-500">{role}</p>
          <div className="mt-1.5">
            <Badge tone={connected ? 'success' : 'neutral'}>
              {connected ? 'Connected' : 'Not connected'}
            </Badge>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Toggle checked={connected} onChange={onToggle} label={toggleLabel} />
          <span className="text-xs text-ink-400">Simulated</span>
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
