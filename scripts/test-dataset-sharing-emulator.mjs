// Test: vondstenlagen delen (src/services/sharedDatasets.ts) tegen de Firestore-emulator
// met de echte firestore.rules. Draait in CI (workflow test-dataset-sharing.yml).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve, dirname } from 'node:path'
const require = createRequire(process.env.BUDDY_TEST_MODULE_ROOT + '/package.json')
let ts
try { ts = createRequire(import.meta.url)('typescript') } catch { ts = require('typescript') }
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing')
const firestore = require('firebase/firestore')
const env = await initializeTestEnvironment({ projectId: 'demo-detect-datasets', firestore: { rules: readFileSync('firestore.rules', 'utf8') } })

const owner = { uid: 'owner', email: 'owner@example.com' }
const reader = { uid: 'reader', email: 'reader@example.com' }
const outsider = { uid: 'outsider', email: 'outsider@example.com' }

function load(path, db, cache = new Map()) {
  path = resolve(path.endsWith('.ts') ? path : path + '.ts')
  if (cache.has(path)) return cache.get(path).exports
  const module = { exports: {} }; cache.set(path, module)
  const code = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
  Function('module', 'exports', 'require', code)(module, module.exports, id =>
    id === '../lib/firebase' ? { db } : id === 'firebase/firestore' ? firestore : id.startsWith('.') ? load(resolve(dirname(path), id), db, cache) : require(id))
  return module.exports
}
function client(user) {
  const db = env.authenticatedContext(user.uid, { email: user.email }).firestore()
  return { db, ...load('src/services/sharedDatasets.ts', db) }
}

function dataset(n) {
  const per = (code, naam, hoofd) => ({ code, naam, van: null, tot: null, hoofd })
  const plekken = { lon: [], lat: [], nk: [], nr: [], plaats: [], toponiem: [], beschrijving: [] }
  const vondsten = { p: [], pb: [], pe: [], v: [], s: [], m: [], n: [], d: [], t: [] }
  let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < n; i++) {
    plekken.lon.push(+(5 + rnd()).toFixed(6)); plekken.lat.push(+(51.5 + rnd()).toFixed(6)); plekken.nk.push(10); plekken.nr.push(i)
    plekken.plaats.push('Plaats ' + i); plekken.toponiem.push(''); plekken.beschrijving.push('Beschrijving ' + Math.floor(rnd() * 1e12).toString(36).repeat(4))
    vondsten.p.push(i); vondsten.pb.push(0); vondsten.pe.push(0); vondsten.v.push(0); vondsten.s.push(-1); vondsten.m.push(0); vondsten.n.push(1); vondsten.d.push(null); vondsten.t.push(Math.floor(rnd() * 1e15).toString(36))
  }
  return { detectDataset: 1, naam: 'Test', lijsten: { periode: [per('ROM', 'Romeinse tijd', 'Romeinse tijd')], voorwerp: ['Munt'], subsoort: [], materiaal: ['Goud'] }, plekken, vondsten }
}
const info = { naam: 'ARCHIS test', bron: 'Testbron', kleur: '#d97706' }

