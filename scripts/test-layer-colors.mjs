import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Laagkleur en dekking van vlakken (vormgever, 16 dec 2026).
const laad = async pad => import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(readFileSync(pad, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText).toString('base64'))
const c = await laad('src/utils/color.ts')

assert.equal(c.normaliseerHex('#2563EB'), '#2563eb')
assert.equal(c.normaliseerHex('2563eb'), '#2563eb')
assert.equal(c.normaliseerHex('#abc'), '#aabbcc')
assert.equal(c.normaliseerHex('#12345'), null)
assert.equal(c.normaliseerHex('rood'), null)
for (const hex of ['#2563eb', '#ef4444', '#22c55e', '#000000', '#ffffff', '#7c5ac7']) {
  const { h, s, v } = c.hexNaarHsv(hex)
  assert.equal(c.hsvNaarHex(h, s, v), hex, `heen en terug ${hex}`)
}
assert.equal(c.hsvNaarHex(0, 1, 1), '#ff0000')
assert.equal(c.hsvNaarHex(120, 1, 1), '#00ff00')
const t = c.tinten('#3b82f6')
assert.equal(t.length, 7)
assert.equal(t[3], '#3b82f6', 'midden = de kleur zelf')
const licht = x => c.hexNaarRgb(x).reduce((a, b) => a + b, 0)
for (let i = 1; i < t.length; i++) assert.ok(licht(t[i]) < licht(t[i - 1]), 'van licht naar donker')
assert.equal(c.metDekking('#2563eb', 1), '#2563ebff', '100% = vol')
assert.equal(c.metDekking('#2563eb', 0), '#2563eb00', '0% = alleen de rand')
assert.equal(c.metDekking('#2563eb', 0.25), '#2563eb40', '25% = zoals het altijd was')
assert.equal(c.vlakDekking(undefined), 0.25, 'oude lagen: niets verandert ongemerkt')
assert.equal(c.vlakDekking(1), 1)
assert.equal(c.vlakDekking(7), 1)
assert.equal(c.vlakDekking(NaN), 0.25)
assert.equal(c.BASIS_KLEUREN.length, 8)

// Buddy: dekking komt mee van de gedeelde laag.
const state = await laad('src/utils/buddyLayerState.ts')
const record = { id: 'b1', name: 'Toestemmingen', color: '#22c55e', fillOpacity: 1, ownerUid: 'eigenaar', ownerEmail: 'a@x.nl', memberEmails: ['a@x.nl', 'b@x.nl'], editEmails: [], readEmails: ['b@x.nl'] }
const [laag] = state.upsertBuddyLayer([], record, 'buddy', 'b@x.nl')
assert.equal(laag.color, '#22c55e')
assert.equal(laag.fillOpacity, 1, 'buddy ziet de vlakken vol gekleurd')
const [zonder] = state.upsertBuddyLayer([], { ...record, fillOpacity: undefined }, 'buddy', 'b@x.nl')
assert.equal(zonder.fillOpacity, undefined, 'geen waarde = standaard')

// De dekking wordt door de eigenaar gedeeld; de rest van de code gebruikt de vaste 25% niet meer.
const store = readFileSync('src/store/customPointLayerStore.ts', 'utf8')
assert.ok(store.includes("fields.fillOpacity=updates.fillOpacity"), 'eigenaar stuurt dekking naar buddy')
for (const pad of ['src/components/Permissions/PermissionParcelsLayer.tsx', 'src/components/CustomPoints/CustomPointMarkers.tsx']) {
  assert.ok(!/color \+ '40'|displayColor \+ '40'/.test(readFileSync(pad, 'utf8')), `${pad}: geen vaste 25% meer`)
}
console.log('laagkleuren: ok')
