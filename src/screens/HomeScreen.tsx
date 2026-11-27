import { Link } from 'react-router-dom'
import { Badge, Card, CardHeader, SimulatedLabel, Toggle } from '../components/ui'
import { useAppState } from '../state/AppContext'
import { ScreenIntro } from './ScreenIntro'

export function HomeScreen() {
  const { state, dispatch } = useAppState()
  const { earbuds, activeContext, contexts, alerts } = state
  const activeMode = contexts[activeContext]

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Set up your earbuds before you head out. This is an interactive concept
        prototype — connection and sensing are simulated.
      </ScreenIntro>

      {/* Earbud status */}
      <Card>
        <CardHeader
          title={earbuds.deviceName}
          subtitle={earbuds.connected ? 'Connected' : 'Disconnected'}
          action={<SimulatedLabel />}
        />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-2xl font-semibold text-ink-900">
                {earbuds.connected ? `${earbuds.batteryPercent}%` : '—'}
              </p>
              <p className="text-xs text-ink-500">Battery</p>
            </div>
            <Badge tone={earbuds.connected ? 'success' : 'neutral'}>
              {earbuds.connected ? 'Paired' : 'Not paired'}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-ink-500">Connection</span>
            <Toggle
              checked={earbuds.connected}
              onChange={() => dispatch({ type: 'TOGGLE_CONNECTION' })}
              label="Toggle simulated earbud connection"
            />
          </div>
        </div>
      </Card>

      {/* Active context mode */}
      <Card>
        <CardHeader title="Current context" action={<SimulatedLabel />} />
        <div className="flex items-center justify-between">
          <div>
            <p className="text-lg font-semibold text-ink-900">{activeMode.label}</p>
            <p className="mt-0.5 text-sm text-ink-500">{activeMode.description}</p>
          </div>
          <Link
            to="/contexts"
            className="rounded-pill border border-ink-200 bg-white px-3 py-1.5 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50"
          >
            Change
          </Link>
        </div>
      </Card>

      {/* Quick access */}
      <Card>
        <CardHeader title="Quick settings" />
        <div className="grid grid-cols-2 gap-3">
          <QuickLink to="/alerts" title="Alerts" value={labelForChannel(alerts.channel)} />
          <QuickLink
            to="/contexts"
            title="Context"
            value={activeMode.label}
          />
        </div>
      </Card>
    </div>
  )
}

function QuickLink({ to, title, value }: { to: string; title: string; value: string }) {
  return (
    <Link
      to={to}
      className="rounded-card border border-ink-200 bg-ink-50 p-3 transition-colors hover:bg-ink-100"
    >
      <p className="text-xs text-ink-500">{title}</p>
      <p className="mt-1 text-sm font-semibold text-ink-900">{value}</p>
    </Link>
  )
}

function labelForChannel(channel: string): string {
  switch (channel) {
    case 'audio':
      return 'Audio'
    case 'haptic':
      return 'Haptic'
    default:
      return 'Combined'
  }
}
