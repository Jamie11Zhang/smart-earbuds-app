import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAppState } from '../state/AppContext'
import { audioCues, hapticPatterns, simulatedEvents } from '../state/defaults'
import { meetsThreshold, priorityLabel } from '../lib/priority'
import { intensityProfile } from '../lib/intensity'
import { useAlertPlayback } from '../lib/useAlertPlayback'
import type { SimulatedEvent } from '../types'
import { Badge, Button, Card, CardHeader, SimulatedLabel } from '../components/ui'
import { HapticVisualizer } from '../components/HapticVisualizer'
import { PlayIcon } from '../components/ui/Icon'
import { cn } from '../lib/cn'
import { ScreenIntro } from './ScreenIntro'

interface Outcome {
  event: SimulatedEvent
  notified: boolean
  reason: string
}

export function DemoScreen() {
  const { state } = useAppState()
  const { alerts, activeContext, contexts } = state
  const mode = contexts[activeContext]
  const { preview, hapticActive } = useAlertPlayback()
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const hapticEnabled = alerts.channel === 'haptic' || alerts.channel === 'combined'

  function trigger(event: SimulatedEvent) {
    // Decide whether this event would notify under the active context rules.
    let notified = true
    let reason = ''
    if (!mode.notificationsEnabled) {
      notified = false
      reason = `${mode.label} mode has notifications switched off, so this event stays silent.`
    } else if (!meetsThreshold(event.priority, mode.minPriority)) {
      notified = false
      reason = `${mode.label} mode only alerts for ${priorityLabel[
        mode.minPriority
      ].toLowerCase()}-priority events or above. This event is ${priorityLabel[
        event.priority
      ].toLowerCase()} priority, so it is filtered out.`
    } else {
      reason = `Alerting with your ${describeChannel()} at ${intensityProfile[
        alerts.intensity
      ].label.toLowerCase()} intensity.`
      preview(alerts)
    }
    setOutcome({ event, notified, reason })
  }

  function describeChannel(): string {
    const cue = audioCues.find((c) => c.id === alerts.audioCue)?.label ?? 'sound'
    const pat =
      hapticPatterns.find((p) => p.id === alerts.hapticPattern)?.label ?? 'vibration'
    switch (alerts.channel) {
      case 'audio':
        return `"${cue}" sound`
      case 'haptic':
        return `"${pat}" vibration`
      default:
        return `"${cue}" sound and "${pat}" vibration`
    }
  }

  return (
    <div className="space-y-4">
      <ScreenIntro>
        Trigger a simulated event and see how your current settings shape the
        result. Every event here is triggered by you — the app does not detect
        anything in the real world.
      </ScreenIntro>

      {/* Current settings summary, so the link to Alerts is clear */}
      <Card compact className="bg-ink-50">
        <div className="flex items-center justify-between gap-3">
          <div className="text-sm">
            <p className="font-medium text-ink-800">Using your settings</p>
            <p className="mt-0.5 text-ink-500">
              {mode.label} mode · {describeChannel()}
            </p>
          </div>
          <Link
            to="/alerts"
            className="rounded-pill border border-ink-200 bg-white px-3 py-1.5 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50"
          >
            Edit
          </Link>
        </div>
      </Card>

      {/* Event triggers */}
      <Card>
        <CardHeader title="Simulated events" action={<SimulatedLabel />} />
        <div className="space-y-2">
          {simulatedEvents.map((event) => (
            <button
              key={event.id}
              type="button"
              onClick={() => trigger(event)}
              className={cn(
                'flex w-full items-center justify-between gap-3 rounded-card border p-3 text-left transition-colors',
                outcome?.event.id === event.id
                  ? 'border-brand-400 bg-brand-50'
                  : 'border-ink-200 bg-white hover:bg-ink-50',
              )}
            >
              <span>
                <span className="block text-sm font-semibold text-ink-900">
                  {event.label}
                </span>
                <span className="block text-xs text-ink-500">
                  {event.description}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <Badge
                  tone={
                    event.priority === 'high'
                      ? 'alert'
                      : event.priority === 'medium'
                        ? 'brand'
                        : 'neutral'
                  }
                >
                  {priorityLabel[event.priority]}
                </Badge>
                <span className="text-ink-400">
                  <PlayIcon />
                </span>
              </span>
            </button>
          ))}
        </div>
      </Card>

      {/* Outcome */}
      {outcome && (
        <Card
          className={cn(
            outcome.notified ? 'border-brand-300 bg-brand-50' : 'border-ink-200',
          )}
        >
          <CardHeader
            title={outcome.notified ? 'Alert delivered' : 'No alert'}
            subtitle={outcome.event.label}
            action={<SimulatedLabel />}
          />
          <div className="flex items-center justify-between gap-4">
            <p className="flex-1 text-sm text-ink-700">{outcome.reason}</p>
            {outcome.notified && hapticEnabled && (
              <HapticVisualizer active={hapticActive} size="sm" />
            )}
          </div>
          {outcome.notified && (
            <Button
              variant="secondary"
              size="sm"
              className="mt-4"
              onClick={() => preview(alerts)}
            >
              <PlayIcon /> Replay alert
            </Button>
          )}
        </Card>
      )}
    </div>
  )
}
