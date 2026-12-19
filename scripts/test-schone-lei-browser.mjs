// Browsertest (iPhone 13): Detect start altijd schoon, ook na een sessie met lagen aan.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-schone-lei-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'

const browser = await webkit.launch({ headless: true })
try {
  const context = await browser.newContext({ ...devices['iPhone 13'] })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const archis = []
  page.on('request', r => { if (r.url().includes('/data/archis/')) archis.push(r.url()) })
  const laad = async () => {
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    await page.evaluate(async () => {
      window.__s = {
        ds: (await import('/src/store/datasetStore.ts')).useDatasetStore, pts: (await import('/src/store/customPointLayerStore.ts')).useCustomPointLayerStore,
        imp: (await import('/src/store/customLayerStore.ts')).useCustomLayerStore, layer: (await import('/src/store/layerStore.ts')).useLayerStore,
        settings: (await import('/src/store/settingsStore.ts')).useSettingsStore,
      }
    })
    await page.waitForTimeout(1500)
  }
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await laad()
  await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)

  // Vorige sessie: ARCHIS metaal aan, eigen laag, import, luchtfoto als standaardkaart
  await page.evaluate(() => {
    const s = window.__s
    s.ds.getState().toggleVisibility('vast:archis-metaal')
    s.pts.getState().addLayer('Mijn laag', ['Punt'])
    s.imp.getState().addLayer({ name: 'Import', color: '#f00', features: { type: 'FeatureCollection', features: [] } })
    s.settings.setState({ defaultBackground: 'Luchtfoto' })
  })
  await page.waitForTimeout(1500)
  const voor = await page.evaluate(() => ({ ds: window.__s.ds.getState().datasets.filter(d => d.zichtbaar).length, pts: window.__s.pts.getState().layers.filter(l => l.visible).length, imp: window.__s.imp.getState().layers.filter(l => l.visible).length }))
  assert.deepEqual(voor, { ds: 1, pts: 1, imp: 1 }, 'in de sessie zelf staan ze aan')

  // Opnieuw openen
  archis.length = 0
  await page.reload({ waitUntil: 'domcontentloaded' })
  await laad()
  const na = await page.evaluate(() => {
    const s = window.__s, v = s.layer.getState().visible
    return {
      ds: s.ds.getState().datasets.filter(d => d.zichtbaar).length,
      pts: s.pts.getState().layers.filter(l => l.visible).length,
      imp: s.imp.getState().layers.filter(l => l.visible).length,
      bewaard: s.pts.getState().layers.some(l => l.name === 'Mijn laag') && s.imp.getState().layers.some(l => l.name === 'Import'),
      basis: ['Esri (licht)', 'OpenStreetMap', 'Luchtfoto', 'Luchtfoto (BE)', 'Satelliet (wereld)', 'Hybride (wereld)'].filter(n => v[n]),
      overlays: Object.entries(v).filter(([k, aan]) => aan && !['Esri (licht)', 'Labels Overlay', 'Mijn Vondsten'].includes(k)).map(([k]) => k),
    }
  })
  assert.deepEqual({ ds: na.ds, pts: na.pts, imp: na.imp }, { ds: 0, pts: 0, imp: 0 }, 'na opnieuw openen: geen lagen aan')
  assert.ok(na.bewaard, 'de lagen zelf zijn bewaard')
  assert.deepEqual(na.basis, ['Esri (licht)'], 'lichte kaart, ook met Luchtfoto als oude standaard')
  assert.deepEqual(na.overlays, [], 'geen kaartlagen aan')
  assert.equal(archis.length, 0, 'niets van ARCHIS opgehaald')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/schone-start.png` })

  // Zelf aanzetten werkt gewoon (Archis-knop)
  await page.locator('[data-carousel="archis"]').click()
  await page.waitForTimeout(1500)
  assert.equal(await page.evaluate(() => window.__s.ds.getState().datasets.find(d => d.id === 'vast:archis-metaal').zichtbaar), true, 'Archis-knop zet ARCHIS metaal aan')
  assert.deepEqual(errors, [], 'geen scriptfouten')
  console.log('schone lei in de browser: ok')
  await context.close()
} finally { await browser.close() }
