// Test: stuifzandlagen (popup, link, categorieën) en vaste ARCHIS-lagen (catalogus, gzip-bestanden,
// overschaduwing door een eigen import, rastergrootte). Zonder browser; zie test-vaste-lagen-browser.mjs voor de kaart.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import ts from 'typescript'

const laad = async pad => import('data:text/javascript,' + encodeURIComponent(ts.transpileModule(readFileSync(pad, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText))

// --- Stuifzand ---
const sz = await laad('src/utils/stuifzandPopup.ts')
assert.deepEqual(sz.STUIFZAND_CATEGORIEEN.map(c => c.laag), ['Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzandrelict'])
assert.deepEqual(sz.STUIFZAND_CATEGORIEEN.map(c => c.kleur), ['#c99a3b', '#7f8a4a', '#a07a6a'], 'kleuren gelijk aan de atlas')
assert.equal(sz.STUIFZAND_1900_KLEUR, '#d9822b')
const html = sz.formatStuifzandPopup({ szId: 'GB-0001', szNaam: 'Hulshorsterzand <b>', szCat: 'cat1', szHa: 1274.3, sz1900Ha: 253.3, szStatus: 'A', szProvincie: 'Gelderland', szGemeente: 'Nunspeet' })
assert.ok(html.includes('Hulshorsterzand &lt;b&gt;'), 'naam ontsnapt')
assert.ok(html.includes('Actief stuifzand'))
assert.ok(html.includes('ca. 1.274 ha'), 'oppervlakte')
assert.ok(html.includes('A · Bevestigde vondst'), 'bewijsstatus')
assert.ok(html.includes('Nunspeet, Gelderland'))
assert.ok(html.includes('href="https://bobvindt.nl/steentijdatlas/#gebied-GB-0001"'), 'link naar de Steentijdatlas')
assert.ok(html.includes('Open in Steentijdatlas'))
assert.ok(html.includes('BIJ12') && html.includes('HGN 1900'), 'bronvermelding')
assert.ok(!sz.formatStuifzandPopup({ szCat: 'cat3', szNaam: 'x' }).includes('Open in Steentijdatlas'), 'geen link zonder id')
assert.ok(sz.formatStuifzand1900Popup({ ha: 1397.8 }).includes('1.398 ha'))
assert.ok(sz.formatStuifzand1900Popup({}).includes('CC BY 4.0'))

// --- Vaste ARCHIS-lagen: catalogus klopt met de bestanden ---
const catalogus = JSON.parse(readFileSync('src/datasets/vasteLagenCatalogus.json', 'utf8'))
assert.equal(catalogus.length, 5)
for (const l of catalogus) {
  const pad = `public/data/archis/${l.bestand}`
  assert.ok(existsSync(pad), `${l.bestand} bestaat`)
  const bytes = readFileSync(pad)
  assert.equal(bytes[0], 0x1f); assert.equal(bytes[1], 0x8b)
  const data = JSON.parse(gunzipSync(bytes).toString('utf8'))
  assert.equal(data.detectDataset, 1)
  assert.equal(data.naam, l.naam, `${l.id}: naam`)
  assert.equal(data.plekken.lon.length, l.plekken, `${l.id}: aantal plekken`)
  assert.equal(data.vondsten.p.length, l.vondsten, `${l.id}: aantal vondsten`)
  assert.equal(data.licentie, 'CC0 1.0')
  assert.ok(l.plekken > 1000)
  // geen namen van vinders of melders in het bestand
  assert.ok(!('vinder' in data.plekken) && !('melder' in data.plekken), `${l.id}: geen persoonsgegevens`)
  const lon = data.plekken.lon, lat = data.plekken.lat
  assert.ok(Math.min(...lon.slice(0, 2000)) > 2.5 && Math.max(...lon.slice(0, 2000)) < 8, `${l.id}: lengtegraad in Nederland`)
  assert.ok(Math.min(...lat.slice(0, 2000)) > 50.5 && Math.max(...lat.slice(0, 2000)) < 54, `${l.id}: breedtegraad in Nederland`)
}
const bot = JSON.parse(gunzipSync(readFileSync('public/data/archis/archis-verbrand-bot-nederland.json.gz')).toString('utf8'))
const VERB = /verbrand|gecremeer|crematie|cremat|brandrest|calcined|gebrand/
const ONT = /\(on\)verbrand\w*|onverbrand\w*|niet[- ]verbrand\w*|niet[- ]gecremeer\w*|geen verbrand\w*|ongecremeer\w*/g
const CREM = bot.lijsten.voorwerp.indexOf('Crematieresten')
assert.ok(CREM >= 0, 'voorwerp Crematieresten aanwezig')
let cremEn = 0, tekstEn = 0
for (let i = 0; i < bot.vondsten.p.length; i++) {
  if (bot.vondsten.v[i] === CREM) { cremEn++; continue }
  tekstEn++
  const mat = bot.lijsten.materiaal[bot.vondsten.m[i]], vw = bot.lijsten.voorwerp[bot.vondsten.v[i]]
  assert.ok(/^Bot/.test(mat) || vw === 'Bot', `verbrand-bot: ${mat}/${vw} is geen bot`)
  assert.ok(VERB.test(bot.vondsten.t[i].toLowerCase().replace(ONT, '')), `verbrand-bot: toelichting "${bot.vondsten.t[i]}" noemt niets verbrands`)
}
assert.ok(cremEn > 1000 && tekstEn > 300, `crematieresten ${cremEn}, bot met toelichting ${tekstEn}`)

// --- Overschaduwing door een import + rastergrootte ---
const store = (await import('node:fs')).readFileSync('src/store/datasetStore.ts', 'utf8')
const fn = store.slice(store.indexOf('export function isOverschaduwd'), store.indexOf('const loaded = new Map'))
const { isOverschaduwd, isZichtbaar } = await import('data:text/javascript,' + encodeURIComponent(ts.transpileModule(fn.replace(/: DatasetMeta\[\]/g, '').replace(/: DatasetMeta/g, ''), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText))
const vast = { id: 'vast:a', vast: true, naam: 'ARCHIS verbrand bot · Nederland', bestandsnaam: 'archis-verbrand-bot-nederland.json', zichtbaar: true }
const eigen = { id: 'x', naam: 'Mijn kopie', bestandsnaam: 'archis-verbrand-bot-nederland.json', zichtbaar: true }
assert.equal(isOverschaduwd(vast, [vast]), false)
assert.equal(isOverschaduwd(vast, [vast, eigen]), true, 'zelfde bestand')
assert.equal(isOverschaduwd(vast, [vast, { ...eigen, bestandsnaam: 'anders.json', naam: vast.naam }]), true, 'zelfde naam')
assert.equal(isOverschaduwd(vast, [vast, { ...eigen, zichtbaar: false }]), false, 'import uit: vaste laag blijft')
assert.equal(isOverschaduwd(vast, [vast, { ...eigen, bestandsnaam: 'anders.json' }]), false, 'andere inhoud')
assert.equal(isZichtbaar({ ...vast, zichtbaar: false }, [vast]), false)
assert.equal(isOverschaduwd(eigen, [vast, eigen]), false, 'een import wordt nooit overschaduwd')
const dm = await laad('src/datasets/detectDataset.ts')
assert.ok(dm.isDetectDataset(bot))
console.log('Vaste lagen passed: stuifzandpopup met link en bronnen, 5 ARCHIS-bestanden (catalogus, aantallen, CC0, Nederland), verbrand-bot-regel, overschaduwing door import.')
