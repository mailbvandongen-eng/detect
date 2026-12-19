import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
import { create } from 'zustand'

// Schone lei (Bob, 19-12-2026): Detect start met alleen de lichte kaart; lagen alleen zichtbaar
// als je ze in deze sessie aanzette of maakte (ook als ze uit opslag, cloud of buddy terugkomen).
const code = ts.transpileModule(readFileSync('src/store/schoneLei.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText
const m = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))

// Opgeslagen stand van vorige keer: twee lagen aan
const store = create(() => ({ layers: [{ id: 'a', visible: true }, { id: 'b', visible: true }] }))
const sessie = m.maakSessie()
m.bewaakSchoneLei(store, sessie, {
  lijst: s => s.layers, id: l => l.id, aan: l => l.visible,
  uit: (s, ids) => ({ layers: s.layers.map(l => ids.has(l.id) ? { ...l, visible: false } : l) }),
})
assert.deepEqual(store.getState().layers.map(l => l.visible), [false, false], 'bij het opstarten alles uit')

// Zelf aanzetten blijft aan
sessie.zet('a', true); store.setState(s => ({ layers: s.layers.map(l => l.id === 'a' ? { ...l, visible: true } : l) }))
assert.equal(store.getState().layers[0].visible, true, 'zelf aangezet blijft aan')

// Later binnengekomen via cloud-sync of buddy, zichtbaar: gaat uit
store.setState(s => ({ layers: [...s.layers, { id: 'c', visible: true }] }))
assert.equal(store.getState().layers.find(l => l.id === 'c').visible, false, 'van de cloud: uit')
assert.equal(store.getState().layers[0].visible, true, 'zelf aangezette laag blijft aan')

// Zelf uitzetten en weer aan
sessie.zet('a', false); store.setState(s => ({ layers: s.layers.map(l => l.id === 'a' ? { ...l, visible: false } : l) }))
sessie.zet('a', true); store.setState(s => ({ layers: s.layers.map(l => l.id === 'a' ? { ...l, visible: true } : l) }))
assert.equal(store.getState().layers[0].visible, true)

// De drie stores gebruiken de regel, en de kaart start altijd licht
for (const p of ['src/store/datasetStore.ts', 'src/store/customLayerStore.ts', 'src/store/customPointLayerStore.ts']) {
  assert.ok(readFileSync(p, 'utf8').includes('bewaakSchoneLei('), `${p} houdt zich aan de schone lei`)
}
assert.ok(readFileSync('src/components/Map/MapContainer.tsx', 'utf8').includes("const bgToApply = 'Esri (licht)'"), 'altijd de lichte kaart bij het opstarten')
console.log('schone lei: ok')
