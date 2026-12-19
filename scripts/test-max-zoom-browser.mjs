// Browsertest (iPhone 13): inzoomen tot zoom 21 (schaalbalk ca. 5 m, sinds 2.55.0).
// De PDOK-luchtfoto haalt echte tegels op zoom 20 en 21; andere kaarten worden vergroot, niet leeg.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-max-zoom-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const DE_BILT = [576400, 6822000]

const browser = await webkit.launch({ headless: true })
try {
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const luchtfoto = []
  // Twee adresvormen: Actueel (.../EPSG:3857/{z}/...) en per jaar (TileMatrix={z}).
  page.on('response', r => { if (!r.url().includes('luchtfotorgb')) return; const m = r.url().match(/EPSG:3857\/(\d+)\/\d+\/\d+\.jpe?g|TileMatrix=(\d+)/); if (m) luchtfoto.push([Number(m[1] || m[2]), r.status()]) })
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
  await page.evaluate(async () => { window.__L = (await import('/src/store/layerStore.ts')).useLayerStore })

  // Verder dan 21 gaat niet, en 21 haalt je wel.
  const max = await page.evaluate(c => { const v = window.__olMap.getView(); v.setCenter(c); v.setZoom(25); return { max: v.getMaxZoom(), zoom: v.getZoom() } }, DE_BILT)
  assert.equal(max.max, 21, 'grens op zoom 21')
  assert.equal(max.zoom, 21, 'zoom 21 bereikbaar')

  const gevuld = () => page.evaluate(() => {
    // Er moet iets op het kaartdoek staan (geen lege kaart).
    const c = [...document.querySelectorAll('.ol-viewport canvas')].find(x => x.width > 100)
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
    let n = 0; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) n++
    return n / (d.length / (4 * 97))
  })

  for (const [kaart, extra] of [['Luchtfoto', null], ['Esri (licht)', null], ['Esri (licht)', 'AHN4 Multi-Hillshade NL']]) {
    await page.evaluate(([kaart, extra]) => {
      const L = window.__L.getState()
      for (const b of ['Luchtfoto', 'Esri (licht)']) L.setLayerVisibility(b, b === kaart)
      L.setLayerVisibility('AHN4 Multi-Hillshade NL', extra === 'AHN4 Multi-Hillshade NL')
    }, [kaart, extra])
    for (const z of [19, 21]) {
      await page.evaluate(z => window.__olMap.getView().setZoom(z), z)
      await page.waitForTimeout(4000)
      const vol = await gevuld()
      console.log(kaart, extra || '', 'zoom', z, 'gevuld', vol.toFixed(2))
      assert.ok(vol > 0.95, `${kaart} ${extra || ''} zoom ${z}: kaart is niet leeg`)
      if (extra) assert.ok(await page.evaluate(n => { const s = window.__L.getState(); return !!(s.visible[n] && s.layers[n]?.getVisible()) }, extra), 'LiDAR staat aan')
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/zoom-${kaart.replace(/\W+/g, '')}${extra ? '-lidar' : ''}-${z}.png` })
    }
  }
  const z21 = luchtfoto.filter(([z]) => z === 21)
  assert.ok(z21.length > 0 && z21.every(([, s]) => s === 200), 'luchtfoto haalt echte tegels op zoom 21')
  assert.deepEqual(errors, [], 'geen fouten in de pagina')
  console.log('inzoomen tot 21: ok')
} finally {
  await browser.close()
}
