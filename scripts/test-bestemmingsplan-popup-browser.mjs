// Browsertest (iPhone 13): tik op een bestemmingsplanvlak geeft snel een pop-up met waarde en plannaam.
// Fout tot 2.55.2: de plannamen kwamen als JSON met de omtrek van elk plan (ruim 30 MB), ca. 10 s per tik.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-bestemmingsplan-popup-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const LAAG = 'Bestemmingsplan archeologie 1'
const VLAK = [574020, 6823534] // Waarde - Archeologie 1, bij Groenekan (PDOK, dec 2026)

const browser = await webkit.launch({ headless: true })
try {
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  let groot = 0
  page.on('response', async r => { if (r.url().includes('kadaster/plu') && r.url().includes('GetFeatureInfo')) { const b = await r.body().catch(() => Buffer.alloc(0)); groot = Math.max(groot, b.length) } })
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)
  await page.evaluate(async ({ laag, vlak }) => {
    const { useLayerStore } = await import('/src/store/layerStore.ts')
    const v = window.__olMap.getView(); v.setCenter(vlak); v.setZoom(15)
    useLayerStore.getState().setLayerVisibility(laag, true)
  }, { laag: LAAG, vlak: VLAK })
  await page.waitForTimeout(4000)
  const [x, y] = await page.evaluate(c => window.__olMap.getPixelFromCoordinate(c), VLAK)
  const start = Date.now()
  await page.touchscreen.tap(x, y)
  await page.getByText('Waarde - Archeologie 1').first().waitFor({ timeout: 20000 }).catch(async e => { await page.screenshot({ path: '/tmp/bpshots/fout.png' }); throw e })
  const ms = Date.now() - start
  const tekst = await page.getByText('Waarde - Archeologie 1').first().locator('xpath=..').innerText()
  console.log(`pop-up na ${ms} ms, grootste antwoord ${(groot / 1e6).toFixed(2)} MB\n${tekst}`)
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/bp-popup.png` })
  assert.ok(groot < 2e6, 'geen antwoorden van tientallen MB')
  assert.ok(ms < 6000, 'pop-up binnen 6 seconden')
  assert.match(tekst, /Maartensdijk|Groenekan|De Bilt|Buitengebied/i, 'plannaam staat erbij')
  assert.equal(tekst.split('Waarde - Archeologie 1').length - 1, 1, 'geen dubbele regel')
  assert.deepEqual(errors, [], 'geen fouten in de pagina')
  console.log('pop-up bestemmingsplan: ok')
} finally {
  await browser.close()
}
