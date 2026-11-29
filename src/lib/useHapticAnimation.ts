import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Drives a visual haptic animation from a data-driven pattern.
 *
 * A pattern is `[vibrate, pause, vibrate, ...]` in milliseconds (the same
 * shape used throughout the app and by the Vibration API). This hook steps
 * through the sequence, flipping `active` on during each vibrate segment and
 * off during each pause, so a diagram and a timing strip can animate in real
 * time. It is purely visual — it does not drive any hardware.
 */
export function useHapticAnimation() {
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([])
  const [active, setActive] = useState(false)
  const [playing, setPlaying] = useState(false)

  const clear = useCallback(() => {
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }, [])

  /** Play the pattern's visual animation. Replayable: restarts if called again. */
  const play = useCallback(
    (pattern: number[]) => {
      clear()
      setActive(false)
      setPlaying(true)

      let elapsed = 0
      // Even indices are vibrate segments, odd indices are pauses.
      pattern.forEach((ms, i) => {
        const on = i % 2 === 0
        timersRef.current.push(
          setTimeout(() => setActive(on), elapsed),
        )
        elapsed += ms
      })
      // Settle: switch off and mark finished after the full sequence.
      timersRef.current.push(
        setTimeout(() => {
          setActive(false)
          setPlaying(false)
        }, elapsed),
      )
    },
    [clear],
  )

  useEffect(() => clear, [clear])

  return { active, playing, play }
}
