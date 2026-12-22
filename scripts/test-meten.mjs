// Test: rekenkant van Meten (src/utils/meten.ts).
import assert from 'node:assert/strict'
const { createServer } = await import('vite')
const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error', appType: 'custom' })
try {
  const m = await server.ssrLoadModule('/src/utils/meten.ts')
  const { fromLonLat } = await server.ssrLoadModule('ol/proj')
  const a = fromLonLat([5.0, 52.0]), b = fromLonLat([5.0, 52.001]) // ~111 m noord
  const l = m.lengteVan([a, b])
  assert.ok(Math.abs(l - 111.2) < 1, 'echte afstand op de aarde, niet in kaartmeters: ' + l)
  assert.equal(m.lengteVan([a]), 0)
  assert.ok(Math.abs(m.totaalTotVizier([a], b) - l) < 0.01, 'stuk naar het vizier telt mee')
  assert.equal(m.totaalTotVizier([], b), 0, 'zonder punt nog geen afstand')
  assert.equal(m.formatAfstand(0), '0 m')
  assert.equal(m.formatAfstand(4.26), '4,3 m')
  assert.equal(m.formatAfstand(111.2), '111 m')
  assert.equal(m.formatAfstand(1234), '1,23 km')
  console.log('meten: ok')
} finally { await server.close() }
