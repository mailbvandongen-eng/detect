// Browsertest (iPhone 13): vondst vastleggen met toestemming (2.62.0). Echte percelen via PDOK (Kadaster).
// 1. Nieuw perceel: "Heb je toestemming voor dit perceel?" → Ja → nieuwe eigenaar → vondst opgeslagen in Vondsten,
//    toestemming in Toestemmingen. 2. Tweede vondst op hetzelfde perceel: meteen "Op toestemming van ...".
// 3. Lagen op de kaart in logische volgorde (vlakken onder lijnen onder punten).
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-vondst-toestemming-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const PLEK = { lat: 51.8805, lng: 5.6105 } // akker bij Druten

const browser = await webkit.launch({ headless: true })
try {
  const page = await (await browser.newContext({ ...devices['iPhone 13'], colorScheme: process.env.KLEUR || 'light' })).newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('dialog', d => d.accept())
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)
  await page.evaluate(async () => {
    window.__s = { ui: (await import('/src/store/uiStore.ts')).useUIStore, pts: (await import('/src/store/customPointLayerStore.ts')).useCustomPointLayerStore, settings: (await import('/src/store/settingsStore.ts')).useSettingsStore }
    window.__s.settings.getState().setShowVondstButton(true)
    window.__s.settings.setState({ vondstenLocalOnly: true })
  })
  const vondst = async (naam) => {
    await page.evaluate(plek => window.__s.ui.getState().openVondstForm(plek), PLEK)
    await page.locator('[data-toestemming]').first().waitFor({ timeout: 30000 })
    await page.waitForFunction(() => document.querySelector('[data-toestemming]')?.getAttribute('data-toestemming') !== 'zoeken', null, { timeout: 30000 })
    return naam
  }

  // 1. Nieuw perceel
  await vondst('Munt')
  await page.getByText('Heb je toestemming voor dit perceel?').waitFor({ timeout: 10000 })
  assert.equal(await page.locator('[data-toestemming]').count(), 1, 'één formulier (tot 2.62.0 stonden er twee open)')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/vondst-vraag-${process.env.KLEUR || 'light'}.png` })
  await page.getByRole('button', { name: 'Ja', exact: true }).tap()
  await page.getByLabel('Naam eigenaar').fill('Jansen')
  await page.getByLabel('Telefoon eigenaar').fill('0612345678')
  await page.getByRole('button', { name: 'Toestemming opslaan' }).tap()
  await page.getByText('Op toestemming van Jansen').waitFor({ timeout: 5000 })
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/vondst-gekoppeld-${process.env.KLEUR || 'light'}.png` })
  await page.getByPlaceholder('Naam van het punt...').fill('Munt')
  await page.getByRole('button', { name: 'Opslaan', exact: true }).tap()
  await page.waitForTimeout(800)
  let lagen = await page.evaluate(() => window.__s.pts.getState().layers.map(l => ({ naam: l.name, kind: l.kind, punten: l.points.map(p => ({ naam: p.name, notes: p.notes, percelen: p.sourceProperties?.permissionParcels?.length, toestemming: p.sourceProperties?.toestemming?.eigenaar })) })))
  console.log(JSON.stringify(lagen))
  const toest = lagen.find(l => l.kind === 'permissions'); const vondsten = lagen.find(l => l.naam === 'Vondsten')
  assert.ok(toest && toest.punten[0].naam === 'Jansen' && toest.punten[0].percelen === 1, 'toestemming Jansen met 1 perceel')
  assert.ok(vondsten && vondsten.punten[0].naam === 'Munt', 'vondst in laag Vondsten')
  assert.match(vondsten.punten[0].notes, /^Op toestemming van Jansen \(perceel /, 'vondst weet van de toestemming')
  assert.equal(vondsten.punten[0].toestemming, 'Jansen')

  // 2. Tweede vondst op hetzelfde perceel: geen vraag, meteen gekoppeld
  await vondst('Gesp')
  await page.getByText('Op toestemming van Jansen').waitFor({ timeout: 10000 })
  assert.equal(await page.getByText('Heb je toestemming voor dit perceel?').count(), 0, 'geen vraag meer')
  assert.equal(await page.getByRole('button', { name: 'Toestemmingen', exact: true }).count(), 0, 'Toestemmingen staat niet bij Opslaan naar')
  await page.locator('input[type="text"]').first().fill('Gesp').catch(() => undefined)
  await page.keyboard.press('Escape')

  // 3. Laagvolgorde op de kaart: vlakken (percelen) < lijnen (routes) < punten < GPS < meten
  const z = await page.evaluate(() => Object.fromEntries(window.__olMap.getAllLayers().map(l => [l.get('title') || l.get('name'), l.getZIndex()]).filter(([n]) => n)))
  console.log('z', JSON.stringify(z))
  assert.ok(z['Toestemmingen · percelen'] < z['saved-routes-layer'], 'percelen onder routes')
  assert.ok(z['saved-routes-layer'] < z['Mijn Vondsten'], 'routes onder vondsten')
  assert.ok(z['Mijn Vondsten'] < z['measure-layer'], 'meten bovenop')
  assert.deepEqual(errors, [], 'geen fouten in de pagina')
  console.log('vondst met toestemming: ok')
} finally {
  await browser.close()
}
