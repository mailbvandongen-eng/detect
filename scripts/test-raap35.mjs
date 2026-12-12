// Test: RAAP-rapport 35-vindplaatsen in de laag "Vondsten en locaties".
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {resolve, dirname} from 'node:path'
import ts from 'typescript'

const sites = JSON.parse(readFileSync('src/data/raap35MaasEnWaal.json', 'utf8'))

// --- Gegevens ---
assert.equal(sites.length, 76, '76 catalogusnummers')
assert.deepEqual(sites.map(site => site.nr), Array.from({length: 76}, (_, i) => i + 1))
for (const site of sites) {
  const label = `nr. ${site.nr}`
  // Land van Maas en Waal (RD 157–173 km / 425–434 km)
  assert.ok(site.rdX >= 157000 && site.rdX <= 173000, `${label}: RD x`)
  assert.ok(site.rdY >= 425000 && site.rdY <= 434000, `${label}: RD y`)
  assert.ok(site.lon > 5.4 && site.lon < 5.7 && site.lat > 51.8 && site.lat < 51.9, `${label}: lon/lat`)
  assert.ok(site.objectnummers.length > 0 && site.objectnummers.every(code => /^MW\d{4}$/.test(code)), `${label}: objectnummers`)
  assert.ok(site.beschrijving.length > 3, `${label}: beschrijving`)
  assert.ok(['West Maas en Waal', 'Druten', 'West Maas en Waal/Druten'].includes(site.gemeente), `${label}: gemeente ${site.gemeente}`)
  assert.ok(site.bladzijde >= 71 && site.bladzijde <= 158, `${label}: bladzijde`)
  assert.ok(!/Uzertijd|Üzertijd|MWO\d/.test(JSON.stringify(site)), `${label}: OCR-fouten opgeschoond`)
}
// Steekproeven, nagekeken in het rapport
const nr = n => sites.find(site => site.nr === n)
assert.equal(nr(1).rdX, 157930); assert.equal(nr(1).rdY, 429600); assert.equal(nr(1).toponiem, 'De Pol')
assert.equal(nr(14).rdX, 164050); assert.equal(nr(14).rdY, 426100) // blz. stond op zijn kop
assert.equal(nr(15).objectnummers.length, 10)
assert.match(nr(15).beschrijving, /vuursteenvindplaats uit het Neolithicum/)
assert.equal(nr(75).toponiem, 'Bergweg'); assert.match(nr(75).conclusies, /houtskool/)

// --- Vullen van de laag ---
const cache = new Map()
let state
const store = {
  getState: () => state,
}
function makeState(layers) {
  state = {
    layers,
    addPoint(layerId, point) {
      const layer = state.layers.find(l => l.id === layerId)
      if (!layer || layer.buddyRole === 'read') return false
      layer.points = [...layer.points, {...point, id: `p${layer.points.length}-${Math.random()}`, createdAt: 'now', status: 'todo'}]
      return true
    },
    removePoint(layerId, pointId) {
      const layer = state.layers.find(l => l.id === layerId)
      layer.points = layer.points.filter(p => p.id !== pointId)
    },
    addCategory(layerId, category) {
      const layer = state.layers.find(l => l.id === layerId)
      if (!layer.categories.includes(category)) layer.categories = [...layer.categories, category]
    },
  }
}
const storage = new Map()
globalThis.localStorage = {getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k)}
function load(path) {
  path = resolve(path.endsWith('.ts') ? path : path + '.ts')
  if (cache.has(path)) return cache.get(path).exports
  const module = {exports: {}}; cache.set(path, module)
  const code = ts.transpileModule(readFileSync(path, 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}}).outputText
  Function('module', 'exports', 'require', code)(module, module.exports, id => {
    if (id.includes('store/customPointLayerStore')) return {useCustomPointLayerStore: store}
    if (id.endsWith('.json')) return JSON.parse(readFileSync(resolve(dirname(path), id), 'utf8'))
    return load(resolve(dirname(path), id))
  })
  return module.exports
}
const raap = load('src/utils/raap35Seed.ts')

const own = {id: 'own-finds', name: 'Vondsten en locaties', categories: ['Overig'], archived: false, points: [{id: 'mine', name: 'Gesp', category: 'Overig', sourceId: undefined}]}
const permissions = {id: 'perm', name: 'Toestemmingen', kind: 'permissions', categories: [], archived: false, points: []}
makeState([permissions, own])
assert.equal(raap.seedRaap35Points(sites), 76, 'alle 76 erbij')
assert.equal(own.points.length, 77, 'eigen vondst blijft staan')
assert.ok(own.points.some(p => p.id === 'mine'))
assert.equal(permissions.points.length, 0, 'toestemmingenlaag ongemoeid')
assert.ok(own.categories.includes('RAAP 35'))
const first = own.points.find(p => p.sourceId === 'raap35:cat-1')
assert.equal(first.name, 'RAAP 35 · nr. 1 · De Pol')
assert.deepEqual(first.coordinates, [nr(1).lon, nr(1).lat])
assert.ok(JSON.stringify(first).length < 600, 'punt blijft klein voor de cloudopslag')

// Tweede keer: niets dubbel
assert.equal(raap.seedRaap35Points(sites), 0)
assert.equal(own.points.length, 77)
// Door Bob verwijderd punt komt niet terug
own.points = own.points.filter(p => p.sourceId !== 'raap35:cat-2')
assert.equal(raap.seedRaap35Points(sites), 0)
assert.equal(own.points.filter(p => p.sourceId === 'raap35:cat-2').length, 0)
// Dubbel door twee toestellen → opgeruimd
own.points = [...own.points, {...first, id: 'dupe'}]
raap.seedRaap35Points(sites)
assert.equal(own.points.filter(p => p.sourceId === 'raap35:cat-1').length, 1)

// Alleen-lezen gedeelde laag: niet aanraken
storage.clear()
const readOnly = {id: 'ro', name: 'Vondsten en locaties', buddyLayerId: 'b', buddyRole: 'read', categories: [], archived: false, points: []}
makeState([readOnly])
assert.equal(raap.seedRaap35Points(sites), 0)
assert.equal(readOnly.points.length, 0)
// Geen vondstenlaag: niets aanmaken
makeState([{id: 'x', name: 'Iets anders', categories: [], archived: false, points: []}])
assert.equal(raap.seedRaap35Points(sites), 0)
assert.equal(state.layers.length, 1)

// --- Popup ---
assert.equal(raap.raap35PopupHtml({sourceId: 'raap35:cat-1'}), null, 'zonder geladen gegevens: gewone popup')
raap.setRaap35SitesForTest(sites)
const html = raap.raap35PopupHtml({sourceId: 'raap35:cat-15'}, '#123456')
assert.match(html, /catalogusnummer 15/)
assert.match(html, /Boringen en veldwerk/)
assert.match(html, /doi\.org\/10\.17026\/dans-znk-6bzz/)
assert.equal(raap.raap35PopupHtml({sourceId: 'iets-anders'}), null)
raap.setRaap35SitesForTest([{...nr(1), beschrijving: '<img src=x onerror=alert(1)>'}])
assert.ok(!raap.raap35PopupHtml({sourceId: 'raap35:cat-1'}).includes('<img'), 'tekst wordt ontsmet')

console.log('RAAP 35 passed: 76 vindplaatsen, eenmalig gevuld, eigen vondsten en verwijderingen blijven, popup veilig.')
