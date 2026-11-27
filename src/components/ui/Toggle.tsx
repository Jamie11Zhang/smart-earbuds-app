import { cn } from '../../lib/cn'

interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  /** Accessible label describing what the toggle controls. */
  label: string
  disabled?: boolean
}

export function Toggle({ checked, onChange, label, disabled }: ToggleProps) {
  return (
    // The button is the touch target (≥44px tall via padding); the inner span
    // is the visual switch, kept at the familiar compact size.
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group inline-flex min-h-[44px] shrink-0 items-center px-1 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <span
        aria-hidden
        className={cn(
          'relative flex h-6 w-11 items-center rounded-pill transition-colors duration-200',
          checked ? 'bg-brand-500' : 'bg-ink-300',
        )}
      >
        <span
          className={cn(
            'inline-block h-5 w-5 transform rounded-pill bg-white shadow transition-transform duration-200',
            checked ? 'translate-x-5' : 'translate-x-0.5',
          )}
        />
      </span>
    </button>
  )
}
