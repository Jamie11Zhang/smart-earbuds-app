import { chromium } from 'playwright-core'
const BASE = 'https://jamie11zhang.github.io/smart-earbuds-app'
const execPath =
  '/root/.cache/ms-playwright/chromium_headless_shell-1232/chrome-headless-shell-linux64/chrome-headless-shell'
const browser = await chromium.launch({
  executablePath: execPath,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
})

async function run(label, seed) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + (e.message)))
  await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
  if (seed) {
    await page.evaluate((s) => localStorage.setItem('smart-earbuds-prototype-state', s), seed)
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' })
  }
  await page.waitForTimeout(300)
  for (const tab of ['Context Modes', 'Scenario Demo']) {
    await page.getByRole('link', { name: tab }).click()
    await page.waitForTimeout(400)
  }
  const rootLen = await page.evaluate(() => (document.getElementById('root')?.innerText || '').length)
  console.log(`[${label}] rootLen after visiting Contexts+Demo: ${rootLen} | errors: ${errors.length ? errors.join(' // ') : 'none'}`)
  await page.close()
}

// 1. Fresh (no seed)
await run('fresh', null)

// 2. Old pre-redesign state: modes lack enabledCategories/preferredChannel/ducking
await run('old-contexts', JSON.stringify({
  alerts: { channel: 'combined', intensity: 'standard', volume: 60, audioCue: 'chime', hapticPattern: 'pulse' },
  activeContext: 'walking',
  contexts: {
    walking: { id: 'walking', label: 'Walking', description: 'x', notificationsEnabled: true, minPriority: 'medium' },
    transit: { id: 'transit', label: 'Transit', description: 'x', notificationsEnabled: true, minPriority: 'high' },
    stationary: { id: 'stationary', label: 'Stationary', description: 'x', notificationsEnabled: false, minPriority: 'high' },
  },
}))

// 3. Corrupt: activeContext points to a mode key that doesn't exist
await run('bad-activeContext', JSON.stringify({ activeContext: 'driving' }))

// 4. Overrides reference an old pattern id
await run('old-override', JSON.stringify({
  overrides: { cyclist: { enabled: true, hapticPattern: 'pulse', channel: 'haptic' } },
}))

await browser.close()
