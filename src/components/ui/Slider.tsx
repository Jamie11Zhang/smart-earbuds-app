import type { InputHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

interface SliderProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'value'> {
  value: number
  onChange: (value: number) => void
  label: string
  /** Optional text shown at the right of the label (e.g. "60%"). */
  valueLabel?: string
}

export function Slider({
  value,
  onChange,
  label,
  valueLabel,
  min = 0,
  max = 100,
  step = 1,
  className,
  ...props
}: SliderProps) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-2 flex items-center justify-between text-sm font-medium text-ink-700">
        <span>{label}</span>
        {valueLabel && <span className="text-ink-500">{valueLabel}</span>}
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn(
          'h-2 w-full cursor-pointer appearance-none rounded-pill bg-ink-200',
          'accent-brand-500',
        )}
        {...props}
      />
    </label>
  )
}
