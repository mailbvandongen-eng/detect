// Test: logica vondst + toestemming (src/utils/toestemmingBijPlek.ts).
import assert from 'node:assert/strict'
const { createServer } = await import('vite')
const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error', appType: 'custom' })
try {
  const t = await server.ssrLoadModule('/src/utils/toestemmingBijPlek.ts')
  const perceel = (id, label) => ({ id, label, area: 10000 })
  const toestemming = (id, name, percelen) => ({ id, name, category: 'Toestemming', coordinates: [5, 52], notes: '', status: 'todo', createdAt: '', sourceProperties: { permissionParcels: percelen } })
  const lagen = [
    { id: 'v', name: 'Vondsten', points: [{ id: 'x', name: 'Munt', category: 'Munt', coordinates: [5, 52], notes: '', status: 'todo', createdAt: '' }] },
    { id: 't', name: 'Toestemmingen', kind: 'permissions', points: [toestemming('p1', 'Jansen', [perceel('A1', 'Druten A 1')]), toestemming('p2', 'Bakker', [perceel('B2', 'Druten B 2')])] },
    { id: 'b', name: 'Van buddy', buddyRole: 'read', points: [] },
  ]
  assert.equal(t.vindToestemming(lagen, 'A1').point.name, 'Jansen', 'perceel van Jansen gevonden')
  assert.equal(t.vindToestemming(lagen, 'Z9'), null, 'onbekend perceel: geen toestemming')
  assert.deepEqual(t.eigenaren(lagen).map(e => e.point.name), ['Bakker', 'Jansen'], 'eigenaren op naam')
  assert.deepEqual(t.vondstLagen(lagen).map(l => l.id), ['v'], 'vondst nooit in toestemmingen- of alleen-lezen laag')
  assert.equal(t.metPerceel([perceel('A1', 'x')], perceel('A1', 'x')).length, 1, 'geen dubbel perceel')
  assert.equal(t.metPerceel([perceel('A1', 'x')], perceel('C3', 'y')).length, 2)
  assert.equal(t.toestemmingRegel('Jansen', perceel('A1', 'Druten A 1')), 'Op toestemming van Jansen (perceel Druten A 1)')
  console.log('toestemming bij vondst: ok')
} finally { await server.close() }
