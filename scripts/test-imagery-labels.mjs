import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'

// Namen op de luchtfoto: licht met donkere rand, schildjes ongemoeid.
const src = ts.transpileModule(readFileSync('src/utils/imageryLabelStyle.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 },
}).outputText
const m = await import('data:text/javascript,' + encodeURIComponent(src))

const style = { layers: [
  { id: 'label_other', type: 'symbol', layout: { 'text-field': '{name}', 'text-size': ['interpolate', ['linear'], ['zoom'], 8, 9, 12, 10] }, paint: { 'text-color': '#333', 'text-halo-color': '#fff', 'text-halo-width': 1, 'text-halo-blur': 1 } },
  { id: 'label_town', type: 'symbol', layout: { 'text-field': '{name}', 'text-size': 14 }, paint: { 'text-color': '#000' } },
  { id: 'waterway_line_label', type: 'symbol', layout: { 'text-field': '{name}' }, paint: { 'text-color': '#74aee9' } },
  { id: 'highway-shield-non-us', type: 'symbol', layout: { 'text-field': '{ref}' } },
  { id: 'road_one_way_arrow', type: 'symbol', layout: { 'icon-image': 'arrow' } },
  { id: 'road', type: 'line', paint: { 'line-color': '#fff' } },
] }
m.readableImageryLabels(style)
const [other, town, water, shield, arrow, road] = style.layers
for (const l of [other, town]) {
  assert.equal(l.paint['text-color'], '#ffffff')
  assert.equal(l.paint['text-halo-color'], 'rgba(0,0,0,0.85)')
  assert.equal(l.paint['text-halo-blur'], 0)
  assert.ok(l.paint['text-halo-width'] >= 1.5)
}
assert.equal(water.paint['text-color'], '#cfe8ff')
assert.deepEqual(other.layout['text-size'], ['interpolate', ['linear'], ['zoom'], 8, 9, 12, 10], 'grootte blijft: rangorde dorp > gehucht')
assert.equal(town.layout['text-size'], 14, 'dorpsnamen houden hun grootte')
assert.equal(shield.paint, undefined, 'wegnummerschild ongemoeid')
assert.equal(arrow.paint, undefined)
assert.deepEqual(road.paint, { 'line-color': '#fff' })
console.log('imagery labels: ok')