let count = 0
const pass = label => { count++; console.log('PASS ' + label) }
try {
  const a = client(owner), b = client(reader), c = client(outsider)
  const small = dataset(50)

  // Delen en ophalen
  const id = a.newSharedDatasetId()
  const res = await a.publishSharedDataset(owner, small, info, [' Reader@Example.com '], id)
  assert.equal(res.id, id)
  const snap = await firestore.getDoc(firestore.doc(b.db, 'sharedDatasets', id))
  assert.equal(snap.data().ready, true)
  assert.deepEqual(snap.data().memberEmails, ['owner@example.com', 'reader@example.com'])
  pass('eigenaar deelt; adres wordt genormaliseerd; ontvanger leest de kenmerken')
  const got = await b.downloadSharedDataset(id, snap.data())
  assert.deepEqual(got, small)
  pass('ontvanger haalt de laag op, gecontroleerd met SHA-256 en volledig gelijk')

  const q = firestore.query(firestore.collection(b.db, 'sharedDatasets'), firestore.where('memberEmails', 'array-contains', 'reader@example.com'))
  assert.equal((await assertSucceeds(firestore.getDocs(q))).size, 1)
  pass('ontvanger vindt gedeelde lagen met de zoekvraag van de app')

  // Buitenstaander en ontvanger mogen niets wat niet mag
  await assertFails(firestore.getDoc(firestore.doc(c.db, 'sharedDatasets', id)))
  await assertFails(firestore.getDocs(firestore.collection(c.db, 'sharedDatasets', id, 'chunks')))
  await assertFails(firestore.getDocs(firestore.query(firestore.collection(c.db, 'sharedDatasets'), firestore.where('memberEmails', 'array-contains', 'reader@example.com'))))
  pass('buitenstaander leest geen kenmerken, geen stukken en kan andermans lijst niet opvragen')
  await assertFails(firestore.updateDoc(firestore.doc(b.db, 'sharedDatasets', id), { naam: 'Gekaapt' }))
  await assertFails(firestore.updateDoc(firestore.doc(c.db, 'sharedDatasets', id), { memberEmails: ['owner@example.com', 'outsider@example.com'] }))
  await assertFails(firestore.setDoc(firestore.doc(b.db, 'sharedDatasets', id, 'chunks', '0000'), { index: 0, data: firestore.Bytes.fromUint8Array(new Uint8Array([1])) }))
  await assertFails(firestore.deleteDoc(firestore.doc(b.db, 'sharedDatasets', id)))
  pass('ontvanger en buitenstaander kunnen niets wijzigen, toevoegen of verwijderen')

  // Aanmaken onder een andere naam of zonder eigenaar in de leden mislukt
  await assertFails(firestore.setDoc(firestore.doc(c.db, 'sharedDatasets', 'vals'), { ownerUid: 'owner', ownerEmail: 'owner@example.com', memberEmails: ['owner@example.com', 'outsider@example.com'] }))
  await assertFails(firestore.setDoc(firestore.doc(c.db, 'sharedDatasets', 'vals2'), { ownerUid: 'outsider', ownerEmail: 'outsider@example.com', memberEmails: ['reader@example.com'] }))
  await assertFails(firestore.updateDoc(firestore.doc(a.db, 'sharedDatasets', id), { ownerUid: 'outsider' }))
  pass('niemand maakt een laag aan op naam van een ander; eigenaar blijft vast')

  // Zelfde gegevens opnieuw: geen nieuwe stukken; leden aanpassen
  const before = (await firestore.getDocs(firestore.collection(a.db, 'sharedDatasets', id, 'chunks'))).docs.map(d => d.id)
  await a.publishSharedDataset(owner, small, { ...info, naam: 'Nieuwe naam' }, ['reader@example.com'], id)
  const after = await firestore.getDoc(firestore.doc(a.db, 'sharedDatasets', id))
  assert.equal(after.data().naam, 'Nieuwe naam'); assert.equal(after.data().sha256, res.sha256)
  assert.deepEqual((await firestore.getDocs(firestore.collection(a.db, 'sharedDatasets', id, 'chunks'))).docs.map(d => d.id), before)
  pass('opnieuw delen met dezelfde inhoud past alleen naam en leden aan')
  await a.setSharedDatasetMembers(id, owner.email, [])
  await assertFails(firestore.getDoc(firestore.doc(b.db, 'sharedDatasets', id)))
  await assertFails(firestore.getDocs(firestore.collection(b.db, 'sharedDatasets', id, 'chunks')))
  pass('weggehaalde ontvanger kan direct niet meer lezen')

  // Groot bestand in meerdere stukken (onder 1 MiB per document)
  const big = dataset(40000)
  const id2 = a.newSharedDatasetId()
  await a.publishSharedDataset(owner, big, info, ['reader@example.com'], id2)
  const rec2 = (await firestore.getDoc(firestore.doc(b.db, 'sharedDatasets', id2))).data()
  assert.ok(rec2.chunkCount >= 2, 'meerdere stukken: ' + rec2.chunkCount)
  assert.equal(rec2.compressed, true)
  assert.deepEqual(await b.downloadSharedDataset(id2, rec2), big)
  pass(`groot bestand (${big.vondsten.p.length} vondsten) in ${rec2.chunkCount} stukken gedeeld en ongeschonden opgehaald`)

  // Nieuwe versie met minder stukken ruimt oude stukken op
  await a.publishSharedDataset(owner, small, info, ['reader@example.com'], id2)
  const rec3 = (await firestore.getDoc(firestore.doc(b.db, 'sharedDatasets', id2))).data()
  assert.equal((await firestore.getDocs(firestore.collection(a.db, 'sharedDatasets', id2, 'chunks'))).size, rec3.chunkCount)
  assert.deepEqual(await b.downloadSharedDataset(id2, rec3), small)
  pass('nieuwe kleinere versie ruimt overbodige stukken op')

  // Beschadigde stukken worden geweigerd
  await env.withSecurityRulesDisabled(async ctx => {
    await firestore.setDoc(firestore.doc(ctx.firestore(), 'sharedDatasets', id2, 'chunks', '0000'), { index: 0, data: firestore.Bytes.fromUint8Array(new Uint8Array([1, 2, 3])) })
  })
  await assert.rejects(b.downloadSharedDataset(id2, rec3), /beschadigd/)
  pass('beschadigd bestand wordt herkend en niet ingelezen')

  // Stoppen met delen
  await a.deleteSharedDataset(id2)
  await assertFails(firestore.getDoc(firestore.doc(b.db, 'sharedDatasets', id2)))
  await env.withSecurityRulesDisabled(async ctx => {
    assert.equal((await firestore.getDoc(firestore.doc(ctx.firestore(), 'sharedDatasets', id2))).exists(), false)
    assert.equal((await firestore.getDocs(firestore.collection(ctx.firestore(), 'sharedDatasets', id2, 'chunks'))).size, 0)
  })
  pass('stoppen met delen verwijdert kenmerken en alle stukken')

  // Alleen voor jezelf (synchroniseren tussen eigen toestellen)
  const a2 = client(owner) // tweede toestel, zelfde account
  const id3 = a.newSharedDatasetId()
  const r3 = await a.publishSharedDataset(owner, small, info, [], id3)
  assert.ok(r3.rawSha && r3.rawSha === await a.datasetFingerprint(small), 'vingerafdruk van de inhoud')
  const own = await firestore.getDocs(firestore.query(firestore.collection(a2.db, 'sharedDatasets'), firestore.where('memberEmails', 'array-contains', 'owner@example.com')))
  const rec4 = own.docs.find(d => d.id === id3).data()
  assert.deepEqual(rec4.memberEmails, ['owner@example.com']); assert.equal(rec4.rawSha, r3.rawSha)
  assert.deepEqual(await a2.downloadSharedDataset(id3, rec4), small)
  await assertFails(firestore.getDoc(firestore.doc(b.db, 'sharedDatasets', id3)))
  pass('laag alleen voor jezelf: tweede toestel met hetzelfde account haalt hem op, een ander niet')

  console.log(`${count} deeltests met de echte regels geslaagd`)
} finally {
  await env.cleanup()
}
