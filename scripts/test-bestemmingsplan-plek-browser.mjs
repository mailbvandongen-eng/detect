// Browsertest (iPhone 13): bestemmingsplanvlakken liggen op de goede plek, op elke zoomstap.
// Fout tot 2.54.2: uitgezoomd vroeg Detect een groter beeld op (meer pixels) maar tekende het te groot,
// zodat de vlakken per zoomstap ergens anders lagen.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-bestemmingsplan-plek-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const LAAG = 'Bestemmingsplan archeologie 1'
// Echte vlakken "Waarde - Archeologie 1" rond De Bilt (PDOK, dec 2026), in EPSG:3857.
const VLAKKEN = [[574020, 6823534], [575874, 6824861], [578076, 6819800]]

const browser = await webkit.launch({ headless: true })
try {
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
  await page.evaluate(async laag => {
    const { useLayerStore } = await import('/src/store/layerStore.ts')
    const v = window.__olMap.getView(); v.setCenter([576000, 6821500]); v.setZoom(13)
    useLayerStore.getState().setLayerVisibility(laag, true)
  }, LAAG)
  await page.waitForTimeout(1500)
  // Alleen deze laag tekenen, zodat het doek alleen de vlakken bevat.
  await page.evaluate(laag => window.__olMap.getAllLayers().forEach(l => { if (l.get('title') !== laag) l.setVisible(false) }), LAAG)

  for (const zoom of [12.2, 13, 13.6, 14.5]) {
    await page.evaluate(z => window.__olMap.getView().setZoom(z), zoom)
    await page.waitForFunction(laag => {
      const l = window.__olMap.getAllLayers().find(x => x.get('title') === laag)
      const img = l?.getSource().image
      return img && img.getState() === 2 && Math.abs(img.getExtent()[0] - window.__olMap.getView().calculateExtent()[0]) < 3 * (img.getExtent()[2] - img.getExtent()[0])
    }, LAAG, { timeout: 60000 })
    await page.waitForTimeout(1200)
    const r = await page.evaluate(({ laag, vlakken }) => {
      const m = window.__olMap
      const l = m.getAllLayers().find(x => x.get('title') === laag)
      const img = l.getSource().image
      const res = img.getResolution(); const [rx, ry] = Array.isArray(res) ? res : [res, res]
      const e = img.getExtent(); const el0 = img.getImage(); const el = { naturalWidth: el0.naturalWidth || el0.width, naturalHeight: el0.naturalHeight || el0.height }
      // Beeld moet precies het gebied beslaan: pixels x resolutie = breedte en hoogte van het gebied.
      const passend = [Math.abs(el.naturalWidth * rx - (e[2] - e[0])) / (e[2] - e[0]), Math.abs(el.naturalHeight * ry - (e[3] - e[1])) / (e[3] - e[1])]
      // Is er op het scherm iets getekend waar de echte vlakken liggen?
      const canvas = l.getRenderer().context?.canvas
      const ctx = canvas.getContext('2d'); const pr = canvas.width / m.getSize()[0]
      const raak = vlakken.map(c => { const [x, y] = m.getPixelFromCoordinate(c); if (x < 0 || y < 0 || x > m.getSize()[0] || y > m.getSize()[1]) return null; const d = ctx.getImageData(Math.round(x * pr) - 3, Math.round(y * pr) - 3, 7, 7).data; let a = 0; for (let i = 3; i < d.length; i += 4) a = Math.max(a, d[i]); return a > 0 })
      return { passend, raak, breed: el.naturalWidth }
    }, { laag: LAAG, vlakken: VLAKKEN })
    console.log('zoom', zoom, JSON.stringify(r))
    assert.ok(r.passend[0] < 0.01 && r.passend[1] < 0.01, `zoom ${zoom}: beeld past op het gebied`)
    for (const [i, raak] of r.raak.entries()) if (raak !== null) assert.ok(raak, `zoom ${zoom}: vlak ${i + 1} op de goede plek getekend`)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/bp-plek-${zoom}.png` })
  }
  assert.deepEqual(errors, [], 'geen fouten in de pagina')
  console.log('bestemmingsplanvlakken op de goede plek: ok')
} finally {
  await browser.close()
}
