import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Archeologie in bestemmingsplannen: indeling in niveaus, kaartregels en pop-up.
const code = ts.transpileModule(readFileSync('src/utils/archeologieBestemming.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText
const m = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

// Echte namen uit PDOK (dec 2026) -> laag
const gevallen = {
  'Waarde - Archeologie 1': '1', 'Waarde - Archeologie - 3': '3', 'Waarde - Archeologie 4 middelhoog': '4',
  'Waarde - Archeologische verwachting 2': '2', 'Waarde - Archeologie hoge verwachting': 'hoog', 'Waarde - Archeologie zeer hoge waarde': 'hoog',
  'Waarde - Archeologie middelhoge verwachting': 'middelhoog', 'Waarde - Archeologie (lage verwachting)': 'laag', 'Waarde - Archeologie 8': '7',
  'Waarde - Archeologie': 'zonder', 'Waarde - Archeologie-Verwachting': 'zonder', 'Waarde - Maastrichts Erfgoed - Archeologie': 'zonder',
  'Waarde - Cultuurhistorisch waardevol ensemble': 'cultuurhistorie', 'Waarde - Maastrichts Erfgoed - Cultuurhistorie': 'cultuurhistorie',
}
for (const [naam, laag] of Object.entries(gevallen)) assert.equal(m.laagVan(naam)?.key, laag, naam)
assert.equal(m.laagVan('Leiding - Gas'), null, 'geen archeologie')

assert.equal(m.isGeldig({ planstatus: 'vastgesteld', historisch: '0' }), true)
assert.equal(m.isGeldig({ planstatus: 'onherroepelijk', historisch: '0' }), true)
assert.equal(m.isGeldig({ planstatus: 'ontwerp', historisch: '0' }), false)
assert.equal(m.isGeldig({ planstatus: 'vastgesteld', historisch: '1' }), false)

// Losse lagen, elk een eigen kleur (vormgever: niet te veel op elkaar)
assert.equal(m.BESTEMMINGSPLAN_LAGEN.length, 12)
const kleuren = m.BESTEMMINGSPLAN_LAGEN.map(l => l.kleur)
assert.equal(new Set(kleuren).size, kleuren.length, 'elke laag een andere kleur')
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
for (let i = 0; i < kleuren.length; i++) for (let j = i + 1; j < kleuren.length; j++) {
  const [a, b] = [rgb(kleuren[i]), rgb(kleuren[j])]
  const afstand = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  assert.ok(afstand > 60, `kleuren ${m.BESTEMMINGSPLAN_LAGEN[i].label} en ${m.BESTEMMINGSPLAN_LAGEN[j].label} lijken te veel op elkaar (${Math.round(afstand)})`)
}

// Kaartregels per laag (regressies 17/18-12-2026)
for (const l of m.BESTEMMINGSPLAN_LAGEN) {
  const sld = m.bestemmingsplanSld(l.key)
  assert.ok(encodeURIComponent(sld).length < 6500, `${l.key}: binnen de lengtegrens van PDOK (431)`)
  assert.ok(sld.includes('xmlns:ogc="http://www.opengis.net/ogc"') && sld.includes('singleChar="." escape="!"'), `${l.key}: anders negeert MapServer het filter`)
  assert.equal((sld.match(/<Rule>/g) || []).length, 1, `${l.key}: één regel; MapServer tekent elke passende regel, uitsluiten alleen met Not`)
  assert.ok(sld.includes('<ogc:Not>') && sld.includes('ontwerp'), `${l.key}: ontwerpen uitgesloten`)
}
assert.ok(m.bestemmingsplanSld('zonder').includes('*rcheolog*1*'), 'zonder niveau sluit niveaus uit')
const sld = m.bestemmingsplanSld('zonder')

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
assert.equal(m.archeologieBestemmingPopup([f({ naam: 'Waarde - Archeologie 1', planstatus: 'vastgesteld', historisch: '0' })], laag => laag !== 'Bestemmingsplan archeologie 1'), null, 'laag uit: niet in de pop-up')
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
// Regressie 19-12-2026: het grotere beeld werd te groot getekend (vlakken schoven weg per zoomstap).
// De kaart moet de echte resolutie van het grotere beeld krijgen: zelfde gebied gedeeld door de nieuwe pixels.
const mp = m.meerPixels(url(468, 1013, 468 * 38))
const pw = Number(new URL(mp.url).searchParams.get('WIDTH')), ph = Number(new URL(mp.url).searchParams.get('HEIGHT'))
assert.ok(mp.resolutie, 'resolutie mee bij meer pixels')
assert.ok(Math.abs(mp.resolutie[0] * pw - 468 * 38) < 1e-6, 'breedte klopt: resolutie x pixels = gebied')
assert.ok(Math.abs(mp.resolutie[1] * ph - 10000) < 1e-6, 'hoogte klopt: resolutie x pixels = gebied')
assert.ok(mp.resolutie[0] <= 11.01, 'onder de PDOK-grens')
assert.equal(m.meerPixels(url(468, 1013, 468 * 5)).resolutie, undefined, 'ingezoomd: resolutie niet aanpassen')
console.log('archeologie in bestemmingsplannen: ok')
