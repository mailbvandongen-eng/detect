// Browsertest (iPhone 13, WebKit): carrousels Periode (2.44.0) en Ondergrond (2.45.0).
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<map met node_modules/playwright dat WebKit start> [ONDERGROND=1] [SHOTS=<map>] node scripts/test-carrousels-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const SHOTS = process.env.SHOTS
const ONDERGROND = !!process.env.ONDERGROND
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const base = server.resolvedUrls.local[0]
const STEEN = ['Paleolithicum', 'Mesolithicum', 'Neolithicum']
const V = { st: 'vast:archis-steentijd', me: 'vast:archis-metaal', ao: 'vast:archis-aardewerk-vroeg', an: 'vast:archis-aardewerk-laat', bot: 'vast:archis-verbrand-bot' }
const PERIODE = [
  ['Steentijd', { 'Stuifzand actief': 1, 'Hunebedden': 1, 'Paleokaart 5500 v.Chr.': 1 }, { [V.st]: STEEN, [V.ao]: STEEN, [V.bot]: STEEN }],
  ['Bronstijd', { 'Grafheuvels': 1, 'Paleokaart 1500 v.Chr.': 1 }, { [V.me]: ['Bronstijd'], [V.ao]: ['Bronstijd'], [V.bot]: ['Bronstijd'] }],
  ['IJzertijd', { 'Paleokaart 500 v.Chr.': 1 }, { [V.me]: ['IJzertijd'], [V.ao]: ['IJzertijd'], [V.bot]: ['IJzertijd'] }],
  ['Romeins', { 'Romeinse wegen (regio)': 1, 'Romeinse Forten': 1, 'Paleokaart 100 n.Chr.': 1 }, { [V.me]: ['Romeinse tijd'], [V.ao]: ['Romeinse tijd'] }],
  ['Vroege ME', { 'Paleokaart 800 n.Chr.': 1 }, { [V.me]: ['Vroege middeleeuwen'], [V.an]: ['Vroege middeleeuwen'] }],
  ['Late ME', { 'Kastelen': 1 }, { [V.me]: ['Late middeleeuwen'], [V.an]: ['Late middeleeuwen'] }],
  ['Nieuwe tijd', { 'TMK 1850': 1, 'Bonnebladen 1900': 1 }, { [V.me]: ['Nieuwe tijd'], [V.an]: ['Nieuwe tijd'] }],
]
const PERIODE_LAGEN = ['AMK Monumenten', 'Stuifzand actief', 'Hunebedden', 'Grafheuvels', 'Romeinse wegen (regio)', 'Romeinse Forten', 'Kastelen', 'TMK 1850', 'Bonnebladen 1900',
  'Paleokaart 5500 v.Chr.', 'Paleokaart 1500 v.Chr.', 'Paleokaart 500 v.Chr.', 'Paleokaart 100 n.Chr.', 'Paleokaart 800 n.Chr.']
const ONDER = [
  ['Reliëf', { 'AHN4 Hoogtekaart Kleur': .5, 'AHN4 Multi-Hillshade NL': .5, 'Geomorfologie': .5 }],
  ['LiDAR', { 'AHN4 Multi-Hillshade NL': 1 }],
  ['Hoogte', { 'AHN4 Hoogtekaart Kleur': 1 }],
  ['Geomorf.', { 'AHN4 Hillshade NL': .6, 'Geomorfologie': .6 }],
  ['Bodem', { 'AHN4 Hillshade NL': .6, 'Bodemkaart': .6 }],
  ['Stuifzand', { 'AHN4 Hillshade NL': .6, 'Stuifzand actief': .85, 'Stuifzand gefixeerd': .8, 'Stuifzandrelict': .8, 'Stuifzand rond 1900': .7 }],
  ['Veen', { 'Bodemkaart': .6, 'Veengebieden': .7 }],
]
const ONDER_LAGEN = ['AHN4 Hoogtekaart Kleur', 'AHN4 Multi-Hillshade NL', 'AHN4 Hillshade NL', 'Geomorfologie', 'Bodemkaart', 'Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900', 'Veengebieden']
const eq = (a, b, m) => assert.deepEqual(a, b, m)

