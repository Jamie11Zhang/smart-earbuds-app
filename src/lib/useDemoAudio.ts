import { useCallback, useEffect, useRef, useState } from 'react'
import type { DuckingBehaviour } from '../types'

/**
 * A soft, looping background pad that stands in for "the music the user is
 * listening to" during the Scenario Demo. Synthesised with the Web Audio API
 * (two detuned oscillators through a gentle low-pass), so there is no audio
 * file to licence and nothing copyrighted.
 *
 * `duck()` briefly lowers the music volume and restores it — used when an
 * alert fires, so the notification is audible over the music.
 */
export function useDemoAudio() {
  const ctxRef = useRef<AudioContext | null>(null)
  const masterRef = useRef<GainNode | null>(null)
  const oscsRef = useRef<OscillatorNode[]>([])
  const restoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [playing, setPlaying] = useState(false)
  const [ducked, setDucked] = useState(false)

  const FULL = 0.12 // comfortable background level
  const DUCKED = 0.02

  const getCtx = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctor) return null
    if (!ctxRef.current) ctxRef.current = new Ctor()
    return ctxRef.current
  }, [])

  const start = useCallback(() => {
    const ctx = getCtx()
    if (!ctx || oscsRef.current.length) return
    void ctx.resume()

    const master = ctx.createGain()
    master.gain.setValueAtTime(FULL, ctx.currentTime)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 900

    // Two softly detuned notes make a calm, obviously-synthetic pad.
    const freqs = [220, 277.18] // A3 and C#4
    const oscs = freqs.map((f) => {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.value = f
      osc.connect(filter)
      osc.start()
      return osc
    })

    filter.connect(master).connect(ctx.destination)
    masterRef.current = master
    oscsRef.current = oscs
    setPlaying(true)
  }, [getCtx])

  const stop = useCallback(() => {
    oscsRef.current.forEach((o) => {
      try {
        o.stop()
      } catch {
        // already stopped
      }
    })
    oscsRef.current = []
    masterRef.current = null
    setPlaying(false)
    setDucked(false)
  }, [])

  const PAUSED = 0.0001

  /**
   * Apply a ducking behaviour for `ms`, then restore full volume.
   * - 'reduce' lowers the music so an alert is clear
   * - 'pause' drops it to near-silent (a brief pause)
   * - 'none' does nothing
   */
  const duck = useCallback(
    (behaviour: DuckingBehaviour = 'reduce', ms = 1200) => {
      if (behaviour === 'none') return
      const ctx = ctxRef.current
      const master = masterRef.current
      if (!ctx || !master) return
      const target = behaviour === 'pause' ? PAUSED : DUCKED
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(target, now + 0.08)
      setDucked(true)

      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current)
      restoreTimerRef.current = setTimeout(() => {
        const c = ctxRef.current
        const m = masterRef.current
        if (c && m) {
          const t = c.currentTime
          m.gain.cancelScheduledValues(t)
          m.gain.setValueAtTime(m.gain.value, t)
          m.gain.linearRampToValueAtTime(FULL, t + 0.25)
        }
        setDucked(false)
      }, ms)
    },
    [],
  )

  useEffect(() => {
    return () => {
      if (restoreTimerRef.current) clearTimeout(restoreTimerRef.current)
      oscsRef.current.forEach((o) => {
        try {
          o.stop()
        } catch {
          // ignore
        }
      })
      void ctxRef.current?.close()
    }
  }, [])

  return { start, stop, duck, playing, ducked }
}
