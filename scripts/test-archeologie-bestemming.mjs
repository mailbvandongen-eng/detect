import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Archeologie in bestemmingsplannen: indeling in niveaus, kaartregels en pop-up.
const code = ts.transpileModule(readFileSync('src/utils/archeologieBestemming.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText
const m = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

// Echte namen uit PDOK (dec 2026)
const gevallen = {
  'Waarde - Archeologie 1': '1', 'Waarde - Archeologie - 3': '3', 'Waarde - Archeologie 4 middelhoog': '4',
  'Waarde - Archeologische verwachting 2': '2', 'Waarde - Archeologie hoge verwachting': 'hoog',
  'Waarde - Archeologie middelhoge verwachting': 'middelhoog', 'Waarde - Archeologie (lage verwachting)': 'laag',
  'Waarde - Archeologie': 'zonder', 'Waarde - Archeologie-Verwachting': 'zonder', 'Waarde - Maastrichts Erfgoed - Archeologie': 'zonder',
}
for (const [naam, niveau] of Object.entries(gevallen)) assert.equal(m.niveauVan(naam)?.key, niveau, naam)
assert.equal(m.niveauVan('Leiding - Gas'), null, 'geen archeologie')
assert.equal(m.niveauVan('Waarde - Cultuurhistorie - 2'), null)

assert.equal(m.isGeldig({ planstatus: 'vastgesteld', historisch: '0' }), true)
assert.equal(m.isGeldig({ planstatus: 'onherroepelijk', historisch: '0' }), true)
assert.equal(m.isGeldig({ planstatus: 'ontwerp', historisch: '0' }), false)
assert.equal(m.isGeldig({ planstatus: 'vastgesteld', historisch: '1' }), false)

// Kaartregels: PDOK weigert aanvragen boven ~7.000 tekens (HTTP 431, regressie 17-12-2026)
const sld = m.archeologieSld()
assert.ok(encodeURIComponent(sld).length < 7000, `kaartregels te lang voor PDOK: ${encodeURIComponent(sld).length}`)
assert.ok(sld.includes('xmlns:ogc="http://www.opengis.net/ogc"'), 'namespaces nodig, anders negeert MapServer het filter')
assert.ok(sld.includes('singleChar="." escape="!"'), 'attributen nodig, anders negeert MapServer het filter')
assert.ok(sld.indexOf('ontwerp') < sld.indexOf('rcheolog'), 'eerste regel verbergt ontwerpen')

// Pop-up
const f = (props, id = 'dubbelbestemming.x') => ({ id, properties: props })
const html = m.archeologieBestemmingPopup([
  f({ naam: 'Waarde - Archeologie 1', planstatus: 'vastgesteld', historisch: '0', typeplan: 'bestemmingsplan', datum: '2014-04-30', plangebied: 'P1', verwijzingnaartekst: 'http://ruimtelijkeplannen.nl/documents/P1/r_P1.html#arch' }),
  f({ naam: 'Waarde - Archeologie 1', planstatus: 'vastgesteld', historisch: '0', plangebied: 'P1' }),
  f({ naam: 'Waarde - Archeologie 2', planstatus: 'ontwerp', historisch: '0', plangebied: 'P2' }),
  f({ naam: 'Leiding - Gas', planstatus: 'vastgesteld', historisch: '0', plangebied: 'P1' }),
  f({ identificatie: 'P1', naam: 'Buitengebied <Test>' }, 'plangebied.y'),
])
assert.ok(html.includes('Waarde - Archeologie 1'))
assert.ok(html.includes('Buitengebied &lt;Test&gt;'), 'plannaam, ontsnapt')
assert.ok(html.includes('30 april 2014'))
assert.ok(html.includes('https://ruimtelijkeplannen.nl/documents/P1/r_P1.html#arch'), 'link naar de regels, via https')
assert.equal((html.match(/Waarde - Archeologie 1/g) || []).length, 1, 'zelfde vlak niet dubbel')
assert.ok(!html.includes('Archeologie 2'), 'ontwerp niet in de pop-up')
assert.ok(!html.includes('Leiding'), 'andere dubbelbestemmingen niet')
assert.equal(m.archeologieBestemmingPopup([f({ naam: 'Leiding - Gas', planstatus: 'vastgesteld' })]), null)
// Regressie 18-12-2026: uitgezoomd tekende PDOK niets (alleen onder ~12 m per pixel).
const url = (w, h, breedte) => `https://service.pdok.nl/kadaster/plu/wms/v1_0?SERVICE=WMS&REQUEST=GetMap&WIDTH=${w}&HEIGHT=${h}&BBOX=600000,6690000,${600000 + breedte},6700000&SLD_BODY=${encodeURIComponent(sld)}`
const groter = new URL(m.meerPixelsUrl(url(468, 1013, 468 * 38)))
assert.ok(Number(groter.searchParams.get('WIDTH')) >= 468 * 38 / 11 - 1, 'zoveel pixels dat de resolutie onder 11 m komt')
assert.ok(Number(groter.searchParams.get('HEIGHT')) <= 4000, 'binnen de 4000 pixels van PDOK')
assert.equal(groter.searchParams.get('BBOX'), '600000,6690000,617784,6700000', 'zelfde gebied')
assert.ok(groter.toString().length < 7400, 'adres blijft binnen de lengtegrens')
assert.equal(m.meerPixelsUrl(url(468, 1013, 468 * 5)), url(468, 1013, 468 * 5), 'ingezoomd: niets veranderen')
const ver = new URL(m.meerPixelsUrl(url(1000, 2000, 1000 * 80)))
assert.equal(Number(ver.searchParams.get('HEIGHT')), 4000, 'heel ver uit: begrensd op 4000')
console.log('archeologie in bestemmingsplannen: ok')