let browser
try {
  browser = await webkit.launch({ headless: true })
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({ ...devices['iPhone 13'], colorScheme: scheme })
    const page = await context.newPage()
    const errors = [], archis = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => { if (r.url().includes('/data/archis/')) archis.push(r.url().split('/').pop().split('?')[0]) })
    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 })
    await page.evaluate(async () => {
      window.__m = { layer: (await import('/src/store/layerStore.ts')).useLayerStore, ds: await import('/src/store/datasetStore.ts'),
        map: (await import('/src/store/mapStore.ts')).useMapStore, preset: await import('/src/store/presetStore.ts'),
        car: await import('/src/store/carouselStore.ts'), settings: (await import('/src/store/settingsStore.ts')).useSettingsStore }
    })
    await page.waitForFunction(() => !!window.__m.map.getState().map, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
    await page.evaluate(s => window.__m.settings.getState().setColorScheme(s), scheme)

    const knop = id => page.locator(`[data-carousel="${id}"]`)
    const label = async id => { await page.waitForTimeout(150); return (await knop(id).innerText()).trim() }
    const tik = async id => { const b = await knop(id).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.up() }
    const veeg = async (id, dx) => { const b = await knop(id).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y, { steps: 3 }); await page.mouse.move(x + dx, y, { steps: 3 }); await page.mouse.up() }
    const lang = async id => { const b = await knop(id).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(650); await page.mouse.up(); await page.waitForTimeout(200) }
    const menu = (id, naam) => page.locator(`[data-carousel-menu="${id}"]`).getByRole('menuitem', { name: naam, exact: true })
    const stand = names => page.evaluate(names => {
      const L = window.__m.layer.getState(), D = window.__m.ds.useDatasetStore.getState()
      return { lagen: Object.fromEntries(names.filter(n => L.visible[n]).map(n => [n, L.opacity[n]])),
        vast: Object.fromEntries(D.datasets.filter(d => d.vast && d.zichtbaar).map(d => [d.id, d.filter.perioden])),
        geladen: D.datasets.filter(d => window.__m.ds.getLoadedDataset(d.id)).map(d => d.id).sort(),
        fout: Object.values(D.vastStatus).map(x => x.fout).filter(Boolean) }
    }, names)
    const klaar = () => page.waitForFunction(() => { const s = window.__m.ds.useDatasetStore.getState(); return Object.values(s.vastStatus).every(x => x.status !== 'laden') && s.datasets.filter(d => d.vast && d.zichtbaar).every(d => window.__m.ds.getLoadedDataset(d.id)) }, null, { timeout: 120000, polling: 200 })

    // Beginstand van de gebruiker (Periode kent alleen zijn eigen lagen): wegen, kaart 1850 en een eigen laag-keuze blijven bij Uit terug
    await page.evaluate(() => { const L = window.__m.layer.getState(); L.setLayerVisibility('Romeinse wegen (regio)', true); L.setLayerOpacity('Romeinse wegen (regio)', 0.8); L.setLayerVisibility('Bodemkaart', true) })
    await page.evaluate(() => window.__m.ds.useDatasetStore.getState().setFilter('vast:archis-metaal', { perioden: ['Nieuwe tijd'], voorwerpen: [], subsoorten: [], materialen: [], tekst: '' }))
    await page.evaluate(() => window.__m.ds.useDatasetStore.setState(s => ({ datasets: [...s.datasets, { id: 'imp1', naam: 'Eigen import', kleur: '#000', zichtbaar: true, filter: { perioden: [], voorwerpen: [], subsoorten: [], materialen: [], tekst: '' }, plekken: 0, vondsten: 0, bestandsnaam: 'x.json', toegevoegd: '' }] })))

    // 1. Knop: grootte en beginlabel
    const bb = await knop('periode').boundingBox()
    assert.ok(bb.height >= 44 && bb.width >= 44, `knop minstens 44 px: ${bb.width}x${bb.height}`)
    assert.equal(await label('periode'), 'Periode')
    const vp = page.viewportSize(); assert.ok(bb.x >= 0 && bb.x + bb.width <= vp.width && bb.y + bb.height <= vp.height, 'knop binnen beeld')
    assert.equal(archis.length, 0, 'niets van ARCHIS opgehaald voor de eerste tik')

    // 2. Tik door alle perioden
    const tijden = [], heap = []
    for (let i = 0; i < PERIODE.length; i++) {
      const [naam, lagen, vaste] = PERIODE[i]
      const t0 = Date.now()
      await tik('periode')
      await page.waitForFunction(n => window.__m.car.useCarouselStore.getState().actief.periode !== null, null)
      const wissel = Date.now() - t0
      await klaar(); const geladen = Date.now() - t0
      tijden.push([naam, wissel, geladen])
      assert.equal(await label('periode'), naam)
      const s = await stand(PERIODE_LAGEN)
      eq(Object.keys(s.lagen).sort(), ['AMK Monumenten', ...Object.keys(lagen)].sort(), `${naam}: lagen`)
      eq(s.vast, vaste, `${naam}: ARCHIS-lagen en filter`)
      eq(s.geladen.filter(id => id.startsWith('vast:')), Object.keys(vaste).sort(), `${naam}: alleen nodige lagen in het geheugen`)
      assert.deepEqual(s.fout, [])
      assert.ok(s.lagen['AMK Monumenten'] === 0.6, 'AMK altijd aan')
      // eigen import blijft ongemoeid
      assert.ok(await page.evaluate(() => window.__m.ds.useDatasetStore.getState().datasets.find(d => d.id === 'imp1').zichtbaar), 'import blijft aan')
      if (SHOTS && ['Bronstijd', 'Nieuwe tijd', 'Romeins'].includes(naam)) {
        await page.evaluate(async () => { const { fromLonLat } = await import('/node_modules/ol/proj.js'); const v = window.__m.map.getState().map.getView(); v.setCenter(fromLonLat([5.9, 51.85])); v.setZoom(10) })
        await page.waitForTimeout(9000); await page.screenshot({ path: `${SHOTS}/periode-${naam.replace(/\W/g, '')}-${scheme}.png` })
      }
    }
    // De metaalfilter van de gebruiker is overschreven door de stand
    await tik('periode'); await klaar()
    assert.equal(await label('periode'), 'Steentijd', 'na Nieuwe tijd weer Steentijd')
    // Metaal is in de steentijd niet nodig en dus uit het geheugen
    eq((await stand([])).geladen.filter(id => id.startsWith('vast:')).sort(), [V.ao, V.bot, V.st].sort())

    // 3. Vegen
    await veeg('periode', 70); assert.equal(await label('periode'), 'Nieuwe tijd', 'veeg naar rechts = terug')
    await veeg('periode', -70); assert.equal(await label('periode'), 'Steentijd', 'veeg naar links = verder')
    await klaar()

    // 4. Lang drukken: lijst, kiezen
    await lang('periode')
    const items = await page.locator('[data-carousel-menu="periode"] [role=menuitem]').allInnerTexts()
    eq(items.map(x => x.trim()), ['Uit', ...PERIODE.map(p => p[0]), 'Opslaan als mijn Steentijd'], 'lijst')
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/periode-lijst-${scheme}.png` })
    for (const it of await page.locator('[data-carousel-menu="periode"] [role=menuitem]').all()) assert.ok((await it.boundingBox()).height >= 44, 'lijstknop minstens 44 px')
    await menu('periode', 'Bronstijd').click(); assert.equal(await label('periode'), 'Bronstijd'); await klaar()

    // 5. Eigen versie: wegen erbij, AMK doorzichtiger, vondstfilter
    await page.evaluate(() => { const L = window.__m.layer.getState(); L.setLayerVisibility('Romeinse wegen (regio)', true); L.setLayerOpacity('AMK Monumenten', 0.3); L.setLayerVisibility('Grafheuvels', false) })
    await lang('periode'); await menu('periode', 'Opslaan als mijn Bronstijd').click()
    const bewaard = await page.evaluate(() => window.__m.preset.usePresetStore.getState().presets.find(p => p.id === 'stand-periode-bronstijd'))
    assert.ok(bewaard && bewaard.verborgen && !bewaard.isBuiltIn, 'eigen versie bewaard als verborgen preset')
    eq(bewaard.vasteFilters[V.me], ['Bronstijd'])
    await tik('periode'); await klaar()                        // IJzertijd
    assert.equal(await label('periode'), 'IJzertijd')
    let s = await stand(PERIODE_LAGEN); assert.ok(!s.lagen['Romeinse wegen (regio)'] && s.lagen['AMK Monumenten'] === 0.6, 'IJzertijd is standaard')
    await lang('periode'); await menu('periode', 'Bronstijd').click(); await klaar()
    s = await stand(PERIODE_LAGEN)
    assert.ok(s.lagen['Romeinse wegen (regio)'] && s.lagen['AMK Monumenten'] === 0.3 && !s.lagen['Grafheuvels'], 'eigen Bronstijd teruggehaald: ' + JSON.stringify(s.lagen))
    eq(s.vast[V.me], ['Bronstijd'])
    // Het kan door de cloud-sync heen: de eigen stand staat niet in de lijst en normaliseren is stabiel
    const sync = await page.evaluate(() => { const { normalizePresetCollection, zichtbarePresets, usePresetStore } = window.__m.preset; const p = JSON.parse(JSON.stringify(usePresetStore.getState().presets)); const n = normalizePresetCollection(p); return { stabiel: JSON.stringify(normalizePresetCollection(n)) === JSON.stringify(n), eigen: n.some(x => x.id === 'stand-periode-bronstijd' && x.verborgen), zicht: zichtbarePresets(n).some(x => x.id.startsWith('stand-')) } })
    assert.ok(sync.stabiel && sync.eigen && !sync.zicht, 'cloud-normalisatie: ' + JSON.stringify(sync))
    // Terug naar standaard
    await lang('periode'); await menu('periode', 'Terug naar standaard').click(); await klaar()
    s = await stand(PERIODE_LAGEN)
    assert.ok(!s.lagen['Romeinse wegen (regio)'] && s.lagen['AMK Monumenten'] === 0.6 && s.lagen['Grafheuvels'], 'standaard terug: ' + JSON.stringify(s.lagen))
    assert.ok(!(await page.evaluate(() => window.__m.preset.usePresetStore.getState().presets.some(p => p.id === 'stand-periode-bronstijd'))), 'eigen versie weg')

    // 6. Uit: zet terug wat er vóór de carrousel stond
    await lang('periode'); await menu('periode', 'Uit').click()
    assert.equal(await label('periode'), 'Periode')
    s = await stand(PERIODE_LAGEN)
    eq(s.lagen, { 'Romeinse wegen (regio)': 0.8 }, 'Uit: alleen de eigen beginstand')
    eq(s.vast, {}, 'Uit: geen ARCHIS'); eq(s.geladen.filter(id => id.startsWith('vast:')), [], 'Uit: geheugen vrij')
    eq(await page.evaluate(() => window.__m.ds.useDatasetStore.getState().datasets.find(d => d.id === 'vast:archis-metaal').filter.perioden), ['Nieuwe tijd'], 'filter van de gebruiker terug')
    assert.ok(await page.evaluate(() => window.__m.layer.getState().visible['Bodemkaart']), 'onbeheerde laag onaangeroerd')

    // 7. Preset en Reset zetten de carrousel uit
    await tik('periode'); await klaar()
    await page.evaluate(() => window.__m.preset.usePresetStore.getState().applyPreset('detectie-metaal'))
    assert.equal(await label('periode'), 'Periode', 'preset zet de carrousel uit')
    eq(await page.evaluate(() => window.__m.car.useCarouselStore.getState().voor.periode), null)
    // Vondst/preset-functies blijven werken: presetlijst heeft geen eigen standen
    await page.getByTitle('Presets', { exact: true }).first().click({ force: true }); await page.waitForTimeout(300)
    const ids = await page.locator('[data-preset-id]').evaluateAll(e => e.map(x => x.getAttribute('data-preset-id')))
    assert.ok(!ids.some(i => i.startsWith('stand-')) && ids.includes('detectie-metaal'))
    await page.getByTitle('Presets', { exact: true }).first().click({ force: true })
    await tik('periode'); await klaar()
    await page.getByTitle(/^Reset/).first().click(); await page.waitForTimeout(500)
    assert.equal(await label('periode'), 'Periode', 'Reset zet de carrousel uit')
    eq((await stand([])).vast, {}, 'Reset: ARCHIS uit')
    console.log(`Periode (${scheme}) wisseltijden [stand, ms tot gewisseld, ms tot geladen]:`, JSON.stringify(tijden))

    // ---------- Ondergrond ----------
    if (ONDERGROND) {
      await page.evaluate(() => { const L = window.__m.layer.getState(); for (const n of ['Geomorfologie', 'Bodemkaart']) L.setLayerVisibility(n, false); L.setLayerVisibility('Veengebieden', false) })
      await page.evaluate(() => { const L = window.__m.layer.getState(); L.setLayerVisibility('Kadastrale Grenzen', true) })
      assert.equal(await label('ondergrond'), 'Ondergrond')
      const bo = await knop('ondergrond').boundingBox(); assert.ok(bo.height >= 44 && bo.width >= 44)
      for (const [naam, lagen] of ONDER) {
        const t0 = Date.now(); await tik('ondergrond'); await page.waitForTimeout(50); const ms = Date.now() - t0
        assert.equal(await label('ondergrond'), naam)
        const s = await stand(ONDER_LAGEN)
        eq(Object.keys(s.lagen).sort(), Object.keys(lagen).sort(), `${naam}: lagen`)
        for (const [n, o] of Object.entries(lagen)) assert.equal(s.lagen[n], o, `${naam}: dekking ${n}`)
        assert.ok(await page.evaluate(() => window.__m.layer.getState().visible['Kadastrale Grenzen']), 'andere laag blijft')
        console.log(`  Ondergrond ${naam}: ${ms} ms`)
        if (SHOTS && ['Reliëf', 'Stuifzand'].includes(naam)) {
          await page.evaluate(async ([naam]) => { const { fromLonLat } = await import('/node_modules/ol/proj.js'); const v = window.__m.map.getState().map.getView(); v.setCenter(fromLonLat(naam === 'Reliëf' ? [5.9, 51.95] : [5.75, 52.3])); v.setZoom(naam === 'Reliëf' ? 12 : 11) }, [naam])
          await page.waitForTimeout(9000); await page.screenshot({ path: `${SHOTS}/ondergrond-${naam.replace(/\W/g, '')}-${scheme}.png` })
        }
      }
      // Samen met een periode: elkaar niet in de weg; Stuifzand actief wordt door beide gebruikt
      await veeg('ondergrond', 70) // vorige: Stuifzand
      assert.equal(await label('ondergrond'), 'Veen' === 'x' ? '' : 'Stuifzand')
      await lang('periode'); await menu('periode', 'Steentijd').click(); await klaar()
      let s = await stand(ONDER_LAGEN)
      assert.ok(s.lagen['Stuifzand actief'] && s.lagen['Stuifzandrelict'] && s.lagen['AHN4 Hillshade NL'], 'Ondergrond Stuifzand blijft staan bij Periode Steentijd')
      assert.ok(Object.keys(s.vast).includes(V.st), 'Periode actief')
      await lang('periode'); await menu('periode', 'Bronstijd').click(); await klaar()
      s = await stand(ONDER_LAGEN)
      assert.ok(s.lagen['Stuifzand actief'], 'Stuifzand actief blijft (Ondergrond heeft hem nog nodig)')
      await tik('ondergrond') // Veen
      s = await stand(ONDER_LAGEN); eq(Object.keys(s.lagen).sort(), ['Bodemkaart', 'Veengebieden'], 'Veen: Stuifzand weg')
      assert.ok(Object.keys(s.vast).includes(V.me), 'Periode blijft staan na Ondergrond-wissel')
      // eigen versie en terug naar standaard
      await page.evaluate(() => window.__m.layer.getState().setLayerOpacity('Veengebieden', 0.3))
      await lang('ondergrond'); await menu('ondergrond', 'Opslaan als mijn Veen').click()
      await tik('ondergrond'); await tik('ondergrond'); await tik('ondergrond'); await tik('ondergrond'); await tik('ondergrond'); await tik('ondergrond'); await tik('ondergrond')
      assert.equal(await label('ondergrond'), 'Veen')
      s = await stand(ONDER_LAGEN); assert.equal(s.lagen['Veengebieden'], 0.3, 'eigen Veen')
      await lang('ondergrond'); await menu('ondergrond', 'Terug naar standaard').click()
      s = await stand(ONDER_LAGEN); assert.equal(s.lagen['Veengebieden'], 0.7, 'standaard Veen terug')
      // Uit herstelt
      await lang('ondergrond'); await menu('ondergrond', 'Uit').click()
      s = await stand(ONDER_LAGEN); eq(Object.keys(s.lagen), [], 'Ondergrond uit: eigen beginstand (geen onderlagen aan)')
      assert.ok(Object.keys((await stand([])).vast).includes(V.me), 'Periode onaangetast door Ondergrond uit')
      // preset zet beide uit
      await tik('ondergrond')
      await page.evaluate(() => window.__m.preset.usePresetStore.getState().applyPreset('veld-geomorfologie'))
      assert.equal(await label('ondergrond'), 'Ondergrond'); assert.equal(await label('periode'), 'Periode')
      if (SHOTS) {
        await tik('ondergrond'); await page.waitForTimeout(500)
        await lang('ondergrond'); await page.screenshot({ path: `${SHOTS}/ondergrond-lijst-${scheme}.png` })
      }
    }
    await page.waitForTimeout(300)
    const ernstig = errors.filter(e => !/Load failed|fetch|NetworkError|Script error/i.test(e))
    assert.deepEqual(ernstig, [], 'geen scriptfouten: ' + errors.join(' | '))
    console.log(`Carrousels (${scheme}) ok; ARCHIS-bestanden opgehaald:`, [...new Set(archis)].join(', '))
    await context.close()
  }
  console.log('Carrousels geslaagd.')
} finally { await browser?.close(); await server.close() }
