import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Vliegdatum van de LiDAR en 'altijd de nieuwste AHN': weergave, Vlaamse dienst,
// AHN-vliegdata, dekking en versiekeuze.
const transpile = path => ts.transpileModule(readFileSync(path, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText
const toUrl = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
const coverageUrl = toUrl(transpile('src/utils/ahnCoverage.ts'))
const cov = await import(coverageUrl)
const src = transpile('src/utils/lidarFlightDates.ts')
  .replace("from 'proj4'", `from '${new URL('../node_modules/proj4/dist/proj4-src.js', import.meta.url).href}'`)
  .replace("from './ahnCoverage'", `from '${coverageUrl}'`)
const m = await import(toUrl(src))

assert.equal(m.formatFlightRange('2020-04-04', '2020-04-04'), '4 april 2020')
assert.equal(m.formatFlightRange('2020-04-04', '2020-04-06'), '4 – 6 april 2020')
assert.equal(m.formatFlightRange('2021-03-30', '2021-04-02'), '30 maart – 2 april 2021')
assert.equal(m.formatFlightRange('2019-12-28', '2020-01-03'), '28 december 2019 – 3 januari 2020')
assert.equal(m.formatFlightRange('2020-04-05', '2023-06-07'), 'tussen april 2020 en juni 2023, in meerdere vluchten')

// Echt antwoord van geo.api.vlaanderen.be (DHMVII_vdc, text/plain).
const flanders = `@DHMVII_vdc Shape;OpnDatum1;OpnDatum2;OpnDatum3;OpnDatum4;OpnDatum5;SHAPE_Area;FID;OBJECTID;SHAPE_Leng;
 Polygon;28/11/2014;12/3/2015;Null;Null;Null;20784924,5829;755;3381;132503,848186;`
assert.deepEqual(m.parseFlandersFlightDates(flanders), ['2014-11-28', '2015-03-12'])
assert.deepEqual(m.parseFlandersFlightDates('@DHMVII_vdc Shape;OpnDatum1;\n'), [])
// Zoals de dienst het werkelijk stuurt: alles op één regel (regressie 7-12-2026).
assert.deepEqual(m.parseFlandersFlightDates('@DHMVII_vdc Shape;OpnDatum1;OpnDatum2;OpnDatum3;OpnDatum4;OpnDatum5;SHAPE_Area;FID;OBJECTID;SHAPE_Leng; Polygon;5/4/2015;Null;Null;Null;Null;144093306,256;735;3361;74858,9726;'), ['2015-04-05'])
assert.deepEqual(m.parseFlandersFlightDates(''), [])

let calledUrl = ''
const dates = await m.flandersFlightDatesAt([500000, 6600000], async url => { calledUrl = url; return { ok: true, text: async () => flanders } })
assert.deepEqual(dates, ['2014-11-28', '2015-03-12'])
assert.ok(calledUrl.includes('DHMVII_vdc') && calledUrl.includes('EPSG:3857'))

assert.equal(m.ahnSheetKey(157123, 465000), '155000_462500')

// AHN-vliegdata: AHN4 overal, AHN5 voor een groot deel, bekend blad bij Utrecht.
const data = JSON.parse(readFileSync('public/data/ahn-vliegdata.json', 'utf8'))
const entries = Object.values(data.bladen)
assert.ok(entries.filter(e => e[4]).length > 1300, 'AHN4 voor heel Nederland')
assert.ok(entries.filter(e => e[5]).length > 900, 'AHN5 voor een groot deel')
for (const e of entries) {
  if (e[4]) assert.ok(e[4][0] >= '2019-01-01' && e[4][1] <= '2023-12-31' && e[4][0] <= e[4][1], `${e.b} AHN4`)
  if (e[5]) assert.ok(e[5][0] >= '2022-06-01' && e[5][1] <= '2026-12-31' && e[5][0] <= e[5][1], `${e.b} AHN5`)
}
assert.deepEqual(data.bladen['155000_462500'], { 4: ['2020-04-04', '2020-04-06'], 5: ['2023-02-07', '2023-02-26'], b: '32BZ2' })
assert.equal(m.ahnFlightTextFor(data, 'AHN5', 157000, 465000), '7 – 26 februari 2023')
assert.equal(m.ahnFlightTextFor(data, 'AHN4', 157000, 465000), '4 – 6 april 2020')
assert.equal(m.ahnFlightTextFor(data, 'AHN6', 240000, 560000), 'voorjaar 2025')
const later = { x0: 0, y0: 0, vak: 1000, versies: { AHN6: ['22'] }, ahn6Voorjaar2025: ['20'] }
assert.equal(m.ahnFlightTextFor(data, 'AHN6', 500, 500, later), 'voorjaar 2025')
assert.equal(m.ahnFlightTextFor(data, 'AHN6', 1500, 500, later), 'na voorjaar 2025', 'later AHN6-deel krijgt niet de datum van 2025')

// Dekking en versiekeuze (echte dekkingskaart).
const coverage = JSON.parse(readFileSync('public/data/ahn-dekking.json', 'utf8'))
const rdBox = (x, y, d = 1500) => [x - d, y - d, x + d, y + d]
assert.deepEqual(cov.pickAhnVersions(coverage, rdBox(157000, 465000)), ['AHN5'], 'Utrecht: alleen AHN5')
assert.deepEqual(cov.pickAhnVersions(coverage, rdBox(240000, 570000)), ['AHN6'], 'Groningen: alleen AHN6')
assert.deepEqual(cov.pickAhnVersions(coverage, rdBox(166000, 380000)), ['AHN5'], 'Heeze: AHN5')
assert.equal(cov.coverageAt(coverage, 'AHN4', 1, 1), 2, 'AHN4 ligt overal')
const synthetic = { x0: 0, y0: 0, vak: 1000, versies: { AHN6: ['20', '00'], AHN5: ['22', '20'] } }
assert.deepEqual(cov.pickAhnVersions(synthetic, [0, 0, 1999, 1999]), ['AHN6', 'AHN5', 'AHN4'], 'gaten vullen met oudere versies')
assert.deepEqual(cov.pickAhnVersions(synthetic, [0, 0, 999, 999]), ['AHN6'])
assert.deepEqual(cov.pickAhnVersions(synthetic, [1000, 0, 1999, 999]), ['AHN5'], 'AHN6 leeg: niet ophalen')
assert.equal(cov.pickAhnVersions(coverage, [0, 300000, 300000, 620000]).length, 3, 'heel ver uitgezoomd: alles')

// Dekkingsscript: halve vakken midden in het gebied (water, gebouwen) tellen als heel.
const builder2 = await import('./build-ahn-coverage.mjs')
assert.deepEqual(builder2.markInteriorHolesFull(['222', '212', '222']), ['222', '222', '222'])
assert.deepEqual(builder2.markInteriorHolesFull(['000', '122', '222']), ['000', '122', '222'], 'rand blijft half')
assert.deepEqual(builder2.markInteriorHolesFull(['0000', '0222', '0202', '0222']), ['0000', '0222', '0222', '0222'], 'meer midden in de vlucht telt als gedekt')

// GPS-tijd uit de puntenwolk: 10CN1, met de hand nagerekend 7 feb 2020 16:37 UTC (bestand aangemaakt dag 38 = 7 feb).
const builder = await import('./build-ahn-flight-dates.mjs')
assert.equal(builder.gpsAdjustedToDate(265128880.316413), '2020-02-07')
// Brussel: één vlucht, 9 oktober 2021, alleen binnen het Brussels Gewest.
assert.equal(await m.lidarFlightLine([0, 0], [4.3517, 50.8466], { 'LiDAR Brussel 50cm (hillshade)': true }), 'LiDAR Brussel gevlogen: 9 oktober 2021')
assert.equal(await m.lidarFlightLine([0, 0], [5.5, 51.0], { 'LiDAR Brussel 50cm (hillshade)': true }), null, 'buiten Brussel geen datum')
// AHN2: alleen de periode
assert.equal(await m.lidarFlightLine([0, 0], [5.5, 52.0], { 'AHN2 Multi-Hillshade (2007–2012)': true }), 'AHN2 gevlogen: tussen 2007 en 2012')
console.log('lidar-vliegdata: ok')
