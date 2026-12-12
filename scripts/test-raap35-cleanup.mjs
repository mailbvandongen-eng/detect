// Regressietest: de automatisch gezette RAAP 35-punten (2.38.0) worden opgeruimd,
// al het andere in de lagen blijft staan.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve, dirname} from 'node:path'
import ts from 'typescript'

let state
const store = {getState: () => state}
function makeState(layers) {
  state = {
    layers,
    removePoint(layerId, pointId) {
      const layer = state.layers.find(l => l.id === layerId)
      if (layer.buddyRole === 'read') return
      layer.points = layer.points.filter(p => p.id !== pointId)
    },
  }
}
const cache = new Map()
function load(path) {
  path = resolve(path.endsWith('.ts') ? path : path + '.ts')
  if (cache.has(path)) return cache.get(path).exports
  const module = {exports: {}}; cache.set(path, module)
  const code = ts.transpileModule(readFileSync(path, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText
  Function('module', 'exports', 'require', code)(module, module.exports, id => {
    if (id.includes('store/customPointLayerStore')) return {useCustomPointLayerStore: store}
    return load(resolve(dirname(path), id))
  })
  return module.exports
}
const {removeRetiredRaap35Points} = load('src/utils/retiredRaap35Cleanup.ts')

const seeded = n => ({id: `s${n}`, name: `RAAP 35 · nr. ${n}`, category: 'RAAP 35', sourceId: `raap35:cat-${n}`, coordinates: [5.5, 51.84]})
const finds = {id: 'finds', name: 'Vondsten en locaties', categories: ['Overig', 'RAAP 35'], points: [
  {id: 'mine', name: 'Gesp', category: 'Overig'},
  {id: 'amk', name: 'Uit AMK', category: 'Erfgoed', sourceLayer: 'AMK Monumenten', sourceId: '12345'},
  ...Array.from({length: 76}, (_, i) => seeded(i + 1)),
]}
const other = {id: 'other', name: 'Toestemmingen', kind: 'permissions', categories: [], points: [{id: 'p', name: 'Boer', category: 'Overig'}]}
const readOnly = {id: 'ro', name: 'Gedeeld', buddyLayerId: 'b', buddyRole: 'read', categories: [], points: [seeded(1)]}
makeState([finds, other, readOnly])

assert.equal(removeRetiredRaap35Points(), 76)
assert.deepEqual(finds.points.map(p => p.id), ['mine', 'amk'], 'eigen vondsten en overgenomen punten blijven')
assert.equal(other.points.length, 1)
assert.equal(readOnly.points.length, 1, 'alleen-lezen laag niet aanraken')
assert.equal(removeRetiredRaap35Points(), 0, 'tweede keer niets meer te doen')
console.log('RAAP 35-opruiming passed: 76 automatische punten weg, eigen punten en alleen-lezen lagen ongemoeid.')
