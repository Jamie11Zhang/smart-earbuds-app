import { cn } from '../../lib/cn'

/**
 * A consistent "Simulated" tag. Use this anywhere the prototype fakes a
 * capability (earbud connection, context sensing, environmental events)
 * so the behaviour is never mistaken for real detection.
 */
export function SimulatedLabel({
  className,
  text = 'Simulated',
}: {
  className?: string
  text?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill border border-dashed border-ink-300',
        'bg-ink-50 px-2 py-0.5 text-[11px] font-medium tracking-wide text-ink-500 uppercase',
        className,
      )}
      title="This behaviour is simulated for the prototype. No real sensing or Bluetooth is used."
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-pill bg-ink-400" />
      {text}
    </span>
  )
}
