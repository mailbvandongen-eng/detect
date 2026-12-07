import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import ts from 'typescript'
function load(path) {
  const module = { exports: {} }
  const js = ts.transpileModule(readFileSync(path,'utf8'), { compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022} }).outputText
  Function('module','exports',js)(module,module.exports)
  return module.exports
}
const {refreshAppSafely,isAppCodeCache}=load('src/utils/appMaintenance.ts')
const scope='https://detectapp.nl/'
const appCache=`workbox-precache-v2-${scope}`
let count=0
const pass=name=>{count++;console.log('PASS '+name)}
const make=()=>{
  const events=[]
  return {events,actions:{scope,online:true,repair:true,
    assertIdle:()=>events.push('guard'),verifyNetwork:async()=>events.push('network'),update:async()=>events.push('update'),
    cacheNames:async()=>[appCache,'geojson-data','osm-tiles','esri-basemap-tiles',`workbox-precache-v2-${scope}other/`],
    deleteCache:async name=>{events.push(name);return true},reload:()=>events.push('reload'),
  }}
}
let test=make();await refreshAppSafely(test.actions)
assert.deepEqual(test.events.filter(e=>e.startsWith('workbox')),[appCache])
assert.equal(test.events.at(-1),'reload')
assert.equal(test.events.filter(e=>e==='reload').length,1)
assert.ok(test.events.indexOf('network')<test.events.indexOf(appCache))
assert.ok(test.events.indexOf(appCache)<test.events.indexOf('update'))
pass('Repair replaces only this app precache, then reinstalls without unregistering, after network verification, with one reload')
for(const scenario of ['offline','network','busy']) {
 test=make()
 if(scenario==='offline')test.actions.online=false
 if(scenario==='network')test.actions.verifyNetwork=async()=>{throw Error('no network')}
 if(scenario==='busy')test.actions.assertIdle=()=>{throw Error('recording')}
 await assert.rejects(refreshAppSafely(test.actions))
 assert.ok(!test.events.includes(appCache)&&!test.events.includes('reload'))
}
pass('Offline, unreachable server, active work  preserve cache and prevent reload')
test=make();test.actions.repair=false;await refreshAppSafely(test.actions)
assert.ok(test.events.includes('update'))
assert.ok(!test.events.includes('unregister')&&!test.events.includes(appCache))
pass('Normal renew applies update without deleting any cache')
test=make();test.actions.repair=false;test.actions.update=async()=>{test.actions.assertIdle=()=>{throw Error('route started')}}
await assert.rejects(refreshAppSafely(test.actions));assert.ok(!test.events.includes('reload'))
pass('Work started during update also prevents reload')
assert.equal(isAppCodeCache('workbox-precache-v2-'+scope+'other/',scope),false)
const changes=load('src/data/changelog.ts')
const entries=new Map()
globalThis.window={localStorage:{getItem:key=>entries.get(key)||null,setItem:(key,value)=>entries.set(key,value)}}
assert.equal(changes.hasSeenChangeLog('new'),false)
changes.markChangeLogSeen('new');assert.equal(changes.hasSeenChangeLog('new'),true)
assert.equal(load('src/data/changelog.ts').hasSeenChangeLog('new'),true)
entries.set('detect-last-seen-version','older-tab')
assert.equal(load('src/data/changelog.ts').hasSeenChangeLog('new'),true,'Old tab cannot reset a newer version acknowledgement')
window.localStorage.setItem=(key,value)=>{if(key==='detect-last-seen-version')entries.set(key,value);else throw Error('quota')}
changes.markChangeLogSeen('full-store')
assert.equal(load('src/data/changelog.ts').hasSeenChangeLog('full-store'),true,'Full storage still updates the existing marker')
window.localStorage.setItem=()=>{throw Error('quota')}
changes.markChangeLogSeen('quota');assert.equal(changes.hasSeenChangeLog('quota'),true)
pass('Seen version survives restart and does not repeat in-session when storage is blocked')
console.log(`${count} app maintenance checks passed`)

window.localStorage.setItem=(key,value)=>entries.set(key,value)
assert.equal(changes.shouldShowAutomaticChangeLog('future-1'),true)
assert.equal(changes.setAutomaticChangesHidden(true),true)
assert.equal(load('src/data/changelog.ts').shouldShowAutomaticChangeLog('future-2'),false)
assert.equal(changes.hasSeenChangeLog('future-2'),false,'Opt-out does not acknowledge unread releases')
assert.equal(changes.setAutomaticChangesHidden(false),true)
assert.equal(load('src/data/changelog.ts').shouldShowAutomaticChangeLog('future-2'),true)
window.localStorage.setItem=()=>{throw Error('blocked')}
assert.equal(changes.setAutomaticChangesHidden(true),false)
assert.equal(changes.shouldShowAutomaticChangeLog('future-3'),false)
console.log('PASS automatic opt-out persists across releases/restarts, is reversible, and survives blocked storage in session')

const versions = load('src/utils/appMaintenance.ts')
assert.equal(versions.isNewerVersion('2.36.1', '2.36.0'), true)
assert.equal(versions.isNewerVersion('2.40.0', '2.36.9'), true)
assert.equal(versions.isNewerVersion('3.0.0', '2.99.99'), true)
assert.equal(versions.isNewerVersion('2.36.0', '2.36.0'), false)
assert.equal(versions.isNewerVersion('2.9.0', '2.36.0'), false, 'numeriek, niet als tekst')
console.log('PASS version comparison for the orange update dot')

// Regressie 7-12-2026: via http (Chrome op iPhone) bestond crypto.randomUUID niet en bleef Detect wit.
{
  const original = globalThis.crypto.randomUUID
  Object.defineProperty(globalThis.crypto, 'randomUUID', { configurable: true, value: undefined })
  const code = (await import('typescript')).default.transpileModule((await import('node:fs')).readFileSync('src/polyfills.ts', 'utf8'), { compilerOptions: { module: 99, target: 99 } }).outputText
  await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
  const id = globalThis.crypto.randomUUID()
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  assert.notEqual(globalThis.crypto.randomUUID(), id)
  Object.defineProperty(globalThis.crypto, 'randomUUID', { configurable: true, value: original })
  const html = (await import('node:fs')).readFileSync('index.html', 'utf8')
  assert.ok(html.indexOf("location.protocol === 'http:'") < html.indexOf('src="/src/main.tsx"'), 'https-doorverwijzing staat voor de app')
  console.log('PASS http: randomUUID fallback and https redirect')
}
