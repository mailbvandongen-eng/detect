import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Carrousels: indeling van 14 dec 2026 (Bob) en omzetting van een oude eigen samenstelling.
const code = ts.transpileModule(readFileSync('src/config/carouselDefaults.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText
const d = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
const namen = c => d.STANDAARD_STANDEN[c].map(s => s.naam)
const lagen = (c, id) => d.STANDAARD_STANDEN[c].find(s => s.id === id).lagen.map(l => l.id)

assert.deepEqual(d.CAROUSEL_IDS, ['periode', 'ondergrond', 'archis'])
assert.deepEqual(namen('periode'), ['Metaaldetectie', 'Steentijd'])
assert.deepEqual(lagen('periode', 'metaaldetectie'), ['AMK Monumenten', 'Romeinse wegen (regio)', 'Gewaspercelen'])
assert.equal(d.STANDAARD_STANDEN.periode[0].basis, 'Esri (licht)', 'Metaaldetectie op de lichte Esri-kaart')
assert.deepEqual(lagen('periode', 'steentijd'), ['Hunebedden', 'Grafheuvels', 'Terpen', 'Stuifzand rond 1900', 'Stuifzandrelict', 'Stuifzand gefixeerd', 'Stuifzand actief'])
assert.deepEqual(namen('ondergrond'), ['Geomorfologie', 'Reliëf', 'LiDAR', 'Hoogte'])
assert.deepEqual(lagen('ondergrond', 'relief').sort(), ['AHN4 Hoogtekaart Kleur', 'AHN4 Multi-Hillshade NL', 'Geomorfologie'].sort(), 'Reliëf = geo + hoogte kleur + lidar')
assert.deepEqual(namen('archis'), ['Metaal', 'Steentijd', 'Metaal + scherven', 'Steentijd + scherven + metaal'])
assert.deepEqual(lagen('archis', 'metaal'), ['vast:archis-metaal'])
assert.deepEqual(lagen('archis', 'steentijd'), ['vast:archis-steentijd'])
assert.deepEqual(lagen('archis', 'metaal-scherven'), ['vast:archis-metaal', 'vast:archis-aardewerk-vroeg'])
assert.deepEqual(lagen('archis', 'alles').sort(), ['vast:archis-aardewerk-vroeg', 'vast:archis-metaal', 'vast:archis-steentijd'])
for (const s of d.STANDAARD_STANDEN.archis) for (const l of s.lagen) assert.deepEqual(l.perioden, [], 'ARCHIS: alle perioden')

// Alle laagnamen bestaan in het laagregister.
const register = readFileSync('src/layers/layerRegistry.ts', 'utf8')
for (const c of d.CAROUSEL_IDS) for (const s of d.STANDAARD_STANDEN[c]) for (const l of s.lagen) {
  if (l.soort === 'laag') assert.ok(register.includes(`'${l.id}': {`), `${l.id} staat in het register`)
}
const vast = JSON.parse(readFileSync('src/datasets/vasteLagenCatalogus.json', 'utf8')).map(x => x.id)
for (const s of d.STANDAARD_STANDEN.archis) for (const l of s.lagen) assert.ok(vast.includes(l.id), `${l.id} is een vaste laag`)

// Oude eigen samenstelling (versie 1): Periode en Ondergrond naar de nieuwe standaard, oud naar het archief.
const oud = { periode: [{ id: 'bronstijd', naam: 'Mijn bronstijd', lagen: [{ soort: 'laag', id: 'Grafheuvels', dekking: 0.4 }] }], ondergrond: [{ id: 'veen', naam: 'Veen', lagen: [] }] }
const nieuw = d.normaliseerCarrousels(oud)
assert.equal(nieuw.periode, undefined)
assert.equal(nieuw.ondergrond, undefined)
assert.equal(nieuw.versie, d.CAROUSEL_VERSIE)
assert.equal(nieuw.archief.periode[0].naam, 'Mijn bronstijd', 'oude samenstelling bewaard')
assert.deepEqual(d.standenVan(nieuw, 'periode').map(s => s.naam), ['Metaaldetectie', 'Steentijd'])
// Een eigen samenstelling van na de omzetting blijft staan (ook na opnieuw normaliseren, bv. uit de cloud).
const eigen = { ...nieuw, periode: [{ id: 'x', naam: 'Eigen', lagen: [] }] }
const weer = d.normaliseerCarrousels(JSON.parse(JSON.stringify(eigen)))
assert.equal(weer.periode[0].naam, 'Eigen')
assert.equal(weer.archief.periode[0].naam, 'Mijn bronstijd', 'archief blijft')
assert.deepEqual(d.normaliseerCarrousels(undefined), {}, 'niets opgeslagen: gewoon de standaard')
// Regressie: een nieuwe eigen samenstelling met versie gaat bij de volgende start niet het archief in.
const later = d.normaliseerCarrousels({ versie: d.CAROUSEL_VERSIE, archis: [{ id: 'a', naam: 'Mijn archis', lagen: [] }], periode: [{ id: 'p', naam: 'Mijn periode', lagen: [] }] })
assert.equal(later.periode[0].naam, 'Mijn periode')
assert.equal(later.archief, undefined)
const st = readFileSync('src/store/carouselStore.ts', 'utf8')
assert.ok(/carrousels\.versie = CAROUSEL_VERSIE/.test(st), 'opslaan zet altijd de versie')
console.log('carrousels (indeling 14 dec 2026): ok')
