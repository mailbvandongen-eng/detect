// Browsertest (iPhone 13): route opnemen (2.60.0). Een herlaad tijdens het lopen (zoals de iPhone de app wegzet)
// mag de route niet kwijtraken; stoppen slaat direct op; daarna staat alleen de nieuwste route op de kaart,
// bij een nieuwe opname ook de vorige (waar was ik gebleven); oudere zet je aan in Mijn routes.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-route-opnemen-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'

const browser = await webkit.launch({ headless: true })
try {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], geolocation: { latitude: 52.1, longitude: 5.1, accuracy: 5 }, permissions: ['geolocation'] })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const laad = async () => {
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    await page.evaluate(async () => { window.__r = (await import('/src/store/routeRecordingStore.ts')).useRouteRecordingStore })
  }
  const stand = () => page.evaluate(() => { const s = window.__r.getState(); return { state: s.state, punten: s.currentPoints.length, opgeslagen: s.savedRoutes.length, zichtbaar: s.savedRoutes.filter(r => s.visibleRouteIds.has(r.id)).map(r => r.id), ids: s.savedRoutes.map(r => r.id) } })
  let stap = 0
  const loop = async (n, accuracy = 5) => { for (let i = 0; i < n; i++, stap++) { await ctx.setGeolocation({ latitude: 52.1 + stap * 0.0001, longitude: 5.1 + stap * 0.00005, accuracy }); await page.waitForTimeout(600) } }

  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await laad()
  await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)
  await page.evaluate(async () => (await import('/src/store/settingsStore.ts')).useSettingsStore.getState().setShowRouteRecordButton(true))
  await page.getByTitle('Route opnemen').tap()
  await loop(8)
  let s = await stand()
  assert.equal(s.state, 'recording'); assert.ok(s.punten >= 6, 'punten opgenomen: ' + s.punten)

  // Onnauwkeurige GPS (60 m) wordt overgeslagen
  const voor = s.punten
  await loop(3, 60)
  s = await stand(); assert.equal(s.punten, voor, 'onnauwkeurige punten niet opgenomen')

  // Herladen tijdens het lopen: de opname loopt door
  await page.reload({ waitUntil: 'domcontentloaded' })
  await laad()
  s = await stand()
  assert.equal(s.state, 'recording', 'na herladen nog aan het opnemen')
  assert.equal(s.punten, voor, 'punten bewaard na herladen')
  await loop(6)
  s = await stand(); assert.ok(s.punten > voor, 'na herladen gaat de opname verder')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/route-bezig.png` })

  // Stoppen = opslaan, zonder vragen
  await page.getByTitle('Stoppen en opslaan').tap()
  await page.getByText(/Route opgeslagen · /).waitFor({ timeout: 5000 })
  s = await stand()
  assert.equal(s.state, 'idle'); assert.equal(s.opgeslagen, 1); assert.deepEqual(s.zichtbaar, [s.ids[0]], 'nieuwste route op de kaart')
  const eerste = s.ids[0]

  // Tweede route: de vorige blijft zichtbaar tijdens het lopen, daarna alleen de nieuwste
  await page.getByTitle('Route opnemen').tap()
  s = await stand(); assert.ok(s.zichtbaar.includes(eerste), 'vorige route zichtbaar tijdens nieuwe opname')
  await loop(6)
  await page.getByTitle('Stoppen en opslaan').tap()
  await page.waitForTimeout(500)
  s = await stand()
  assert.equal(s.opgeslagen, 2); assert.deepEqual(s.zichtbaar, [s.ids[0]], 'na opslaan alleen de nieuwste')

  // Over elkaar leggen: in Kaartlagen staat Routes; de lijst opent Mijn routes, daar zet je de oude aan
  await page.locator('button[title*="aartlagen"], button[aria-label*="aartlagen"]').first().tap()
  if (!(await page.getByRole('button', { name: 'Mijn routes' }).count())) await page.getByText('Eigen lagen', { exact: true }).first().tap()
  await page.getByText('Routes', { exact: true }).first().waitFor({ timeout: 5000 })
  if (process.env.SHOTS) { await page.getByText('Routes', { exact: true }).first().scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.SHOTS}/route-kaartlagen.png` }) }
  await page.getByRole('button', { name: 'Mijn routes' }).first().tap()
  await page.waitForTimeout(800)
  await page.evaluate(id => window.__r.getState().showRoute(id), eerste)
  s = await stand(); assert.equal(s.zichtbaar.length, 2, 'twee routes over elkaar')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/route-mijn-routes.png` })
  assert.deepEqual(errors, [], 'geen fouten in de pagina')
  console.log('route opnemen: ok')
} finally {
  await browser.close()
}
