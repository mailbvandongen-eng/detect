// Browsertest (iPhone 13 + iPhone SE, WebKit): carrousels Periode, Ondergrond en Archis.
// Indeling van 14 dec 2026 (Bob): Periode = Metaaldetectie/Steentijd, Ondergrond = vier standen, Archis nieuw;
// beheer zonder pijltjes en 'Terug naar standaard', aanpassen met Opslaan/Annuleren.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<map met node_modules/playwright dat WebKit start> [SHOTS=<map>] node scripts/test-carrousels-browser.mjs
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
  const gem = r.lijst.find(k => /vondst|filter/i.test(k.naam) && !/AMK/i.test(k.naam) && k.naam !== 'archis' && k.x < r.vw / 2 && k !== per && Math.abs(k.x - per.x) < 2)
  const arc = r.lijst.find(k => k.naam === 'archis')
  assert.ok(arc, `${tag}: Archis in beeld`)
  assert.ok(Math.abs(arc.x - per.x) < 2 && arc.b <= per.y + 0.5 && per.y - arc.b < 12, `${tag}: Archis direct boven Periode`)
  if (gem && gem !== arc) assert.ok(gem.b <= arc.y + 0.5 && arc.y - gem.b < 12, `${tag}: diamant direct boven Archis`)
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
    const lang = async id => { for (let poging = 0; poging < 3; poging++) { const b = await knop(id).boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up(); await page.waitForTimeout(300); if (await page.getByRole('dialog', { name: `${{ periode: 'Periode', ondergrond: 'Ondergrond', archis: 'Archis' }[id]} beheren` }).count()) return; await page.waitForTimeout(500) } throw new Error('beheervenster opent niet na lang drukken') }
    const NAAM = { periode: 'Periode', ondergrond: 'Ondergrond', archis: 'Archis' }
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


    const PER_LAGEN = ['AMK Monumenten', 'Romeinse wegen (regio)', 'Gewaspercelen', 'Hunebedden', 'Grafheuvels', 'Terpen', 'Stuifzand rond 1900', 'Stuifzandrelict', 'Stuifzand gefixeerd', 'Stuifzand actief']
    const OND_LAGEN = ['AHN4 Hillshade NL', 'Geomorfologie', 'AHN4 Hoogtekaart Kleur', 'AHN4 Multi-Hillshade NL']
    const basis = () => page.evaluate(() => { const v = window.__m.layer.getState().visible; return ['Esri (licht)', 'OpenStreetMap', 'Luchtfoto', 'Luchtfoto (BE)', 'Satelliet (wereld)', 'Hybride (wereld)'].find(n => v[n]) })
    await page.evaluate(() => { const L = window.__m.layer.getState(); L.setLayerVisibility('Esri (licht)', false); L.setLayerVisibility('Luchtfoto', true) })

    // 1. Indeling: drie knoppen, Archis boven Periode, alles binnen beeld zonder overlap
    console.log(`  indeling 13 ${scheme}:`, (await controleerIndeling(page, `iPhone 13 ${scheme}`)).join(' '))
    for (const id of ['periode', 'ondergrond', 'archis']) { const b = await knop(id).boundingBox(); assert.ok(b.width >= 44 && b.height >= 44, `${id}: 44 px`) }
    assert.equal(archis.length, 0, 'niets van ARCHIS opgehaald voor de eerste tik')

    // 2. Periode: Metaaldetectie (lichte kaart) en Steentijd, daarna weer Metaaldetectie
    await tik('periode'); assert.equal(await label('periode'), 'Metaaldetectie')
    s = await stand(PER_LAGEN); eq(Object.keys(s.lagen).sort(), ['AMK Monumenten', 'Gewaspercelen', 'Romeinse wegen (regio)'], 'Metaaldetectie: lagen')
    assert.equal(await basis(), 'Esri (licht)', 'Metaaldetectie: Esri licht')
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/metaaldetectie-${scheme}.png` })
    await tik('periode'); assert.equal(await label('periode'), 'Steentijd')
    s = await stand(PER_LAGEN); eq(Object.keys(s.lagen).sort(), ['Grafheuvels', 'Hunebedden', 'Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzand rond 1900', 'Stuifzandrelict', 'Terpen'], 'Steentijd: lagen')
    assert.equal(await basis(), 'Luchtfoto', 'Steentijd: basiskaart terug zoals hij was')
    await tik('periode'); assert.equal(await label('periode'), 'Metaaldetectie', 'twee standen: weer rond')

    // 3. Ondergrond: vier standen
    const ONDER = [['Geomorfologie', ['AHN4 Hillshade NL', 'Geomorfologie']], ['Reliëf', ['AHN4 Hoogtekaart Kleur', 'AHN4 Multi-Hillshade NL', 'Geomorfologie']], ['LiDAR', ['AHN4 Multi-Hillshade NL']], ['Hoogte', ['AHN4 Hoogtekaart Kleur']]]
    for (const [naam, lijst] of ONDER) {
      await tik('ondergrond'); assert.equal(await label('ondergrond'), naam)
      s = await stand(OND_LAGEN); eq(Object.keys(s.lagen).sort(), [...lijst].sort(), `${naam}: lagen`)
      if (SHOTS && naam === 'Reliëf') await page.screenshot({ path: `${SHOTS}/relief-${scheme}.png` })
    }
    s = await stand(PER_LAGEN); assert.ok(s.lagen['AMK Monumenten'], 'Periode blijft staan naast Ondergrond')

    // 4. Archis: vier standen, alleen de nodige ARCHIS-lagen in het geheugen
    const ARCHIS = [['Metaal', ['vast:archis-metaal']], ['Steentijd', ['vast:archis-steentijd']], ['Metaal + scherven', ['vast:archis-aardewerk-vroeg', 'vast:archis-metaal']], ['Steentijd + scherven + metaal', ['vast:archis-aardewerk-vroeg', 'vast:archis-metaal', 'vast:archis-steentijd']]]
    for (const [naam, ids] of ARCHIS) {
      await tik('archis'); assert.equal(await label('archis'), naam)
      await klaar()
      s = await stand([])
      eq(Object.keys(s.vast).sort(), ids, `${naam}: ARCHIS-lagen`)
      for (const id of ids) eq(s.vast[id], [], `${naam}: ${id} alle perioden`)
      eq(s.geladen.filter(id => id.startsWith('vast:')), ids, `${naam}: alleen nodige lagen in het geheugen`)
      assert.deepEqual(s.fout, [])
      if (SHOTS && naam === 'Metaal') await page.screenshot({ path: `${SHOTS}/archis-metaal-${scheme}.png` })
    }

    // 5. Beheer: geen pijltjes en geen 'Terug naar standaard'; + blijft
    await lang('periode')
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/beheer-lijst-${scheme}.png` })
    assert.equal(await dlg('periode').getByRole('button', { name: /omhoog|omlaag/ }).count(), 0, 'geen pijltjes')
    assert.equal(await dlg('periode').getByRole('button', { name: 'Terug naar standaard' }).count(), 0, 'geen Terug naar standaard')
    assert.equal(await dlg('periode').getByRole('button', { name: 'Stand toevoegen' }).count(), 1, 'plus blijft')
    // 5a. Aanpassen en Annuleren: niets bewaard, kaart terug
    await dlg('periode').getByRole('button', { name: 'Metaaldetectie bewerken' }).click()
    assert.equal(await dlg('periode').getByRole('button', { name: 'Opslaan' }).count(), 0, 'Opslaan pas na een aanpassing')
    await dlg('periode').getByRole('slider', { name: /Transparantie AMK/ }).fill('30')
    await page.waitForTimeout(200)
    s = await stand(PER_LAGEN); assert.equal(s.lagen['AMK Monumenten'], 0.3, 'aanpassing direct op de kaart')
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/beheer-opslaan-${scheme}.png` })
    await dlg('periode').getByRole('button', { name: 'Annuleren' }).click(); await page.waitForTimeout(200)
    eq(await page.evaluate(() => window.__m.preset.usePresetStore.getState().carrousels.periode), undefined, 'Annuleren: niets bewaard')
    s = await stand(PER_LAGEN); assert.equal(s.lagen['AMK Monumenten'], 0.6, 'Annuleren: kaart terug')
    // 5b. Aanpassen en Opslaan
    await dlg('periode').getByRole('button', { name: 'Metaaldetectie bewerken' }).click()
    await dlg('periode').getByRole('slider', { name: /Transparantie AMK/ }).fill('40')
    await dlg('periode').getByRole('button', { name: 'Opslaan' }).click(); await page.waitForTimeout(200)
    let cfg = await page.evaluate(() => window.__m.preset.usePresetStore.getState().carrousels)
    assert.equal(cfg.periode[0].lagen.find(l => l.id === 'AMK Monumenten').dekking, 0.4, 'Opslaan bewaart')
    assert.equal(cfg.versie, 2, 'met versie')
    // 5c. Aanpassen en venster sluiten zonder Opslaan: vervalt
    await dlg('periode').getByRole('button', { name: 'Steentijd bewerken' }).click()
    await dlg('periode').getByRole('button', { name: 'Terpen verwijderen' }).click(); await page.waitForTimeout(150)
    await sluitVenster('periode')
    cfg = await page.evaluate(() => window.__m.preset.usePresetStore.getState().carrousels)
    assert.ok(cfg.periode[1].lagen.some(l => l.id === 'Terpen'), 'sluiten zonder Opslaan: Terpen blijft')
    // 5d. Archis aanpassen: periodefilter per laag, Opslaan
    await lang('archis')
    await dlg('archis').getByRole('button', { name: 'Metaal bewerken', exact: true }).click()
    await dlg('archis').locator('[data-periode="Romeinse tijd"]').first().click()
    await dlg('archis').getByRole('button', { name: 'Opslaan' }).click(); await page.waitForTimeout(200)
    cfg = await page.evaluate(() => window.__m.preset.usePresetStore.getState().carrousels)
    eq(cfg.archis[0].lagen[0].perioden, ['Romeinse tijd'], 'Archis: periodefilter bewaard')
    await sluitVenster('archis')
    await page.evaluate(() => window.__m.preset.usePresetStore.setState({ carrousels: {} }))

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
