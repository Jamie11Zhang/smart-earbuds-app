import { useCallback, useEffect, useRef, useState } from 'react'
import type { AlertChannel, AlertPreferences } from '../types'
import { getAudioCue, getHapticPattern } from '../state/defaults'
import { intensityProfile } from './intensity'

/**
 * Plays an alert preview from a set of preferences.
 *
 * Audio is synthesised with the Web Audio API (no audio files, no licensing).
 * The "haptic" part drives:
 *   - an on-screen animation (via the returned `hapticActive` flag), and
 *   - navigator.vibrate on phones that support it.
 *
 * IMPORTANT: this never controls earbud hardware. The vibration, when present,
 * comes from the phone itself and stands in for a simulated earbud haptic.
 */
export function useAlertPlayback() {
  const audioCtxRef = useRef<AudioContext | null>(null)
  const hapticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Oscillators from the current audio preview, so a repeated trigger can stop
  // the previous one and avoid overlapping sounds.
  const activeOscsRef = useRef<OscillatorNode[]>([])
  const [isPlaying, setIsPlaying] = useState(false)
  const [hapticActive, setHapticActive] = useState(false)

  // Whether the device exposes the Vibration API at all.
  const vibrationSupported =
    typeof navigator !== 'undefined' && 'vibrate' in navigator

  const getContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!Ctor) return null
    if (!audioCtxRef.current) audioCtxRef.current = new Ctor()
    return audioCtxRef.current
  }, [])

  const playAudio = useCallback(
    (prefs: AlertPreferences) => {
      const ctx = getContext()
      if (!ctx) return 0
      // Resume if the browser suspended the context before a user gesture.
      void ctx.resume()

      // Stop any still-sounding oscillators from a previous rapid trigger so
      // repeated previews don't overlap.
      activeOscsRef.current.forEach((o) => {
        try {
          o.stop()
        } catch {
          // already stopped
        }
      })
      activeOscsRef.current = []

      const cue = getAudioCue(prefs.audioCue)
      const masterGain = intensityProfile[prefs.intensity].gain
      const volume = (prefs.volume / 100) * masterGain

      let startAt = ctx.currentTime
      cue.tones.forEach((tone) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.value = tone.frequency

        // Short attack/decay envelope to avoid clicks and keep tones soft.
        const peak = Math.max(0.0001, volume)
        gain.gain.setValueAtTime(0.0001, startAt)
        gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + tone.duration)

        osc.connect(gain).connect(ctx.destination)
        osc.start(startAt)
        osc.stop(startAt + tone.duration + 0.02)
        osc.onended = () => {
          activeOscsRef.current = activeOscsRef.current.filter((x) => x !== osc)
        }
        activeOscsRef.current.push(osc)
        startAt += tone.duration
      })
      // Total audio duration in ms.
      return (startAt - ctx.currentTime) * 1000
    },
    [getContext],
  )

  const playHaptic = useCallback(
    (prefs: AlertPreferences) => {
      const base = getHapticPattern(prefs.hapticPattern).pattern
      const scale = intensityProfile[prefs.intensity].hapticScale
      // Scale only the vibration (even-index) segments, keep pauses intact.
      const scaled = base.map((ms, i) =>
        i % 2 === 0 ? Math.round(ms * scale) : ms,
      )

      // Real phone vibration where available — stands in for the earbud haptic.
      if (vibrationSupported) {
        try {
          navigator.vibrate(scaled)
        } catch {
          // Ignore: some browsers reject vibrate outside a user gesture.
        }
      }

      // Drive the on-screen animation for the full pattern duration.
      const total = scaled.reduce((sum, ms) => sum + ms, 0)
      setHapticActive(true)
      if (hapticTimerRef.current) clearTimeout(hapticTimerRef.current)
      hapticTimerRef.current = setTimeout(
        () => setHapticActive(false),
        Math.max(total, 200),
      )
      return total
    },
    [vibrationSupported],
  )

  /** Play the alert preview for the given preferences and channel. */
  const preview = useCallback(
    (prefs: AlertPreferences, channelOverride?: AlertChannel) => {
      const channel = channelOverride ?? prefs.channel
      let duration = 0
      if (channel === 'audio' || channel === 'combined') {
        duration = Math.max(duration, playAudio(prefs))
      }
      if (channel === 'haptic' || channel === 'combined') {
        duration = Math.max(duration, playHaptic(prefs))
      }
      setIsPlaying(true)
      window.setTimeout(() => setIsPlaying(false), Math.max(duration, 250))
    },
    [playAudio, playHaptic],
  )

  useEffect(() => {
    return () => {
      if (hapticTimerRef.current) clearTimeout(hapticTimerRef.current)
      void audioCtxRef.current?.close()
    }
  }, [])

  return { preview, isPlaying, hapticActive, vibrationSupported }
}
