// Test: synchronisatiebeslissingen voor vondstenlagen (src/datasets/datasetSync.ts).
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import ts from 'typescript'
const code = ts.transpileModule(readFileSync('src/datasets/datasetSync.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText
const m = {exports: {}}; Function('module', 'exports', 'require', code)(m, m.exports, () => ({}))
const {planDatasetSync: plan} = m.exports

const me = 'me', other = 'other'
const meta = (id, extra = {}) => ({id, naam: id, kleur: '#000', zichtbaar: true, filter: {}, plekken: 1, vondsten: 1, bestandsnaam: id, toegevoegd: '', ...extra})
const rec = (ownerUid, sha256, rawSha, ready = true) => ({ownerUid, sha256, rawSha, ready})
const R = entries => new Map(entries)

// 1. Nieuwe import, cloud leeg → uploaden (alleen na serverantwoord)
let p = plan([meta('a')], R([]), me, true)
assert.deepEqual(p.upload, ['a']); assert.deepEqual(p.download, [])
assert.deepEqual(plan([meta('a')], R([]), me, false).upload, [], 'niet uploaden op basis van cache')

// 2. Nieuw toestel: eigen cloudlaag ontbreekt hier → ophalen
p = plan([], R([['s1', rec(me, 'x', 'r1')]]), me, true)
assert.deepEqual(p.download, ['s1'])

// 3. Zelfde bestand op twee toestellen geïmporteerd → koppelen, niet dubbel uploaden of ophalen
p = plan([meta('a', {rawSha: 'r1'})], R([['s1', rec(me, 'x', 'r1')]]), me, true)
assert.deepEqual(p.link, [{localId: 'a', shareId: 's1'}]); assert.deepEqual(p.upload, []); assert.deepEqual(p.download, [])
// ... ook als de cloudkopie van iemand anders is: dan niet koppelen
p = plan([meta('a', {rawSha: 'r1'})], R([['s1', rec(other, 'x', 'r1')]]), me, true)
assert.deepEqual(p.link, []); assert.deepEqual(p.upload, ['a']); assert.deepEqual(p.download, ['s1'])
// ... twee lokale kopieën van hetzelfde bestand koppelen niet aan dezelfde cloudlaag
p = plan([meta('a', {rawSha: 'r1'}), meta('b', {rawSha: 'r1'})], R([['s1', rec(me, 'x', 'r1')]]), me, true)
assert.equal(p.link.length, 1); assert.deepEqual(p.upload, ['b'])

// 4. Eigen laag al gekoppeld en gelijk → niets doen; eigen kopie wordt nooit opnieuw opgehaald
p = plan([meta('a', {shareId: 's1', shareRol: 'eigenaar', shareSha: 'x'})], R([['s1', rec(me, 'y', 'r1')]]), me, true)
assert.deepEqual(p, {download: [], link: [], remove: [], upload: []})

// 5. Op een ander toestel verwijderd → hier ook weg (alleen bij serverantwoord en als hij echt in de cloud stond)
p = plan([meta('a', {shareId: 's1', shareRol: 'eigenaar', shareSha: 'x'})], R([]), me, true)
assert.deepEqual(p.remove, ['a'])
assert.deepEqual(plan([meta('a', {shareId: 's1', shareRol: 'eigenaar', shareSha: 'x'})], R([]), me, false).remove, [], 'cache is geen bewijs')
assert.deepEqual(plan([meta('a', {shareId: 's1', shareRol: 'eigenaar'})], R([]), me, true).remove, [], 'upload nog bezig: niet weghalen')

// 6. Ontvangen laag: nieuwe versie → opnieuw ophalen; niet meer gedeeld → weg
p = plan([meta('a', {shareId: 's2', shareRol: 'ontvanger', shareSha: 'old'})], R([['s2', rec(other, 'new')]]), me, true)
assert.deepEqual(p.download, ['s2'])
p = plan([meta('a', {shareId: 's2', shareRol: 'ontvanger', shareSha: 'old'})], R([]), me, true)
assert.deepEqual(p.remove, ['a'])
// ontvangen lagen worden nooit geüpload
assert.deepEqual(plan([meta('a', {shareRol: 'ontvanger'})], R([]), me, true).upload, [])

// 7. Half geüploade cloudlaag (ready=false) wordt niet opgehaald
assert.deepEqual(plan([], R([['s1', rec(me, 'x', 'r1', false)]]), me, true).download, [])

console.log('Vondstenlagen synchroniseren passed: uploaden, nieuw toestel, zelfde bestand koppelen, verwijderen elders, cache, ontvangen versies en halve uploads.')
