import type { AlertIntensity } from '../types'

/**
 * Maps an intensity level to a gain multiplier (for audio) and an amplitude
 * multiplier (for the simulated haptic animation / vibration length).
 * Kept small and legible so the effect of each level is easy to reason about.
 */
export const intensityProfile: Record<
  AlertIntensity,
  { label: string; gain: number; hapticScale: number }
> = {
  subtle: { label: 'Subtle', gain: 0.4, hapticScale: 0.6 },
  standard: { label: 'Standard', gain: 0.7, hapticScale: 1 },
  strong: { label: 'Prominent', gain: 1, hapticScale: 1.5 },
}

export const intensityOrder: AlertIntensity[] = ['subtle', 'standard', 'strong']
