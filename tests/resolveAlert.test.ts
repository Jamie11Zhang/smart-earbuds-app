/**
 * Focused tests for the single source of truth: resolveAlert().
 *
 * Run with:  npx tsx tests/resolveAlert.test.ts
 *
 * These assert the documented precedence (critical > event override > mode >
 * default), that routine suppression is checked before output settings, and
 * that the resolved cue/pattern/side/channel are what playback will use.
 */
import { resolveAlert } from '../src/lib/resolveAlert'
import { defaultAppState } from '../src/state/defaults'
import type { AppState } from '../src/types'

let passed = 0
let failed = 0
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    passed++
    console.log(`PASS  ${name}`)
  } else {
    failed++
    console.log(`FAIL  ${name}  ${detail}`)
  }
}

/** Build a state from defaults with overrides applied. */
function makeState(patch: Partial<AppState>): AppState {
  return {
    ...defaultAppState,
    ...patch,
    alerts: { ...defaultAppState.alerts, ...patch.alerts },
    overrides: { ...defaultAppState.overrides, ...patch.overrides },
    contexts: { ...defaultAppState.contexts, ...patch.contexts },
  }
}

// --- 1. Reported bug: default Marimba + Double tap flows through to cyclist ---
{
  const state = makeState({
    activeContext: 'walking',
    alerts: {
      ...defaultAppState.alerts,
      channel: 'combined',
      audioCue: 'marimba',
      hapticPattern: 'double',
      hapticSide: 'both',
      intensity: 'standard',
    },
  })
  const r = resolveAlert('cyclist', state, true)
  check(
    '1. Marimba + Double tap (default) resolves for cyclist',
    r.fires &&
      r.prefs.audioCue === 'marimba' &&
      r.prefs.hapticPattern === 'double' &&
      r.prefs.hapticSide === 'both' &&
      r.prefs.channel === 'combined',
    JSON.stringify(r.prefs),
  )
}

// --- 2. Ping + Triple tap, Both ---
{
  const state = makeState({
    activeContext: 'walking',
    alerts: { ...defaultAppState.alerts, channel: 'combined', audioCue: 'ping', hapticPattern: 'triple' },
  })
  const r = resolveAlert('cyclist', state, true)
  check(
    '2. Ping + Triple tap resolves',
    r.fires && r.prefs.audioCue === 'ping' && r.prefs.hapticPattern === 'triple',
    JSON.stringify(r.prefs),
  )
}

// --- 3. Haptic Only → channel haptic (no audio part) ---
{
  const state = makeState({
    activeContext: 'walking',
    alerts: { ...defaultAppState.alerts, channel: 'haptic', hapticPattern: 'single' },
  })
  const r = resolveAlert('cyclist', state, true)
  check('3. Haptic Only resolves to haptic channel', r.fires && r.prefs.channel === 'haptic', r.prefs.channel)
}

// --- 4. Audio Only → channel audio (no haptic part) ---
{
  const state = makeState({
    activeContext: 'walking',
    alerts: { ...defaultAppState.alerts, channel: 'audio', audioCue: 'chime' },
  })
  const r = resolveAlert('cyclist', state, true)
  check('4. Audio Only resolves to audio channel', r.fires && r.prefs.channel === 'audio', r.prefs.channel)
}

// --- 5. Event-specific override wins over default; other categories unaffected ---
{
  const state = makeState({
    activeContext: 'walking',
    alerts: { ...defaultAppState.alerts, channel: 'combined', hapticPattern: 'double' },
    overrides: {
      ...defaultAppState.overrides,
      cyclist: { enabled: true, channel: 'haptic', hapticPattern: 'triple' },
    },
  })
  const cyclist = resolveAlert('cyclist', state, true)
  const traffic = resolveAlert('traffic', state, true)
  check(
    '5. Event override applies only to its category',
    cyclist.prefs.channel === 'haptic' &&
      cyclist.prefs.hapticPattern === 'triple' &&
      traffic.prefs.channel === 'combined' &&
      traffic.prefs.hapticPattern === 'double',
    `cyclist=${JSON.stringify(cyclist.prefs)} traffic=${JSON.stringify(traffic.prefs)}`,
  )
}

// --- 6. Routine suppression checked before output (disabled category = no alert) ---
{
  const state = makeState({
    activeContext: 'transit', // transit disables cyclist by default
    alerts: { ...defaultAppState.alerts, channel: 'combined' },
  })
  const r = resolveAlert('cyclist', state, true)
  check('6. Disabled category in mode → no alert', r.fires === false, `fires=${r.fires}, reason=${r.reason}`)
}

// --- 6b. Irrelevant routine event never alerts even if enabled ---
{
  const state = makeState({ activeContext: 'walking' })
  const r = resolveAlert('traffic', state, false)
  check('6b. Irrelevant routine event suppressed', r.fires === false, `fires=${r.fires}`)
}

// --- 7. Critical (emergency) always fires, even in a mode with routine off ---
{
  const state = makeState({ activeContext: 'stationary' }) // routine cues off
  const r = resolveAlert('emergency', state, true)
  check('7. Emergency always fires + critical flag', r.fires === true && r.critical === true, `fires=${r.fires}, critical=${r.critical}`)
}

// --- 8. Mode preferred channel applies when event inherits ---
{
  const state = makeState({
    activeContext: 'walking',
    alerts: { ...defaultAppState.alerts, channel: 'combined' },
    contexts: {
      ...defaultAppState.contexts,
      walking: { ...defaultAppState.contexts.walking, preferredChannel: 'haptic' },
    },
  })
  const r = resolveAlert('cyclist', state, true)
  check('8. Mode preferred channel beats default', r.fires && r.prefs.channel === 'haptic' && r.source === 'mode', `channel=${r.prefs.channel}, source=${r.source}`)
}

// --- 9. Event override beats mode preferred channel (precedence) ---
{
  const state = makeState({
    activeContext: 'walking',
    contexts: {
      ...defaultAppState.contexts,
      walking: { ...defaultAppState.contexts.walking, preferredChannel: 'haptic' },
    },
    overrides: { ...defaultAppState.overrides, cyclist: { enabled: true, channel: 'audio' } },
  })
  const r = resolveAlert('cyclist', state, true)
  check('9. Event override beats mode channel', r.fires && r.prefs.channel === 'audio' && r.source === 'event', `channel=${r.prefs.channel}, source=${r.source}`)
}

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
