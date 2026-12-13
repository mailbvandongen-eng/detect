// Browsertest (iPhone 13 + iPhone SE, WebKit): carrousels Periode en Ondergrond; 2.46.0: alleen icoon, beheervenster (lang drukken), eigen samenstelling.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<map met node_modules/playwright dat WebKit start> [ZONDER_ONDERGROND=1] [SHOTS=<map>] node scripts/test-carrousels-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const SHOTS = process.env.SHOTS
const ONDERGROND = !process.env.ZONDER_ONDERGROND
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

// Indeling van de kaartknoppen: Reset links en GPS rechts onderaan op gelijke hoogte, Periode links en Ondergrond rechts erboven, de vondstendiamant direct boven Periode, niets overlapt.
async function controleerIndeling(page, tag) {
  const r = await page.evaluate(() => {
    const rect = el => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom } }
    const knoppen = [...document.querySelectorAll('button.fixed')].filter(b => { const x = b.getBoundingClientRect(); return x.width > 0 && x.width <= 60 && x.height <= 60 && getComputedStyle(b).visibility !== 'hidden' && x.top > 0 })
    const lijst = knoppen.map(b => ({ naam: b.getAttribute('data-carousel') || b.getAttribute('title') || b.getAttribute('aria-label') || '?', ...rect(b) }))
    const schaal = document.querySelector('.ol-scale-line'); const attr = document.querySelector('.ol-attribution')
    return { vw: innerWidth, vh: innerHeight, lijst, schaal: schaal && rect(schaal), attr: attr && rect(attr) }
  })
  const per = r.lijst.find(k => k.naam === 'periode'), ond = r.lijst.find(k => k.naam === 'ondergrond')
  const res = r.lijst.find(k => /^Reset/.test(k.naam)), gps = r.lijst.find(k => /gps|locatie/i.test(k.naam) && k.x > r.vw / 2)
  assert.ok(per && ond && res && gps, `${tag}: Periode, Ondergrond, Reset en GPS in beeld (${r.lijst.map(k => k.naam).join(' | ')})`)
  assert.equal(Math.round(per.y), Math.round(ond.y), `${tag}: Periode en Ondergrond op dezelfde hoogte (${per.y} / ${ond.y})`)
  assert.equal(Math.round(res.y), Math.round(gps.y), `${tag}: Reset en GPS op dezelfde hoogte (${res.y} / ${gps.y})`)
  assert.equal(Math.round(res.b), Math.round(gps.b), `${tag}: Reset en GPS zelfde onderkant`)
  assert.ok(per.b <= res.y + 0.5 && ond.b <= gps.y + 0.5, `${tag}: Periode en Ondergrond boven de onderste rij`)
  assert.ok(res.y - per.b < 12 && gps.y - ond.b < 12, `${tag}: geen gat tussen de rijen`)
  assert.ok(per.x < r.vw / 2 && ond.x > r.vw / 2 && res.x < r.vw / 2, `${tag}: Periode en Reset links, Ondergrond en GPS rechts`)
  assert.ok(Math.abs(per.x - res.x) < 2 && Math.abs(ond.x - gps.x) < 2, `${tag}: kolommen onder elkaar`)
  const gem = r.lijst.find(k => /vondst|filter/i.test(k.naam) && !/AMK/i.test(k.naam) && k.x < r.vw / 2 && k !== per && Math.abs(k.x - per.x) < 2)
  if (gem) assert.ok(gem.b <= per.y + 0.5 && per.y - gem.b < 12, `${tag}: diamant direct boven Periode`)
  assert.equal(r.lijst.filter(k => /AMK doorzoeken/.test(k.naam)).length, 0, `${tag}: AMK doorzoeken niet in beeld`)
  if (r.schaal && r.schaal.w > 0) assert.ok(r.schaal.r < ond.x && (r.schaal.y >= per.b || r.schaal.b <= per.y || r.schaal.r <= per.x || r.schaal.x >= per.r), `${tag}: schaalbalk niet onder of tegen Periode`)
  for (let i = 0; i < r.lijst.length; i++) {
    const a = r.lijst[i]
    assert.ok(a.x >= 0 && a.r <= r.vw && a.y >= 0 && a.b <= r.vh, `${tag}: ${a.naam} binnen beeld`)
    for (let j = i + 1; j < r.lijst.length; j++) {
      const b = r.lijst[j]
      assert.ok(a.r <= b.x + 0.5 || b.r <= a.x + 0.5 || a.b <= b.y + 0.5 || b.b <= a.y + 0.5, `${tag}: ${a.naam} overlapt ${b.naam}`)
    }
  }
  if (r.schaal && r.schaal.w > 0) for (const k of r.lijst) assert.ok(k.r <= r.schaal.x || k.x >= r.schaal.r || k.b <= r.schaal.y || k.y >= r.schaal.b, `${tag}: ${k.naam} overlapt de schaalbalk`)
  return r.lijst.map(k => `${k.naam}@${Math.round(k.x)},${Math.round(k.y)}`)
}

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
        car: await import('/src/store/carouselStore.ts'), cust: (await import('/src/store/customLayerStore.ts')).useCustomLayerStore, defs: await import('/src/config/carouselDefaults.ts'), settings: (await import('/src/store/settingsStore.ts')).useSettingsStore }
    })
    await page.waitForFunction(() => !!window.__m.map.getState().map, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
    await page.evaluate(s => window.__m.settings.getState().setColorScheme(s), scheme)

    const knop = id => page.locator(`[data-carousel="${id}"]`)
    const label = async id => { await page.waitForTimeout(150); assert.equal((await knop(id).innerText()).trim(), '', `${id}: geen tekst op de knop`); const a = await knop(id).getAttribute('aria-label'); return a.split(': ')[1] === 'uit' ? a.split(': ')[0] : a.split(': ')[1] }
    const tik = async id => { const b = await knop(id).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.up() }
    const veeg = async (id, dx) => { const b = await knop(id).boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + dx / 2, y, { steps: 3 }); await page.mouse.move(x + dx, y, { steps: 3 }); await page.mouse.up() }
    const lang = async id => { for (let poging = 0; poging < 3; poging++) { const b = await knop(id).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up(); await page.waitForTimeout(300); if (await page.getByRole('dialog', { name: `${{ periode: 'Periode', ondergrond: 'Ondergrond' }[id]} beheren` }).count()) return; await page.waitForTimeout(500) } throw new Error('beheervenster opent niet na lang drukken') }
    const NAAM = { periode: 'Periode', ondergrond: 'Ondergrond' }
    const dlg = id => page.getByRole('dialog', { name: `${NAAM[id]} beheren` })
    const menu = (id, naam) => dlg(id).getByRole('button', { name: naam, exact: true })
    const sluitVenster = async id => { await dlg(id).getByRole('button', { name: /sluiten$/ }).last().click(); await page.waitForTimeout(200) }
    const stand = names => page.evaluate(names => {
      const L = window.__m.layer.getState(), D = window.__m.ds.useDatasetStore.getState()
      return { lagen: Object.fromEntries(names.filter(n => L.visible[n]).map(n => [n, L.opacity[n]])),
        vast: Object.fromEntries(D.datasets.filter(d => d.vast && d.zichtbaar).map(d => [d.id, d.filter.perioden])),
        geladen: D.datasets.filter(d => window.__m.ds.getLoadedDataset(d.id)).map(d => d.id).sort(),
        fout: Object.values(D.vastStatus).map(x => x.fout).filter(Boolean) }
    }, names)
    let s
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

    // Indeling: knoppen zonder tekst, gelijke hoogte, diamant boven Periode, geen overlap; presetknop en monumentzoeker weg
    console.log(`  indeling ${scheme}:`, (await controleerIndeling(page, `iPhone 13 ${scheme}`)).join(' '))
    assert.equal(await page.getByTitle('Presets', { exact: true }).count(), 0, 'presetknop niet in beeld')
    await page.getByTitle('Zoeken', { exact: false }).first().click({ timeout: 3000 }).catch(() => undefined)
    assert.equal(await page.getByRole('button', { name: 'Zoek in monumenten' }).count(), 0, 'monumentzoeker niet in de zoekbalk')
    await page.keyboard.press('Escape')
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/knoppen-${scheme}.png` })

    // 4. Lang drukken: beheervenster met lijst, kiezen
    await lang('periode')
    await dlg('periode').waitFor()
    // 2.46.1: na lang drukken geen tekstselectie en geen contextmenu; invoervelden blijven selecteerbaar
    {
      const r2 = await page.evaluate(() => {
        const inp = document.createElement('input'); inp.type = 'text'; document.querySelector('[data-carousel-beheer]').appendChild(inp)
        const stijl = e => { const c = getComputedStyle(e); return (c.userSelect || c.webkitUserSelect) }
        const uit = { selectie: String(getSelection()), knop: stijl(document.querySelector('[data-carousel-beheer] button')), veld: stijl(inp), kaartknop: stijl(document.querySelector('button[data-carousel="periode"]')), callout: getComputedStyle(document.querySelector('button[data-carousel="periode"]')).getPropertyValue('-webkit-touch-callout') }
        inp.remove(); return uit
      })
      assert.equal(r2.selectie, '', 'geen tekstselectie na lang drukken'); assert.equal(r2.knop, 'none'); assert.equal(r2.kaartknop, 'none'); assert.notEqual(r2.veld, 'none', 'invoerveld blijft selecteerbaar')
      const prevented = await page.evaluate(() => { const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); document.querySelector('button[data-carousel="periode"]').dispatchEvent(ev); return ev.defaultPrevented })
      assert.ok(prevented, 'contextmenu op carrouselknop voorkomen')
    }
    const items = await page.locator('[data-carousel-beheer="lijst"] > button, [data-carousel-beheer="lijst"] [data-stand] > button:first-child').allInnerTexts()
    eq(items.map(x => x.trim()), ['Uit', ...PERIODE.map(p => p[0])], 'lijst')
    if (SHOTS) { await page.waitForTimeout(600); await page.screenshot({ path: `${SHOTS}/periode-beheer-lijst-${scheme}.png` }) }
    for (const it of await dlg('periode').locator('[data-carousel-beheer] button').all()) { const hh = await it.evaluate(e => e.offsetHeight); assert.ok(hh >= 44, `knop minstens 44 px: ${await it.innerText()} ${hh}`) }
    await menu('periode', 'Bronstijd').click(); await page.waitForTimeout(300)
    assert.equal(await dlg('periode').count(), 0, 'venster sluit na kiezen')
    assert.equal(await label('periode'), 'Bronstijd'); await klaar()

    // 5. Eigen samenstelling: nieuwe stand (leeg), hernoemen, lagen met + (gewone laag, ARCHIS-laag, import), transparantie
    await page.evaluate(() => { const L = window.__m.layer.getState(); L.setLayerVisibility('Romeinse wegen (regio)', true) })
    await page.evaluate(() => window.__m.cust.getState().addLayer({ name: 'Mijn kaartje', type: 'geojson', sourceFileName: 'k.geojson', visible: false, opacity: 1, features: { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: [5.9, 51.9] }, properties: {} }] } }))
    await lang('periode')
    await dlg('periode').getByRole('button', { name: 'Stand toevoegen' }).click()
    await dlg('periode').getByRole('button', { name: 'Lege stand', exact: true }).click()
    const naamVeld = dlg('periode').getByLabel('Naam van de stand')
    await naamVeld.fill('Mijn test'); await naamVeld.press('Enter'); await page.waitForTimeout(200)
    let cfg = await page.evaluate(() => window.__m.preset.usePresetStore.getState().carrousels.periode)
    eq(cfg.map(x => x.naam), [...PERIODE.map(p => p[0]), 'Mijn test'], 'stand toegevoegd en hernoemd')
    assert.ok(!(await page.evaluate(() => !!window.__m.preset.usePresetStore.getState().carrousels.ondergrond)), 'Ondergrond blijft standaard')
    const voegToe = async (zoek, sleutel) => {
      await dlg('periode').getByRole('button', { name: 'Laag toevoegen' }).click()
      await dlg('periode').getByLabel('Zoek een laag').fill(zoek)
      await dlg('periode').locator(`[data-keuze="${sleutel}"]`).click(); await page.waitForTimeout(150)
    }
    await voegToe('kastelen', 'laag:Kastelen')
    await voegToe('verbrand', 'vast:vast:archis-verbrand-bot')
    await voegToe('Eigen import', 'dataset:imp1')
    await voegToe('Mijn kaartje', `import:${await page.evaluate(() => window.__m.cust.getState().layers[0].id)}`)
    // periodefilter van de ARCHIS-laag en transparantie van Kastelen
    await dlg('periode').locator('[data-periode="Bronstijd"]').click()
    await dlg('periode').getByLabel('Transparantie Kastelen').fill('30')
    await dlg('periode').getByLabel('Transparantie Mijn kaartje').fill('55')
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/periode-beheer-stand-${scheme}.png` })
    cfg = (await page.evaluate(() => window.__m.preset.usePresetStore.getState().carrousels.periode)).find(x => x.naam === 'Mijn test')
    eq(cfg.lagen.map(l => `${l.soort}:${l.id}`).filter(x => !x.startsWith('import:')), ['laag:Kastelen', 'vast:vast:archis-verbrand-bot', 'dataset:imp1'])
    assert.equal(cfg.lagen[0].dekking, 0.3, 'transparantie bewaard'); eq(cfg.lagen[1].perioden, ['Bronstijd'])
    assert.equal(cfg.lagen[3].dekking, 0.55)
    // zoekveld en lijst tonen ook de ARCHIS-lagen en de import
    await dlg('periode').getByRole('button', { name: 'Laag toevoegen' }).click()
    assert.ok(await dlg('periode').locator('[data-keuze="vast:vast:archis-metaal"]').count() === 0, 'groepen zijn dicht')
    await dlg('periode').getByRole('button', { name: /^Archeologische lagen/ }).click()
    assert.ok(await dlg('periode').locator('[data-keuze="vast:vast:archis-metaal"]').count() === 1, 'vaste ARCHIS-laag staat in de lijst')
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/periode-beheer-kies-${scheme}.png` })
    await dlg('periode').getByRole('button', { name: 'Terug' }).click()
    await dlg('periode').getByRole('button', { name: 'Terug' }).click()
    // De nieuwe stand kiezen: precies zijn lagen
    await menu('periode', 'Mijn test').click(); await klaar()
    assert.equal(await label('periode'), 'Mijn test')
    s = await stand([...PERIODE_LAGEN, 'Kastelen'])
    eq(s.lagen, { 'Kastelen': 0.3 }, 'eigen stand: alleen zijn lagen (AMK, wegen en andere periodelagen uit)')
    eq(s.vast, { [V.bot]: ['Bronstijd'] }, 'eigen stand: ARCHIS-laag met periodefilter')
    eq(s.geladen.filter(id => id.startsWith('vast:')), [V.bot], 'alleen nodige ARCHIS in geheugen')
    assert.ok(await page.evaluate(() => window.__m.ds.useDatasetStore.getState().datasets.find(d => d.id === 'imp1').zichtbaar), 'import aan')
    const impId = await page.evaluate(() => window.__m.cust.getState().layers[0].id)
    eq(await page.evaluate(() => { const x = window.__m.cust.getState().layers[0]; return [x.visible, x.opacity] }), [true, 0.55], 'import aan met transparantie')
    assert.ok(await page.evaluate(() => window.__m.layer.getState().visible['Romeinse wegen (regio)'] === false), 'wegen horen er niet bij')

    // 5b. Laag verwijderen werkt meteen op de kaart, Ongedaan maken brengt hem terug
    await lang('periode'); await dlg('periode').getByRole('button', { name: 'Mijn test bewerken' }).click()
    await dlg('periode').getByRole('button', { name: 'Kastelen verwijderen' }).click(); await page.waitForTimeout(150)
    assert.ok(!(await stand(['Kastelen'])).lagen['Kastelen'], 'laag verwijderd en van de kaart')
    await dlg('periode').getByRole('button', { name: /Ongedaan maken/ }).click(); await page.waitForTimeout(150)
    eq((await stand(['Kastelen'])).lagen, { 'Kastelen': 0.3 }, 'ongedaan: laag terug met transparantie')
    // basiskaart per stand
    await dlg('periode').getByLabel('Basiskaart').selectOption('OpenStreetMap'); await page.waitForTimeout(150)
    assert.ok(await page.evaluate(() => window.__m.layer.getState().visible['OpenStreetMap'] && !window.__m.layer.getState().visible['Esri (licht)']), 'basiskaart van de stand')
    await dlg('periode').getByRole('button', { name: 'Terug' }).click()
    // volgorde
    await dlg('periode').getByRole('button', { name: 'Mijn test omhoog' }).click()
    eq((await page.evaluate(() => window.__m.preset.usePresetStore.getState().carrousels.periode)).map(x => x.naam).slice(-2), ['Mijn test', 'Nieuwe tijd'], 'verplaatst')
    await dlg('periode').getByRole('button', { name: 'Mijn test omlaag' }).click()
    await sluitVenster('periode')

    // 5d. Stand verwijderen (actieve): naar de eerste stand, lagen van de verwijderde stand van de kaart
    await lang('periode'); await menu('periode', 'Mijn test').click(); await klaar()
    await lang('periode'); await dlg('periode').getByRole('button', { name: 'Mijn test bewerken' }).click()
    await dlg('periode').getByRole('button', { name: 'Stand verwijderen' }).click(); await page.waitForTimeout(300)
    assert.equal(await label('periode'), 'Steentijd', 'actieve stand weg: naar de eerste')
    await klaar()
    s = await stand([...PERIODE_LAGEN, 'Kastelen'])
    assert.ok(!s.lagen['Kastelen'] && s.lagen['Hunebedden'], 'lagen van de verwijderde stand weg')
    assert.ok(!(await page.evaluate(() => window.__m.cust.getState().layers[0].visible)), 'import van de verwijderde stand uit')
    assert.ok(await page.evaluate(() => window.__m.layer.getState().visible['Esri (licht)'] && !window.__m.layer.getState().visible['OpenStreetMap']), 'basiskaart terug na de stand met eigen basiskaart')
    await dlg('periode').getByRole('button', { name: /Ongedaan maken/ }).click(); await page.waitForTimeout(200)
    assert.ok(await dlg('periode').getByRole('button', { name: 'Mijn test', exact: true }).count() === 1, 'stand terug na Ongedaan maken')
    await sluitVenster('periode')

    // 5e. Terug naar standaard: bevestiging, ongedaan maken
    await lang('periode'); await dlg('periode').getByRole('button', { name: 'Terug naar standaard' }).click()
    assert.ok(await dlg('periode').getByRole('alertdialog').count() === 1, 'vraagt eerst om bevestiging')
    await dlg('periode').getByRole('button', { name: 'Nee' }).click()
    assert.ok(await page.evaluate(() => !!window.__m.preset.usePresetStore.getState().carrousels.periode), 'Nee laat alles staan')
    await dlg('periode').getByRole('button', { name: 'Terug naar standaard' }).click(); await dlg('periode').getByRole('button', { name: 'Ja' }).click(); await page.waitForTimeout(300)
    assert.ok(await page.evaluate(() => !window.__m.preset.usePresetStore.getState().carrousels.periode), 'standaard terug')
    eq((await page.evaluate(() => window.__m.car.standenNu('periode'))).map(x => x.naam), PERIODE.map(p => p[0]))
    await dlg('periode').getByRole('button', { name: /Ongedaan maken/ }).click(); await page.waitForTimeout(200)
    assert.ok(await page.evaluate(() => window.__m.preset.usePresetStore.getState().carrousels.periode.some(x => x.naam === 'Mijn test')), 'ongedaan: eigen samenstelling terug')
    await dlg('periode').getByRole('button', { name: 'Terug naar standaard' }).click(); await dlg('periode').getByRole('button', { name: 'Ja' }).click(); await page.waitForTimeout(300)
    await sluitVenster('periode')

    // 5f. Oude eigen versies (2.44/2.45) worden omgezet, niets gaat verloren
    const oud = await page.evaluate(() => {
      const { usePresetStore } = window.__m.preset
      const p = (id, extra) => ({ id, name: 'Mijn', icon: 'Layers', isBuiltIn: false, verborgen: true, layers: [], ...extra })
      const oudeState = { presets: [...usePresetStore.getState().presets,
        p('stand-periode-bronstijd', { layers: ['AMK Monumenten', 'Romeinse wegen (regio)'], layerOpacities: { 'AMK Monumenten': 0.3, 'Romeinse wegen (regio)': 1 }, vasteLagen: ['vast:archis-metaal'], vasteFilters: { 'vast:archis-metaal': ['Bronstijd'] } }),
        p('stand-ondergrond-veen', { layers: ['Bodemkaart', 'Veengebieden'], layerOpacities: { 'Bodemkaart': 0.6, 'Veengebieden': 0.3 } })], customDefaults: null, updatedAt: 1 }
      const migrate = usePresetStore.persist.getOptions().migrate
      const n = migrate(JSON.parse(JSON.stringify(oudeState)), 34)
      const cloud = window.__m.preset.normaliseerPresetGegevens(JSON.parse(JSON.stringify(oudeState)))
      return { n: { presets: n.presets.map(x => x.id), car: n.carrousels }, cloud: { presets: cloud.presets.map(x => x.id), car: cloud.carrousels } }
    })
    for (const k of ['n', 'cloud']) {
      assert.ok(!oud[k].presets.some(i => i.startsWith('stand-')), `${k}: oude eigen versies uit de presetlijst`)
      const br = oud[k].car.periode.find(x => x.id === 'bronstijd')
      eq(br.lagen, [{ soort: 'laag', id: 'AMK Monumenten', dekking: 0.3 }, { soort: 'laag', id: 'Romeinse wegen (regio)', dekking: 1 }, { soort: 'vast', id: 'vast:archis-metaal', perioden: ['Bronstijd'] }], `${k}: eigen Bronstijd omgezet`)
      eq(oud[k].car.periode.map(x => x.id), PERIODE.map((p, i) => ['steentijd', 'bronstijd', 'ijzertijd', 'romeins', 'vroege-me', 'late-me', 'nieuwe-tijd'][i]), `${k}: andere standen blijven`)
      eq(oud[k].car.ondergrond.find(x => x.id === 'veen').lagen, [{ soort: 'laag', id: 'Bodemkaart', dekking: 0.6 }, { soort: 'laag', id: 'Veengebieden', dekking: 0.3 }], `${k}: eigen Veen omgezet`)
    }

    // 6. Uit: zet terug wat er vóór de carrousel stond
    await lang('periode'); await menu('periode', 'Uit').click(); await page.waitForTimeout(200)
    assert.equal(await label('periode'), 'Periode')
    assert.equal(await knop('periode').getAttribute('data-carousel-aan'), 'nee')
    s = await stand([...PERIODE_LAGEN, 'Kastelen'])
    eq(s.lagen, { 'Romeinse wegen (regio)': 0.8 }, 'Uit: alleen de eigen beginstand')
    eq(s.vast, {}, 'Uit: geen ARCHIS'); eq(s.geladen.filter(id => id.startsWith('vast:')), [], 'Uit: geheugen vrij')
    eq(await page.evaluate(() => window.__m.ds.useDatasetStore.getState().datasets.find(d => d.id === 'vast:archis-metaal').filter.perioden), ['Nieuwe tijd'], 'filter van de gebruiker terug')
    assert.ok(await page.evaluate(() => window.__m.layer.getState().visible['Bodemkaart']), 'onbeheerde laag onaangeroerd')
    assert.ok(await page.evaluate(() => window.__m.ds.useDatasetStore.getState().datasets.find(d => d.id === 'imp1').zichtbaar), 'import van de gebruiker weer aan')

    // 7. Preset en Reset zetten de carrousel uit
    await tik('periode'); await klaar()
    await page.evaluate(() => window.__m.preset.usePresetStore.getState().applyPreset('detectie-metaal'))
    assert.equal(await label('periode'), 'Periode', 'preset zet de carrousel uit')
    eq(await page.evaluate(() => window.__m.car.useCarouselStore.getState().voor.periode), null)
    // Vondst/preset-functies blijven werken: presetlijst heeft geen eigen standen
    assert.equal(await page.getByTitle('Presets', { exact: true }).count(), 0, 'presetknop niet in beeld (Bob 13-12)')
    const ids = await page.evaluate(() => window.__m.preset.zichtbarePresets(window.__m.preset.usePresetStore.getState().presets).map(p => p.id))
    assert.ok(!ids.some(i => i.startsWith('stand-')) && ids.includes('detectie-metaal'), 'presets bestaan nog intern')
    await tik('periode'); await klaar()
    await page.getByTitle(/^Reset/).first().click(); await page.waitForTimeout(500)
    assert.equal(await label('periode'), 'Periode', 'Reset zet de carrousel uit')
    eq((await stand([])).vast, {}, 'Reset: ARCHIS uit')
    // 7b. Herladen houdt alles: opslag (lokaal) en cloud-normalisatie
    await page.evaluate(() => { const st = window.__m.car.useCarouselStore.getState(); const id = st.voegStandToe('periode', 'leeg'); st.hernoem('periode', id, 'Mijn test'); st.voegLaagToe('periode', id, { soort: 'laag', id: 'Kastelen', dekking: 0.3 }); st.voegLaagToe('periode', id, { soort: 'vast', id: 'vast:archis-verbrand-bot', perioden: ['Bronstijd'] }); st.zetBasisVanStand('periode', id, 'OpenStreetMap') })
    const opslag = await page.evaluate(() => JSON.stringify(window.__m.preset.usePresetStore.getState().carrousels))
    const cloud = await page.evaluate(() => { const { normaliseerPresetGegevens, usePresetStore } = window.__m.preset; const st = JSON.parse(JSON.stringify({ presets: usePresetStore.getState().presets, carrousels: usePresetStore.getState().carrousels })); const n = normaliseerPresetGegevens(st); const n2 = normaliseerPresetGegevens(n); return { stabiel: JSON.stringify(n) === JSON.stringify(n2), zelfde: JSON.stringify(n.carrousels) === JSON.stringify(st.carrousels), geenOud: !n.presets.some(p => p.id.startsWith('stand-')) } })
    assert.ok(cloud.stabiel && cloud.zelfde && cloud.geenOud, 'cloud-normalisatie: ' + JSON.stringify(cloud))
    await page.waitForTimeout(400)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 })
    await page.evaluate(async () => { window.__m = { layer: (await import('/src/store/layerStore.ts')).useLayerStore, ds: await import('/src/store/datasetStore.ts'), map: (await import('/src/store/mapStore.ts')).useMapStore, preset: await import('/src/store/presetStore.ts'), car: await import('/src/store/carouselStore.ts'), cust: (await import('/src/store/customLayerStore.ts')).useCustomLayerStore, defs: await import('/src/config/carouselDefaults.ts'), settings: (await import('/src/store/settingsStore.ts')).useSettingsStore } })
    await page.waitForFunction(() => !!window.__m.map.getState().map, null, { timeout: 60000 })
    assert.equal(await page.evaluate(() => JSON.stringify(window.__m.preset.usePresetStore.getState().carrousels)), opslag, 'na herladen is de samenstelling er nog')
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 4000 }).catch(() => undefined)
    // De carrousel is na herladen uit (niets vanzelf); de eigen stand is er in de lijst
    await lang('periode'); assert.ok(await dlg('periode').getByRole('button', { name: 'Mijn test', exact: true }).count() === 1, 'eigen stand in de lijst na herladen'); await sluitVenster('periode')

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
      // eigen samenstelling en terug naar standaard (de actieve stand past meteen aan)
      await lang('ondergrond'); await dlg('ondergrond').getByRole('button', { name: 'Veen bewerken' }).click()
      await dlg('ondergrond').getByLabel('Transparantie Veengebieden').fill('30'); await page.waitForTimeout(150)
      s = await stand(ONDER_LAGEN); assert.equal(s.lagen['Veengebieden'], 0.3, 'eigen Veen meteen op de kaart')
      // ARCHIS-laag en eigen import in Ondergrond; de periodecarrousel blijft onaangeroerd
      await dlg('ondergrond').getByRole('button', { name: 'Laag toevoegen' }).click()
      await dlg('ondergrond').getByLabel('Zoek een laag').fill('middeleeuwen en nieuwe'); await dlg('ondergrond').locator('[data-keuze^="vast:"]').first().click()
      await page.waitForTimeout(200)
      assert.ok(Object.keys((await stand([])).vast).length >= 1, 'ARCHIS-laag uit Ondergrond-stand aan')
      await dlg('ondergrond').getByRole('button', { name: /Verwijderen$/ }).count()
      await sluitVenster('ondergrond')
      await lang('ondergrond'); await dlg('ondergrond').getByRole('button', { name: 'Terug naar standaard' }).click(); await dlg('ondergrond').getByRole('button', { name: 'Ja' }).click(); await page.waitForTimeout(300)
      await sluitVenster('ondergrond')
      s = await stand(ONDER_LAGEN); assert.equal(s.lagen['Veengebieden'], 0.7, 'standaard Veen terug')
      // Uit herstelt
      await lang('ondergrond'); await menu('ondergrond', 'Uit').click(); await page.waitForTimeout(200)
      s = await stand(ONDER_LAGEN); eq(Object.keys(s.lagen), [], 'Ondergrond uit: eigen beginstand (geen onderlagen aan)')
      assert.ok(Object.keys((await stand([])).vast).includes(V.me), 'Periode onaangetast door Ondergrond uit')
      // preset zet beide uit
      await tik('ondergrond')
      await page.evaluate(() => window.__m.preset.usePresetStore.getState().applyPreset('veld-geomorfologie'))
      assert.equal(await label('ondergrond'), 'Ondergrond'); assert.equal(await label('periode'), 'Periode')
      if (SHOTS) {
        await tik('ondergrond'); await page.waitForTimeout(500)
        await lang('ondergrond'); await page.screenshot({ path: `${SHOTS}/ondergrond-beheer-${scheme}.png` })
      }
    }
    await page.waitForTimeout(300)
    const ernstig = errors.filter(e => !/Load failed|fetch|NetworkError|Script error/i.test(e))
    assert.deepEqual(ernstig, [], 'geen scriptfouten: ' + errors.join(' | '))
    console.log(`Carrousels (${scheme}) ok; ARCHIS-bestanden opgehaald:`, [...new Set(archis)].join(', '))
    await context.close()
  }
  // Smal toestel (iPhone SE): zelfde indeling zonder overlap
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({ ...devices['iPhone SE'], colorScheme: scheme })
    const page = await context.newPage()
    await page.goto(base, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
    await page.evaluate(async s => { (await import('/src/store/settingsStore.ts')).useSettingsStore.getState().setColorScheme(s); const D = await import('/src/store/datasetStore.ts'); window.__d = D; D.useDatasetStore.getState().toggleVisibility('vast:archis-steentijd') }, scheme)
    await page.waitForFunction(() => window.__d.getLoadedDataset('vast:archis-steentijd'), null, { timeout: 120000, polling: 200 })
    console.log(`  indeling SE ${scheme}:`, (await controleerIndeling(page, `iPhone SE ${scheme}`)).join(' '))
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/knoppen-se-${scheme}.png` })
    await context.close()
  }
  console.log('Carrousels geslaagd.')
} finally { await browser?.close(); await server.close() }
