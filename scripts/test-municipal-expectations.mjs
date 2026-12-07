import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import ts from 'typescript'

// Gemeentelijke verwachtingskaarten: indeling, popup en de opgeslagen kopie.
const util = await import('data:text/javascript,' + encodeURIComponent(ts.transpileModule(readFileSync('src/utils/municipalExpectation.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText))
const c = util.classifyExpectation

// Echte omschrijvingen uit de bronnen (dec 2026).
const cases = {
  hoog: ['Hoog', 'Hoge verwachting', 'Hoge archeologische verwachting', 'Hoge verwachting, historische kern', 'Zeer hoog',
    'hoge verwachting, waarschijnlijk goede conservering', 'Gebieden van hoge archeologische verwachting'],
  middelhoog: ['Middelhoog', 'Gematigde verwachting', 'Middelhoge archeologische verwachting', 'middelmatige verwachting', 'Gebieden van middelhoge archeologische verwachting'],
  laag: ['Laag', 'Lage verwachting', 'Lage archeologische verwachting', 'lage verwachting, natte landschapszones', 'Zeer lage verwachting'],
  geen: ['Geen verwachting', 'Geen', 'Gebied zonder waarde', 'Gebieden zonder archeologische waarde', 'Geen vervolgonderzoek', 'Geen onderzoeksgebied', 'verstoord tot onder archeologisch niveau'],
  waarde: ['Terrein van hoge archeologische waarde', 'Terrein van archeologische waarde', 'Gemeentelijk archeologisch monument', 'Zeer groot',
    'Vastgestelde waarde', 'Rijksmonument', 'Middeleeuwse kern', 'Zone met archeologische waarde 1', 'Beschermde Rijksmonumenten', 'Gebieden van zeer hoge archeologische waarde'],
  overig: ['Duingebied en strand', 'Onderzoeksgebied A', 'Zone met archeologische verwachting', 'water', 'Archeologie Maatwerk 1', ''],
}
for (const [expected, values] of Object.entries(cases)) {
  for (const value of values) assert.equal(c(value), expected, `"${value}" hoort bij ${expected}`)
}

const html = util.formatMunicipalExpectationPopup({ k: 'hoog', t: '<b>x</b>', r: 'vanaf 100 m2' }, {
  gemeente: 'Ede', titel: 'Kaart', bron: 'Gemeente Ede', licentie: 'CC0', url: 'javascript:alert(1)',
})
assert.ok(html.includes('Verwachtingskaart Ede'))
assert.ok(html.includes('Hoge verwachting'))
assert.ok(html.includes('&lt;b&gt;x&lt;/b&gt;'), 'tekst ontsnapt')
assert.ok(!html.includes('javascript:'), 'alleen https-links')
assert.ok(html.includes('vanaf 100 m2'))

// De kopie in de app: index klopt met de bestanden, alle klassen geldig.
const dir = 'public/data/gemeentelijke-verwachtingen'
const index = JSON.parse(readFileSync(`${dir}/index.json`, 'utf8'))
const keys = new Set(util.EXPECTATION_CLASSES.map(item => item.key))
assert.ok(index.length >= 10, 'minstens 10 gemeentekaarten')
for (const source of index) {
  assert.ok(source.gemeente && source.bron && source.licentie && source.titel, `${source.id}: bronvermelding`)
  let count = 0
  for (const part of source.bestanden) {
    assert.ok(existsSync(`${dir}/${part.file}`), `${part.file} bestaat`)
    const data = JSON.parse(readFileSync(`${dir}/${part.file}`, 'utf8'))
    for (const feature of data.features) {
      assert.ok(keys.has(feature.properties.k), `${part.file}: klasse ${feature.properties.k}`)
      if (feature.properties.t !== undefined) assert.equal(typeof data.teksten[feature.properties.t], 'string')
      const [lon, lat] = JSON.stringify(feature.geometry.coordinates).match(/-?\d+\.\d+/g).map(Number)
      assert.ok(lon > 3 && lon < 7.5 && lat > 50.5 && lat < 54, `${part.file}: in Nederland`)
    }
    count += data.features.length
  }
  assert.equal(count, source.features, `${source.id}: aantal vlakken`)
}

// Vakkeuze: alleen wat in beeld is, en niets twee keer.
const layerSrc = readFileSync('src/layers/municipalExpectationsOL.ts', 'utf8')
const fnSrc = layerSrc.slice(layerSrc.indexOf('export function intersects'), layerSrc.indexOf('export function createMunicipal'))
const pick = await import('data:text/javascript,' + encodeURIComponent(ts.transpileModule(fnSrc, {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText))
const ede = index.find(s => s.id === 'ede')
const center = ede.bestanden[0].bbox
const view = [center[0], center[1], center[0] + 0.001, center[1] + 0.001]
const first = pick.filesForExtent(index, view, new Set())
assert.ok(first.some(f => f.file === ede.bestanden[0].file))
assert.ok(first.length < ede.bestanden.length, 'niet heel Ede tegelijk')
assert.equal(pick.filesForExtent(index, view, new Set(first.map(f => f.file))).length, 0, 'geladen vakken niet opnieuw')
assert.equal(pick.filesForExtent(index, [5.55, 51.38, 5.6, 51.4], new Set()).length, 0, 'Heeze: geen gemeentekaart')
const plain = util.formatMunicipalExpectationPopup({ k: 'laag', t: 'lage verwachting', x: 'natte zones' })
assert.equal((plain.match(/lage verwachting/gi) || []).length, 1, 'niveau niet dubbel')
assert.ok(plain.includes('natte zones'))
assert.ok(util.formatMunicipalExpectationPopup({ k: 'hoog', t: 'Hoge verwachting, historische kern' }).includes('historische kern'))
assert.ok(util.formatMunicipalExpectationPopup({ k: 'laag', t: 'Zeer lage verwachting' }).includes('Zeer lage'), 'zeer blijft zichtbaar')
console.log('gemeentelijke verwachtingen: ok')
