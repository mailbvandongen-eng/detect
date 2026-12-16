// Browsertest (iPhone 13): stijlpagina detectapp.nl/?stijl voor de vormgever.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-stijlpagina-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const SHOTS = process.env.SHOTS

const browser = await webkit.launch({ headless: true })
try {
  const context = await browser.newContext({ ...devices['iPhone 13'], colorScheme: 'light' })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  // Eerst de gewone app, met een eigen instelling: de stijlpagina mag die niet veranderen.
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  await page.evaluate(async () => (await import('/src/store/settingsStore.ts')).useSettingsStore.getState().setUiTheme('forest'))
  await page.waitForTimeout(500)
  const voor = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => /settings/.test(k)).map(k => [k, localStorage.getItem(k)])))

  await page.goto(BASE + '?stijl', { waitUntil: 'domcontentloaded' })
  await page.getByRole('heading', { name: 'Detect · huisstijl' }).waitFor({ timeout: 30000 })
  assert.equal(await page.evaluate(() => !!window.__olMap), false, 'geen kaart op de stijlpagina')
  for (const blok of ['thema', 'vast', 'letters', 'venster', 'knoppen', 'kaartknoppen', 'popup', 'lijst', 'kleurkiezer', 'melding']) {
    assert.equal(await page.locator(`[data-stijl-blok="${blok}"]`).count(), 1, `blok ${blok}`)
  }
  const accent = () => page.locator('[data-stijl-blok="thema"] .font-mono').first().innerText()
  const blauw = await accent()
  assert.match(blauw, /#|rgb/, 'echte waarde van het accent')
  const breedte = async tag => { const r = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, w: innerWidth })); assert.ok(r.s <= r.w + 1, `${tag}: niets valt rechts buiten beeld (${r.s} > ${r.w})`) }
  await breedte('licht blauw')
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/stijl-licht-blauw.png`, fullPage: true })
  for (const thema of ['Bosgroen', 'Aardetint', 'Paars']) {
    await page.getByRole('button', { name: thema, exact: true }).click()
    await page.waitForTimeout(150)
    assert.notEqual(await accent(), blauw, `${thema}: accent verandert mee`)
  }
  await page.getByRole('button', { name: 'Donker', exact: true }).click()
  await page.waitForTimeout(200)
  assert.equal(await page.locator('[data-detect-color-scheme="dark"]').count() > 0, true)
  await breedte('donker paars')
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/stijl-donker-paars.png`, fullPage: true })
  // Tekstgrootte: alles schaalt mee
  await page.getByRole('slider', { name: 'Tekstgrootte' }).fill('130')
  await breedte('tekst 130%')
  // Kleurkiezer werkt op de pagina
  await page.getByRole('button', { name: 'Laagkleur kiezen' }).click()
  await page.getByRole('button', { name: 'Kleur #22c55e' }).click()
  assert.equal(await page.getByRole('textbox', { name: 'Laagkleur als kleurcode' }).inputValue(), '#22C55E')
  // Knoppen in de bediening minstens 44 px
  for (const b of await page.locator('[data-stijl-bediening] button').all()) { const box = await b.boundingBox(); assert.ok(box.height >= 44, 'bedieningsknop 44 px') }

  // Instellingen van de gebruiker onveranderd
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  const na = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter(k => /settings/.test(k)).map(k => [k, localStorage.getItem(k)])))
  assert.deepEqual(na, voor, 'stijlpagina verandert geen instellingen')
  assert.deepEqual(errors, [], 'geen scriptfouten')
  console.log('stijlpagina: ok')
  await context.close()
} finally { await browser.close() }
