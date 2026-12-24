// Browsertest (iPhone 13, WebKit): stuifzandlagen aan/uit met popup en link; vaste ARCHIS-lagen laden pas bij
// aanzetten, filter, geen dubbele punten bij een import van hetzelfde bestand, tweede keer uit de opslag van het toestel.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<map met node_modules/playwright dat WebKit start> node scripts/test-vaste-lagen-browser.mjs
// (De stuifzandlagen lezen live van de Steentijdatlas; zonder internet vervalt dat deel met een melding.)
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { createServer } from 'vite'

const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const base = server.resolvedUrls.local[0]
let browser
try {
  browser = await webkit.launch({ headless: true })
  const context = await browser.newContext({ ...devices['iPhone 13'] })
  const page = await context.newPage()
  const errors = []
  const archisRequests = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (r.url().includes('/data/archis/')) archisRequests.push(r.url()) })
  const start = async () => {
    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 })
    // Synchrone verwijzingen naar de stores (waitForFunction wacht niet op async-functies).
    await page.evaluate(async () => {
      window.__m = { layer: (await import('/src/store/layerStore.ts')).useLayerStore, ds: (await import('/src/store/datasetStore.ts')), map: (await import('/src/store/mapStore.ts')).useMapStore }
    })
    await page.waitForFunction(() => !!window.__m.map.getState().map, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
  }
  const zoekLagen = async term => {
    if (!(await page.getByPlaceholder('Zoek een laag').count())) await page.getByRole('button', { name: 'Kaartlagen openen' }).click()
    await page.getByPlaceholder('Zoek een laag').fill(term)
    await page.waitForTimeout(300)
  }
  const sluitLagen = async () => { await page.getByRole('button', { name: 'Kaartlagen sluiten' }).first().click().catch(() => page.keyboard.press('Escape')) }
  const naarPlek = (lon, lat, zoom) => page.evaluate(async ([lon, lat, zoom]) => {
    const { useMapStore } = await import('/src/store/mapStore.ts')
    const { fromLonLat } = await import('/node_modules/ol/proj.js')
    const v = useMapStore.getState().map.getView(); v.setCenter(fromLonLat([lon, lat])); v.setZoom(zoom)
  }, [lon, lat, zoom])
  const sluitPopup = async () => { await page.getByRole('button', { name: 'Sluiten', exact: true }).last().click({ timeout: 5000 }).catch(() => undefined); await page.waitForTimeout(300) }
  const midden = async () => { await page.waitForTimeout(900); const s = page.viewportSize(); await page.mouse.click(s.width / 2, s.height / 2) }
  const popupTekst = async () => { await page.waitForTimeout(1500); return page.evaluate(() => document.body.innerText) }

  await start()

  // ---------- Stuifzand ----------
  await zoekLagen('stuifzand')
  const rijen = await page.getByText(/^Stuifzand/).allInnerTexts()
  for (const naam of ['Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900']) assert.ok(rijen.includes(naam), `laag ${naam} staat in Kaartlagen`)
  let internet = true
  try { await page.request.get('https://mailbvandongen-eng.github.io/steentijdatlas/data/classificatie.json', { timeout: 15000 }) } catch { internet = false }
  if (!internet) console.log('Geen internet: stuifzanddeel overgeslagen')
  else {
    await page.getByText('Stuifzand actief', { exact: true }).first().click()
    const laag = () => page.evaluate(async () => {
      const { useLayerStore } = await import('/src/store/layerStore.ts')
      const l = useLayerStore.getState().layers['Stuifzand actief']
      return l ? { n: l.getSource().getFeatures().length, zichtbaar: l.getVisible() } : null
    })
    await page.waitForFunction(() => !!window.__m.layer.getState().layers['Stuifzand actief'], null, { timeout: 60000 })
    const actief = await laag()
    assert.ok(actief.n > 100 && actief.zichtbaar, `actief stuifzand heeft ${actief.n} vlakken en is zichtbaar`)
    await sluitLagen()
    const midden1 = await page.evaluate(async () => {
      const { useLayerStore } = await import('/src/store/layerStore.ts'); const { useMapStore } = await import('/src/store/mapStore.ts')
      const f = useLayerStore.getState().layers['Stuifzand actief'].getSource().getFeatures().find(x => x.get('szNaam') === 'Hulshorsterzand') || useLayerStore.getState().layers['Stuifzand actief'].getSource().getFeatures()[0]
      const g = f.getGeometry(); const p = (g.getType() === 'Polygon' ? g.getInteriorPoint() : g.getPolygon(0).getInteriorPoint()).getCoordinates()
      const v = useMapStore.getState().map.getView(); v.setCenter([p[0], p[1]]); v.setZoom(14)
      return f.get('szId')
    })
    await midden()
    const tekst = await popupTekst()
    assert.ok(tekst.includes('Actief stuifzand'), 'popup noemt de categorie')
    assert.ok(tekst.includes('Bewijsstatus'), 'popup noemt de bewijsstatus')
    assert.ok(tekst.includes('Oppervlakte'), 'popup noemt de oppervlakte')
    const href = await page.getByText('Open in Steentijdatlas').first().getAttribute('href')
    assert.equal(href, `https://bobvindt.nl/steentijdatlas/#gebied-${midden1}`, 'link naar het gebied in de atlas')
    await sluitPopup()
    // relict + 1900 + gefixeerd: allemaal aan en weer uit
    await zoekLagen('stuifzand')
    for (const n of ['Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900']) await page.getByText(n, { exact: true }).first().click()
    await page.waitForFunction(() => { const l = window.__m.layer.getState().layers; return ['Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900'].every(n => l[n] && l[n].getSource().getFeatures().length > 0) }, null, { timeout: 60000 })
    const aantallen = await page.evaluate(async () => { const { useLayerStore } = await import('/src/store/layerStore.ts'); const l = useLayerStore.getState().layers; return Object.fromEntries(['Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900'].map(n => [n, l[n].getSource().getFeatures().length])) })
    assert.ok(aantallen['Stuifzand gefixeerd'] > aantallen['Stuifzand actief'] && aantallen['Stuifzandrelict'] > 20 && aantallen['Stuifzand rond 1900'] > 100, JSON.stringify(aantallen))
    for (const n of ['Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900']) await page.getByText(n, { exact: true }).first().click()
    const uit = await page.evaluate(async () => { const { useLayerStore } = await import('/src/store/layerStore.ts'); const l = useLayerStore.getState().layers; return ['Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900'].map(n => l[n].getVisible()) })
    assert.deepEqual(uit, [false, false, false, false], 'alles weer uit')
    console.log('Stuifzand:', JSON.stringify(aantallen))
    await sluitLagen()
  }

  // ---------- Vaste ARCHIS-lagen ----------
  assert.equal(archisRequests.length, 0, 'er is niets van ARCHIS opgehaald zolang de lagen uit staan')
  await zoekLagen('archis')
  const namen = ['Steentijd', 'Metaal', 'Aardewerk oud', 'Aardewerk nieuw', 'Verbrand bot']
  for (const n of namen) assert.ok(await page.getByText(n, { exact: true }).count() > 0, `${n} in Kaartlagen`)
  assert.equal(archisRequests.length, 0, 'zoeken in Kaartlagen haalt niets op')
  const klaar = () => page.waitForFunction(() => { const s = window.__m.ds.useDatasetStore.getState(); return Object.values(s.vastStatus).length > 0 && Object.values(s.vastStatus).every(x => x.status !== 'laden') }, null, { timeout: 120000, polling: 200 })
  await page.getByText('Verbrand bot', { exact: true }).first().click()
  await klaar()
  assert.equal(archisRequests.length, 1, 'precies één bestand opgehaald: ' + archisRequests.join(','))
  assert.ok(archisRequests[0].includes('archis-verbrand-bot-nederland.json.gz'))
  const stand = () => page.evaluate(async () => {
    const { useDatasetStore, getLoadedDataset } = await import('/src/store/datasetStore.ts'); const { useMapStore } = await import('/src/store/mapStore.ts')
    const s = useDatasetStore.getState()
    return { fout: s.vastStatus && Object.values(s.vastStatus).map(x => x.fout).filter(Boolean), geladen: s.datasets.filter(d => getLoadedDataset(d.id)).map(d => d.id),
      lagen: useMapStore.getState().map.getLayers().getArray().filter(l => l.get('datasetId') && l.getVisible()).map(l => [l.get('title'), l.getSource().getFeatures().length]) }
  })
  let s = await stand()
  assert.deepEqual(s.geladen, ['vast:archis-verbrand-bot'], 'alleen de aangezette laag is in het geheugen')
  assert.equal(s.lagen.length, 1); assert.equal(s.lagen[0][1], 1973, 'verbrand bot: alle 1973 vindplekken als punt')
  // popup bij een punt
  await sluitLagen()
  await page.evaluate(async () => {
    const { useMapStore } = await import('/src/store/mapStore.ts'); const map = useMapStore.getState().map
    const l = map.getLayers().getArray().find(x => x.get('datasetId') && x.getVisible()); const f = l.getSource().getFeatures()[0]
    const v = map.getView(); v.setCenter(f.getGeometry().getCoordinates()); v.setZoom(15)
  })
  await midden()
  const t1 = await popupTekst()
  assert.ok(t1.includes('ARCHIS verbrand bot'), 'popup van een vindplek: ' + t1.slice(0, 400))
  await sluitPopup()
  // filter
  const totaal = await page.evaluate(async () => {
    const { useDatasetStore, getLoadedDataset } = await import('/src/store/datasetStore.ts')
    const st = useDatasetStore.getState(); const id = 'vast:archis-verbrand-bot'; const e = getLoadedDataset(id)
    const voor = e.result.plekken.length
    const mat = e.data.lijsten.materiaal.findIndex(m => /menselijk/i.test(m))
    st.setFilter(id, { materialen: [mat] })
    return { voor, na: getLoadedDataset(id).result.plekken.length }
  })
  assert.ok(totaal.na > 0 && totaal.na < totaal.voor, `filter menselijk bot: ${totaal.voor} -> ${totaal.na}`)
  await page.waitForTimeout(500)
  s = await stand(); assert.equal(s.lagen[0][1], totaal.na, 'kaart volgt het filter')
  await page.evaluate(async () => { const { useDatasetStore } = await import('/src/store/datasetStore.ts'); useDatasetStore.getState().resetFilter('vast:archis-verbrand-bot') })
  // grote laag: uitgezoomd bollen, ingezoomd punten in beeld
  await zoekLagen('archis')
  await page.getByText('Steentijd', { exact: true }).first().click()
  await klaar(); await sluitLagen()
  await naarPlek(5.3, 52.1, 7); await page.waitForTimeout(1500)
  s = await stand()
  const steen7 = s.lagen.filter(l => l[0].includes('steentijd'))
  const bollen = steen7.find(l => l[0].includes('(bollen)'))
  assert.ok(bollen && bollen[1] > 100 && bollen[1] < 5000, 'uitgezoomd: raster van bollen ' + JSON.stringify(s.lagen))
  await naarPlek(5.9, 52.2, 12); await page.waitForTimeout(1500)
  s = await stand()
  const punten = s.lagen.find(l => l[0].includes('steentijd') && !l[0].includes('(bollen)'))
  assert.ok(punten && punten[1] > 50 && punten[1] < 31974, 'ingezoomd: alleen de punten in beeld ' + JSON.stringify(s.lagen))
  // import van hetzelfde bestand: niet dubbel
  const data = JSON.parse(gunzipSync(readFileSync('public/data/archis/archis-verbrand-bot-nederland.json.gz')).toString('utf8'))
  await page.evaluate(async d => { const { useDatasetStore } = await import('/src/store/datasetStore.ts'); await useDatasetStore.getState().addDataset(d, 'archis-verbrand-bot-nederland.json') }, data)
  await page.waitForTimeout(800)
  await naarPlek(5.3, 52.1, 7); await page.waitForTimeout(1200)
  s = await stand()
  const bot = s.lagen.filter(l => l[0].includes('verbrand bot'))
  assert.equal(bot.length, 1, 'verbrand bot staat één keer op de kaart (import wint van de vaste laag): ' + JSON.stringify(bot))
  const metas = await page.evaluate(async () => (await import('/src/store/datasetStore.ts')).useDatasetStore.getState().datasets.filter(d => /verbrand/.test(d.naam)).map(d => [d.id.startsWith('vast:'), d.zichtbaar]))
  assert.equal(metas.length, 2, 'vaste laag en import bestaan naast elkaar'); 
  // opnieuw laden: vaste lagen komen uit de opslag van het toestel, geen nieuwe download; keuzes blijven
  archisRequests.length = 0
  await start(); await page.waitForTimeout(3000)
  s = await stand()
  // Schone lei (2.54.1): na opnieuw openen staat alles uit; zelf aanzetten komt uit de opslag van het toestel.
  assert.deepEqual(s.geladen, [], 'na opnieuw openen staat geen vaste laag aan')
  await page.evaluate(async () => (await import('/src/store/datasetStore.ts')).useDatasetStore.getState().toggleVisibility('vast:archis-steentijd'))
  await page.waitForTimeout(4000)
  s = await stand()
  assert.ok(s.geladen.includes('vast:archis-steentijd'), 'weer aan te zetten: ' + JSON.stringify(s.geladen))
  assert.equal(archisRequests.length, 0, 'tweede keer geen download: ' + archisRequests.join(','))
  assert.deepEqual(errors.filter(e => !/Firebase|network|NetworkError|Load failed/i.test(e)), [], 'geen scriptfouten')
  console.log('iPhone vaste lagen passed: stuifzand aan/uit met popup en link; ARCHIS lazy (0 aanvragen uit), filter, bollen uitgezoomd en punten in beeld, geen dubbele punten bij import, tweede keer uit toestelopslag.')
} finally {
  await browser?.close()
  await server.close()
}
