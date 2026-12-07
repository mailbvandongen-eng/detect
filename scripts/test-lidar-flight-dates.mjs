import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Vliegdatum van de LiDAR: weergave, Vlaamse dienst en het AHN4-bestand.
const src = ts.transpileModule(readFileSync('src/utils/lidarFlightDates.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText.replace("from 'proj4'", `from '${new URL('../node_modules/proj4/dist/proj4-src.js', import.meta.url).href}'`)
const m = await import('data:text/javascript,' + encodeURIComponent(src))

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

// AHN4-bestand: genoeg kaartbladen, AHN4-periode, bekend blad bij Utrecht.
const data = JSON.parse(readFileSync('public/data/ahn4-vliegdata.json', 'utf8'))
const entries = Object.entries(data.bladen)
assert.ok(entries.length > 1300, 'heel Nederland')
for (const [key, [start, end, sheet]] of entries) {
  assert.match(key, /^\d+_\d+$/)
  assert.ok(start >= '2019-01-01' && end <= '2023-12-31' && start <= end, `${sheet}: ${start}–${end}`)
}
assert.deepEqual(data.bladen['155000_462500'], ['2020-04-04', '2020-04-06', '32BZ2'])

// GPS-tijd uit de puntenwolk: 10CN1, met de hand nagerekend 7 feb 2020 16:37 UTC (bestand aangemaakt dag 38 = 7 feb).
const builder = await import('./build-ahn-flight-dates.mjs')
assert.equal(builder.gpsAdjustedToDate(265128880.316413), '2020-02-07')
console.log('lidar-vliegdata: ok')
