// Browsertest: een toestel met de oude Periode-indeling (zeven perioden, van vóór 14 dec 2026) in de
// lokale opslag krijgt bij het opstarten de nieuwe indeling; de oude gaat het archief in.
// Fout tot 2.55.1: op de pc (zonder cloud) bleef de oude indeling staan; tot 2.55.2 ook als er al versie 2 op stond.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] node scripts/test-carrousel-oude-opslag-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'

const OUDE_PERIODEN = ['Steentijd', 'Bronstijd', 'IJzertijd', 'Romeins', 'Vroege ME', 'Late ME', 'Nieuwe tijd']
  .map((naam, i) => ({ id: `p${i}`, naam, lagen: [{ soort: 'laag', id: 'AMK Monumenten' }] }))

async function start(carrousels) {
  const browser = await webkit.launch({ headless: true })
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage()
  await page.addInitScript(c => {
    if (sessionStorage.getItem('gezaaid')) return
    sessionStorage.setItem('gezaaid', '1')
    localStorage.setItem('detectorapp-presets', JSON.stringify({ state: { presets: [], customDefaults: null, updatedAt: 1, carrousels: c }, version: 35 }))
  }, carrousels)
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  const uitkomst = async () => page.evaluate(async () => {
    const { usePresetStore } = await import('/src/store/presetStore.ts')
    const c = usePresetStore.getState().carrousels
    const { standenVan } = await import('/src/config/carouselDefaults.ts')
    return { periode: standenVan(c, 'periode').map(s => s.naam), archief: (c.archief?.periode ?? []).map(s => s.naam), versie: c.versie }
  })
  const eerst = await uitkomst()
  await page.waitForTimeout(1500)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  const na = await uitkomst()
  await browser.close()
  return { eerst, na }
}

// 1. Oude opslag zonder indelingsversie: nieuwe indeling, oude in het archief, ook na herladen.
const oud = await start({ periode: OUDE_PERIODEN })
console.log('oude opslag:', JSON.stringify(oud))
for (const r of [oud.eerst, oud.na]) {
  assert.deepEqual(r.periode, ['Metaaldetectie', 'Steentijd'], 'Periode heeft de nieuwe indeling')
  assert.deepEqual(r.archief, OUDE_PERIODEN.map(p => p.naam), 'oude indeling bewaard in het archief')
  assert.equal(r.versie, 2)
}

// 2. Oude lijst mét nieuw versienummer (zo stond het op Bobs pc, 19-12-2026): toch omzetten.
const oudV2 = await start({ periode: OUDE_PERIODEN.map(p => ({ ...p, id: p.naam.toLowerCase().replace(' ', '-') })), versie: 2 })
console.log('oude lijst met versie 2:', JSON.stringify(oudV2))
for (const r of [oudV2.eerst, oudV2.na]) {
  assert.deepEqual(r.periode, ['Metaaldetectie', 'Steentijd'], 'oude lijst met versie 2: toch de nieuwe indeling')
  assert.equal(r.archief.length, 7, 'oude lijst in het archief')
}

// 3. Eigen samenstelling in de nieuwe indeling blijft zoals hij is.
const eigen = [{ id: 'mijn', naam: 'Mijn stand', lagen: [] }]
const nieuw = await start({ periode: eigen, versie: 2 })
console.log('nieuwe opslag:', JSON.stringify(nieuw))
assert.deepEqual(nieuw.na.periode, ['Mijn stand'], 'eigen samenstelling blijft')
console.log('carrousels uit oude opslag: ok')
