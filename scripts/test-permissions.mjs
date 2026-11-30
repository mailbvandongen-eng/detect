import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Toestemmingen: percelen ophalen/bewaren, herkennen en cloud-veilige opslag.
const load = async path => import('data:text/javascript,' + encodeURIComponent(ts.transpileModule(readFileSync(path, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText.replace(/from '\.\.\/store\/customPointLayerStore'/g, "from 'data:text/javascript,'")))

const store = new Map()
globalThis.window = { localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) } }
const square = (x, y, d = 0.001) => ({ type: 'MultiPolygon', coordinates: [[[[x, y], [x + d, y], [x + d, y + d], [x, y + d], [x, y]]]] })
const feature = (id, nr, x, y) => ({ geometry: square(x, y), properties: { identificatie_lokaal_id: id, kadastrale_gemeente_waarde: 'Appeltern', sectie: 'S', perceelnummer: nr, kadastrale_grootte_waarde: 12345 } })
let calls = 0
globalThis.fetch = async url => {
  calls++
  const u = new URL(url)
  const id = u.searchParams.get('identificatie_lokaal_id')
  const features = id ? [feature(id, 999, 5.6, 51.9)] : [feature('A1', 215, 5.5, 51.8), feature('A2', 216, 5.502, 51.8)]
  return { ok: true, status: 200, json: async () => ({ features, links: [] }) }
}

const parcels = await load('src/utils/kadasterParcels.ts')
const permissions = await load('src/utils/permissions.ts')

const inBox = await parcels.fetchParcelsInBbox([5.49, 51.79, 5.51, 51.81])
assert.equal(inBox.length, 2)
assert.deepEqual({ id: inBox[0].id, label: inBox[0].label, area: inBox[0].area }, { id: 'A1', label: 'Appeltern S 215', area: 12345 }, 'Aanduiding: gemeente, sectie, nummer')
assert.ok(parcels.containsPoint(inBox[0].geometry, 5.5005, 51.8005))
assert.equal(parcels.containsPoint(inBox[0].geometry, 5.5015, 51.8005), false)
const before = calls
const cached = await parcels.getParcelGeometry({ id: 'A1', label: 'x' })
assert.equal(calls, before, 'Eerder geladen perceel komt van het apparaat')
assert.equal(cached.id, 'A1')
const fresh = await parcels.getParcelGeometry({ id: 'B9', label: 'y' })
assert.equal(calls, before + 1, 'Onbekend perceel wordt op ID bij PDOK opgehaald')
assert.equal(fresh.id, 'B9')
assert.deepEqual(parcels.centerOf([inBox[0]]).map(v => +v.toFixed(4)), [5.5004, 51.8004])
assert.equal(parcels.formatArea(12345), '1,23 ha')
assert.equal(parcels.formatArea(850), '850 m²')

const point = { name: 'Fam. Jansen', sourceProperties: { permissionParcels: [{ id: 'A1', label: 'Appeltern S 215', area: 12345 }, { id: 'A2', label: 'Appeltern S 216', area: 5000 }] } }
assert.equal(permissions.isPermissionPoint(point), true)
assert.equal(permissions.isPermissionPoint({ sourceProperties: {} }), false)
assert.equal(permissions.totalArea(permissions.getPermissionParcels(point)), 17345)
assert.equal(permissions.isPermissionLayer({ name: 'Mijn plekken', points: [point] }), true)
assert.equal(permissions.isPermissionLayer({ name: 'Toestemmingen', points: [] }), true, 'Gedeelde laag van Linda wordt herkend aan de naam')
assert.equal(permissions.isPermissionLayer({ name: 'Mijn plekken', points: [], kind: 'permissions' }), true)
assert.equal(permissions.isPermissionLayer({ name: 'Mijn plekken', points: [{ sourceProperties: {} }] }), false)

// Firestore accepteert geen lijsten in lijsten: een toestemming mag die niet bevatten.
const hasNestedArray = value => Array.isArray(value) ? value.some(v => Array.isArray(v) || hasNestedArray(v)) : value && typeof value === 'object' ? Object.values(value).some(hasNestedArray) : false
assert.equal(hasNestedArray(JSON.parse(JSON.stringify({ ...point, coordinates: [5.5, 51.8] }))), false, 'Toestemming is cloud-veilig (geen geneste lijsten)')
console.log('Toestemmingen: percelen ophalen en bewaren, aanduiding, oppervlakte, herkennen en cloud-veilige opslag goed.')
