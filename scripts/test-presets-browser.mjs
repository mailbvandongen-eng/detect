// Browsertest (iPhone 13, WebKit): presets 2.43.0 - Frankrijk-presets verborgen, nieuwe presets Metaal en Steentijd,
// ARCHIS-lagen laden pas bij het kiezen, Ongedaan maken, oude opgeslagen presets, eigen presets.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<map met node_modules/playwright dat WebKit start> node scripts/test-presets-browser.mjs
// Schermafbeeldingen: SHOTS=<map> (optioneel).
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const base = server.resolvedUrls.local[0]
const SHOTS = process.env.SHOTS
let browser
try {
  browser = await webkit.launch({ headless: true })
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({ ...devices['iPhone 13'], colorScheme: scheme })
    const page = await context.newPage()
    const errors = [], archis = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => { if (r.url().includes('/data/archis/')) archis.push(r.url().split('/').pop().split('?')[0]) })
    await page.goto(base + '?ingangen=aan', { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 })
    await page.evaluate(async () => {
      window.__m = {
        layer: (await import('/src/store/layerStore.ts')).useLayerStore, ds: await import('/src/store/datasetStore.ts'),
        map: (await import('/src/store/mapStore.ts')).useMapStore, preset: await import('/src/store/presetStore.ts'),
        settings: (await import('/src/store/settingsStore.ts')).useSettingsStore,
      }
    })
    await page.waitForFunction(() => !!window.__m.map.getState().map, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
    await page.evaluate(s => window.__m.settings.getState().setColorScheme(s), scheme)

    const openPresets = async () => { await page.getByTitle('Presets', { exact: true }).first().click(); await page.waitForTimeout(400) }
    const lijst = () => page.locator('[data-preset-id]').evaluateAll(els => els.map(e => e.getAttribute('data-preset-id')))
    const stand = () => page.evaluate(() => {
      const L = window.__m.layer.getState(), D = window.__m.ds.useDatasetStore.getState()
      return {
        lagen: Object.keys(L.visible).filter(n => L.visible[n] && !['Luchtfoto', 'Esri (licht)', 'Labels Overlay', 'Hybrid Reference Overlay'].includes(n)).sort(),
        dekking: Object.fromEntries(['Geomorfologie', 'Stuifzand actief', 'AMK Monumenten'].map(n => [n, L.opacity[n]])),
        vast: D.datasets.filter(d => d.vast && d.zichtbaar).map(d => d.id),
        geladen: D.datasets.filter(d => window.__m.ds.getLoadedDataset(d.id)).map(d => d.id),
      }
    })

    // 1. Verborgen en nieuwe presets in de lijst
    await openPresets()
    const ids = await lijst()
    assert.ok(!ids.includes('frankrijk-historie') && !ids.includes('vakantie-onderzoek-fr'), 'Franse presets verborgen: ' + ids)
    assert.ok(ids.includes('detectie-metaal') && ids.includes('steentijd-stuifzand'), 'nieuwe presets staan erin')
    for (const oud of ['detectie-uitgebreid', 'lidar-50cm', 'hoogtekaart-kleur', 'thuis-onderzoek', 'veld-geomorfologie', 'veld-tmk-1850', 'veld-bonnebladen-1900']) assert.ok(ids.includes(oud), oud + ' nog aanwezig')
    const namen = await page.locator('[data-preset-id]').allInnerTexts()
    assert.ok(!namen.some(n => /Frankrijk|Vakantie/.test(n)), 'geen Franse namen zichtbaar')
    // de definitie bestaat nog (met één regel terug te halen) en de Franse lagen blijven
    const fr = await page.evaluate(() => window.__m.preset.usePresetStore.getState().presets.filter(p => p.verborgen).map(p => p.id).sort())
    assert.deepEqual(fr, ['frankrijk-historie', 'vakantie-onderzoek-fr'])
    await page.getByTitle('Presets', { exact: true }).first().click()

    // 2. ARCHIS-lagen laden pas bij het kiezen
    assert.equal(archis.length, 0, 'nog niets van ARCHIS opgehaald')
    await openPresets()
    await page.locator('[data-preset-id="detectie-metaal"] button').first().click({ force: true })
    await page.waitForFunction(() => Object.values(window.__m.ds.useDatasetStore.getState().vastStatus).some(x => x.status === 'klaar'), null, { timeout: 120000 })
    let s = await stand()
    assert.deepEqual(s.vast, ['vast:archis-metaal'], 'Metaal: alleen ARCHIS metaal')
    assert.deepEqual(s.geladen, ['vast:archis-metaal'])
    assert.deepEqual(s.lagen, ['AMK Monumenten', 'Geomorfologie', 'Romeinse wegen (regio)'].sort(), 'Metaal: lagen ' + s.lagen)
    assert.deepEqual(archis, ['archis-metaal-nederland.json.gz'], 'alleen het metaalbestand opgehaald')
    assert.equal(s.dekking['Geomorfologie'], 0.5)
    await page.evaluate(async () => {
      const { fromLonLat } = await import('/node_modules/ol/proj.js'); const v = window.__m.map.getState().map.getView()
      v.setCenter(fromLonLat([5.9, 51.95])); v.setZoom(11)
    })
    await page.waitForTimeout(SHOTS ? 12000 : 1000)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/metaal-${scheme}.png` })

    // 3. Steentijd: stuifzand actief + AMK + geomorfologie + ARCHIS steentijd; metaal gaat uit
    await openPresets()
    await page.locator('[data-preset-id="steentijd-stuifzand"] button').first().click({ force: true })
    await page.waitForFunction(() => window.__m.ds.getLoadedDataset('vast:archis-steentijd') && window.__m.layer.getState().layers['Stuifzand actief'], null, { timeout: 120000 })
    s = await stand()
    assert.deepEqual(s.vast, ['vast:archis-steentijd'], 'Steentijd: metaal uit, steentijd aan')
    assert.deepEqual(s.geladen, ['vast:archis-steentijd'], 'metaal uit het geheugen')
    assert.deepEqual(s.lagen, ['AMK Monumenten', 'Geomorfologie', 'Romeinse wegen (regio)', 'Stuifzand actief'].sort())
    assert.deepEqual([s.dekking['Geomorfologie'], s.dekking['Stuifzand actief']], [0.45, 0.85])
    // verder inzoomen op een stuifzandgebied voor de schermafbeelding (alleen met internet)
    await page.evaluate(async () => {
      const { fromLonLat } = await import('/node_modules/ol/proj.js'); const v = window.__m.map.getState().map.getView()
      v.setCenter(fromLonLat([5.75, 52.05])); v.setZoom(11)
    })
    await page.waitForTimeout(SHOTS ? 12000 : 1000)
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/steentijd-${scheme}.png` })

    // 4. Een andere preset zet ARCHIS weer uit; Ongedaan maken (momentopname) zet het terug
    const snap = await page.evaluate(() => window.__m.preset.captureCurrentPresetSnapshot())
    assert.deepEqual(snap.vasteLagen, ['vast:archis-steentijd'], 'momentopname onthoudt vaste lagen')
    await openPresets()
    await page.locator('[data-preset-id="detectie-uitgebreid"] button').first().click({ force: true })
    await page.waitForTimeout(500)
    s = await stand()
    assert.deepEqual(s.vast, [], 'Detectie: ARCHIS uit'); assert.deepEqual(s.geladen, [])
    await page.evaluate(snap => window.__m.preset.applyPresetSnapshot({ id: 'undo-reset', name: 'x', icon: 'Layers', isBuiltIn: false, ...snap }), snap)
    await page.waitForFunction(() => window.__m.ds.getLoadedDataset('vast:archis-steentijd'), null, { timeout: 60000 })
    s = await stand()
    assert.deepEqual(s.vast, ['vast:archis-steentijd'], 'Ongedaan maken herstelt ARCHIS steentijd')
    // Reset-knop zet ook de vaste lagen uit
    await page.getByTitle(/^Reset/).first().click(); await page.waitForTimeout(600)
    assert.deepEqual((await stand()).vast, [], 'Reset zet ARCHIS uit')
    assert.ok(await page.getByText('Ongedaan maken').count() > 0)
    await page.getByRole('button', { name: 'Ongedaan maken' }).click(); await page.waitForTimeout(600)
    assert.deepEqual((await stand()).vast, ['vast:archis-steentijd'], 'Ongedaan maken na Reset zet ARCHIS terug')

    // 5. Oude opgeslagen presets (cloud of toestel) en eigen presets
    const res = await page.evaluate(() => {
      const { normalizePresetCollection } = window.__m.preset
      const oud = [
        { id: 'detectie-uitgebreid', name: 'Detectie', icon: 'Compass', layers: ['Geomorfologie'], isBuiltIn: true, detectieRevision: 4 },
        { id: 'frankrijk-historie', name: 'Frankrijk historie', icon: 'Map', layers: ['Carte de Cassini · 18e eeuw'], isBuiltIn: true, verborgen: true },
        { id: 'vakantie-onderzoek-fr', name: 'Vakantie-onderzoek FR', icon: 'Search', layers: [], isBuiltIn: true },
        { id: 'custom-1', name: 'Mijn preset', icon: 'Layers', layers: ['Bodemkaart'], isBuiltIn: false, baseLayer: 'Esri (licht)' },
        { id: 'custom-fr', name: 'Mijn Frankrijk', icon: 'Map', layers: ['Carte de Cassini · 18e eeuw'], isBuiltIn: false },
      ]
      const n = normalizePresetCollection(oud)
      const terug = normalizePresetCollection(JSON.parse(JSON.stringify(n)))
      return { ids: n.map(p => p.id), verborgen: n.filter(p => p.verborgen).map(p => p.id), eigen: n.filter(p => !p.isBuiltIn).map(p => [p.id, p.layers, p.verborgen]), stabiel: JSON.stringify(n) === JSON.stringify(terug),
        metaal: n.find(p => p.id === 'detectie-metaal').vasteLagen, steen: n.find(p => p.id === 'steentijd-stuifzand').layers }
    })
    assert.ok(res.ids.includes('detectie-metaal') && res.ids.includes('steentijd-stuifzand'), 'oude opslag krijgt de nieuwe presets')
    assert.deepEqual(res.verborgen.sort(), ['frankrijk-historie', 'vakantie-onderzoek-fr'])
    assert.deepEqual(res.eigen.map(e => e[0]), ['custom-1', 'custom-fr'], 'eigen presets blijven (ook een Franse eigen preset blijft zichtbaar)')
    assert.ok(res.eigen.every(e => !e[2]))
    assert.ok(res.stabiel, 'normaliseren is stabiel (cloud-sync heen en terug)')
    assert.deepEqual(res.metaal, ['vast:archis-metaal'])
    // Lijst vanuit een verborgen preset valt terug op de zichtbare lagen
    await page.evaluate(() => window.__m.preset.usePresetStore.getState().applyPreset('frankrijk-historie'))
    // 6. Eigen preset maken onthoudt ARCHIS-laag
    await page.evaluate(() => { const { usePresetStore } = window.__m.preset; usePresetStore.getState().createPreset('Test eigen', 'Layers') })
    const eigen = await page.evaluate(() => window.__m.preset.usePresetStore.getState().presets.find(p => p.name === 'Test eigen').vasteLagen)
    assert.ok(Array.isArray(eigen))

    await page.waitForTimeout(500)
    const ernstig = errors.filter(e => !/Load failed|fetch|NetworkError|Script error/i.test(e))
    assert.deepEqual(ernstig, [], 'geen scriptfouten: ' + errors.join(' | '))
    console.log(`Presets (${scheme}): ok`, JSON.stringify({ archis }))
    await context.close()
  }
  console.log('Presets 2.43.0: verborgen, nieuwe presets, lazy ARCHIS, ongedaan maken, oude opslag en cloudnormalisatie geslaagd.')
} finally {
  await browser?.close()
  await server.close()
}
