// Test: grote vondstenlagen (detectDataset) — inlezen, filteren, tellen, popup.
// Gebruikt een kleine vaste testset; met DATASET_FILE=<pad> ook een echt ARCHIS-bestand.
import assert from 'node:assert/strict'
import {readFileSync, existsSync} from 'node:fs'
import {resolve, dirname} from 'node:path'
import ts from 'typescript'

const cache = new Map()
function load(path) {
  path = resolve(path.endsWith('.ts') ? path : path + '.ts')
  if (cache.has(path)) return cache.get(path).exports
  const module = {exports: {}}; cache.set(path, module)
  const code = ts.transpileModule(readFileSync(path, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText
  Function('module', 'exports', 'require', code)(module, module.exports, id => load(resolve(dirname(path), id)))
  return module.exports
}
const D = load('src/datasets/detectDataset.ts')

const per = (code, naam, hoofd) => ({code, naam, van: null, tot: null, hoofd})
const fixture = {
  detectDataset: 1, naam: 'Test', bron: 'Testbron', bronUrl: 'https://example.org',
  lijsten: {
    periode: [per('ROM', 'Romeinse tijd', 'Romeinse tijd'), per('VMEB', 'Middeleeuwen vroeg B', 'Vroege middeleeuwen'), per('IJZL', 'IJzertijd laat', 'IJzertijd'), per('XME', 'Middeleeuwen', 'Middeleeuwen'), per('NTA', 'Nieuwe tijd A', 'Nieuwe tijd')],
    voorwerp: ['Munt', 'Fibula/mantelspeld', 'Aardewerk, handgevormd', 'Kogelpot'],
    subsoort: ["triens/tremissis/'tiers de sol'", 'denarius'],
    materiaal: ['Goud', 'Zilver', 'Brons', 'Keramiek'],
    materiaalGroep: ['Metaal', 'Metaal', 'Metaal', 'Keramiek'],
  },
  plekken: {lon: [5.5, 5.6, 5.7], lat: [51.9, 51.95, 51.85], nk: [10, 100, 1000], nr: [1, 2, 3], plaats: ['Wijk bij Duurstede', 'Elst', 'Tiel'], toponiem: ['DE ROODVOET', '', 'Passewaaij'], beschrijving: ['Akker <b>met</b> vondsten', '', ''], dmin: [null, 20, null], dmax: [null, 40, null]},
  vondsten: {
    p:  [0, 0, 1, 1, 2, 2],
    pb: [1, 0, 2, 0, 3, -1],
    pe: [1, 0, 0, 0, 3, -1],
    v:  [0, 0, 2, 1, 3, -1],
    s:  [0, 1, -1, -1, -1, -1],
    m:  [0, 1, 3, 2, 3, -1],
    n:  [1, 2, 30, 1, 5, 1],
    d:  [null, null, 35, null, null, null],
    t:  ['Madelinus Dorestad', 'Augustus', '', 'Aucissa', 'kogelpot', ''],
  },
}
assert.ok(D.isDetectDataset(fixture))
assert.equal(D.validateDataset(fixture), null)
assert.match(D.validateDataset({...fixture, vondsten: {...fixture.vondsten, p: [0, 0, 1, 1, 2, 9]}}), /beschadigd/)
assert.match(D.validateDataset({...fixture, plekken: {...fixture.plekken, lat: [51.9, 951, 51]}}), /coördinaat/)

const idx = D.buildIndex(fixture)
const run = f => D.applyFilter(fixture, idx, {...D.EMPTY_FILTER, ...f})
// Zonder filter: alles
let r = run({}); assert.equal(r.matchCount, 6); assert.deepEqual(r.plekken, [0, 1, 2])
// Periode Romeins: IJZL–ROM telt ook als Romeins; XME = vroege én late middeleeuwen
assert.deepEqual([...run({perioden: ['Romeinse tijd']}).match], [0, 1, 1, 1, 0, 0])
assert.deepEqual([...run({perioden: ['IJzertijd']}).match], [0, 0, 1, 0, 0, 0])
assert.deepEqual([...run({perioden: ['Late middeleeuwen']}).match], [0, 0, 0, 0, 1, 0])
assert.deepEqual([...run({perioden: ['Onbekend']}).match], [0, 0, 0, 0, 0, 1])
// Tremissen (subsoort) en gouden munten (voorwerp + materiaal)
r = run({subsoorten: [0]}); assert.equal(r.matchCount, 1); assert.deepEqual(r.plekken, [0])
r = run({voorwerpen: [0], materialen: [0]}); assert.equal(r.matchCount, 1)
r = run({voorwerpen: [0, 1]}); assert.equal(r.matchCount, 3); assert.deepEqual(r.plekken, [0, 1])
// Vrij zoeken: alle woorden, ook in plaatsnaam en toponiem
assert.equal(run({tekst: 'dorestad'}).matchCount, 1)
assert.equal(run({tekst: 'roodvoet munt'}).matchCount, 2)
assert.equal(run({tekst: 'x'}).matchCount, 6, 'één letter filtert nog niet')
// Tellingen negeren hun eigen dimensie (zoals in een webwinkel)
r = run({materialen: [0]})
assert.equal(r.telMateriaal.get(1), 1, 'Zilver blijft zichtbaar als keuze naast Goud')
assert.equal(r.telVoorwerp.get(0), 1)
assert.equal(r.telPeriode.get('Vroege middeleeuwen'), 1)
// Snelkeuzes alleen als de waarden bestaan
const presets = D.buildPresets(fixture)
assert.deepEqual(presets.map(p => p.id), ['munten', 'gouden-munten', 'tremissen', 'fibulae', 'goud', 'zilver', 'metaal'])
assert.deepEqual(presets.find(p => p.id === 'metaal').filter.materialen, [0, 1, 2])
assert.ok(D.presetIsActive(presets.find(p => p.id === 'tremissen'), {...D.EMPTY_FILTER, subsoorten: [0]}))
// Popup: passende vondsten eerst, de rest eronder, alles ontsmet
const m = run({subsoorten: [0]}).match
const html = D.plekPopupHtml(fixture, idx, 0, m, '#b45309')
assert.match(html, /1 passend bij je filter/)
assert.match(html, /Verder op deze plek \(1\)/)
assert.ok(html.indexOf('tremissis') < html.indexOf('denarius'))
assert.match(html, /De roodvoet, Wijk bij Duurstede/)
assert.match(html, /plek op ±10 m/)
assert.ok(!html.includes('<b>met</b>'), 'tekst uit het bestand wordt ontsmet')
assert.match(D.plekPopupHtml(fixture, idx, 1, null, '#000'), /20–40 cm diep/)
assert.match(D.plekPopupHtml(fixture, idx, 1, null, '#000'), /30× Aardewerk, handgevormd/)
const s = D.plekSamenvatting(fixture, idx, 0, null)
assert.match(s.name, / en 1 andere vondst$/, 'geen raadselachtige (+1) meer')
// Regressie 21-12-2026: 9999 en 99999 zijn in ARCHIS 'veel, aantal onbekend', geen echte aantallen.
const veel = JSON.parse(JSON.stringify(fixture))
veel.vondsten.n[0] = 9999
assert.match(D.vondstRegel(veel, 0).titel, /veel, aantal onbekend$/)
assert.ok(!D.vondstRegel(veel, 0).titel.includes('9999'), 'geen 9999 in beeld')
veel.vondsten.n[0] = 99999
assert.match(D.vondstRegel(veel, 0).titel, /veel, aantal onbekend$/)

// Echt bestand (optioneel)
const real = process.env.DATASET_FILE
if (real && existsSync(real)) {
  const data = JSON.parse(readFileSync(real, 'utf8'))
  assert.ok(D.isDetectDataset(data)); assert.equal(D.validateDataset(data), null)
  const t0 = performance.now(); const index = D.buildIndex(data); const t1 = performance.now()
  const all = D.applyFilter(data, index, D.EMPTY_FILTER); const t2 = performance.now()
  const ps = D.buildPresets(data)
  const trem = D.applyFilter(data, index, {...D.EMPTY_FILTER, ...ps.find(p => p.id === 'tremissen').filter})
  const goudMunt = D.applyFilter(data, index, {...D.EMPTY_FILTER, ...ps.find(p => p.id === 'gouden-munten').filter})
  const rom = D.applyFilter(data, index, {...D.EMPTY_FILTER, perioden: ['Romeinse tijd'], ...ps.find(p => p.id === 'fibulae').filter})
  assert.equal(all.matchCount, data.vondsten.p.length)
  assert.ok(trem.matchCount > 0 && goudMunt.matchCount >= trem.matchCount)
  console.log(`${data.naam}: ${all.matchCount} vondsten, index ${Math.round(t1 - t0)} ms, filter ${Math.round(t2 - t1)} ms; tremissen ${trem.matchCount}, gouden munten ${goudMunt.matchCount}, Romeinse fibulae ${rom.matchCount}`)
}
console.log('Vondstenlagen passed: inlezen, controle, perioden (ook over grenzen), voorwerp/subsoort/materiaal, zoeken, tellingen, snelkeuzes en veilige popup.')
