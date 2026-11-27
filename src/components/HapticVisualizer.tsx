import { cn } from '../lib/cn'
import { SimulatedLabel } from './ui'

/**
 * A visual stand-in for a haptic buzz. When `active` is true it pulses.
 * This is explicitly a simulation of what the earbuds would do — it is NOT
 * a physical vibration produced by the earbuds.
 */
export function HapticVisualizer({
  active,
  size = 'md',
}: {
  active: boolean
  size?: 'sm' | 'md'
}) {
  const dimension = size === 'sm' ? 'h-10 w-10' : 'h-14 w-14'
  return (
    <div className="flex flex-col items-center gap-2">
      <div className={cn('relative flex items-center justify-center', dimension)}>
        {/* Expanding rings while active */}
        <span
          aria-hidden
          className={cn(
            'absolute inset-0 rounded-pill bg-brand-400/40',
            active ? 'animate-ping' : 'opacity-0',
          )}
        />
        <span
          aria-hidden
          className={cn(
            'relative rounded-pill transition-all duration-150',
            size === 'sm' ? 'h-5 w-5' : 'h-7 w-7',
            active ? 'scale-110 bg-brand-500' : 'scale-100 bg-ink-300',
          )}
        />
      </div>
      <SimulatedLabel text="Simulated vibration" />
    </div>
  )
}
