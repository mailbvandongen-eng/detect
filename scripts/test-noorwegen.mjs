// Test: pop-uplogica Noorwegen (src/utils/noorwegenPopup.ts), met echte antwoorden van Riksantikvaren en NGU (dec 2026).
import assert from 'node:assert/strict'
const { createServer } = await import('vite')
const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error', appType: 'custom' })
try {
  const n = await server.ssrLoadModule('/src/utils/noorwegenPopup.ts')
  const ra = `GetFeatureInfo results:

Layer 'Lokalitetsikoner'
  Feature 158242: 
    kulturminneid = '158242-1'
    informasjon = 'Slaggfunn framkommet under pløying. Nøyaktig plassering usikker.'
    kommune = 'Midt-Telemark'
    linkkulturminnesok = 'https://kulturminnesok.no/ra/lokalitet/158242'
    lokalitetsart = 'Funnsted'
    lokaliteteskategori = 'Arkeologisk minne'
    navn = 'Bergestig'
    vernetype = 'Uavklart'
Layer 'Lokaliteter'
  Feature 158242: 
    kulturminneid = '158242-1'
    navn = 'Bergestig'
`
  const f = n.leesTekstFeatures(ra)
  assert.equal(f.length, 2); assert.equal(f[0].lokalitetsart, 'Funnsted')
  const html = n.kulturminnerHtml(f)
  assert.match(html, /Bergestig/); assert.match(html, /Funnsted · Arkeologisk minne · Midt-Telemark/)
  assert.match(html, /Uavklart \(status onbekend\)/); assert.match(html, /kulturminnesok\.no\/ra\/lokalitet\/158242/)
  assert.equal(html.split('Bergestig').length - 1, 1, 'dezelfde plek niet dubbel (icoon en vlak)')
  assert.equal(n.kulturminnerHtml([]), null)
  const gml = `<msGMLOutput><Losmasse_flate_layer><Losmasse_flate_feature><losmassetype_tekst>Hav- og fjordavsetning, sammenhengende dekke</losmassetype_tekst><losmassetype_definisjon>Finkornet marin avsetning.</losmassetype_definisjon></Losmasse_flate_feature></Losmasse_flate_layer></msGMLOutput>`
  const l = n.leesLosmasser(gml)
  assert.equal(l[0].tekst, 'Hav- og fjordavsetning, sammenhengende dekke')
  assert.match(n.losmasserHtml(l), /Zee- en fjordafzetting/)
  assert.match(n.grondsoortNL('Morenemateriale, sammenhengende dekke'), /^Morene/)
  assert.equal(n.grondsoortNL('Iets onbekends'), null)
  assert.match(n.kulturminnesokLink('117916-1'), /lokalitet\/117916"/)
  assert.equal(n.kulturminnesokLink('x'), '')
  console.log('noorwegen: ok')
} finally { await server.close() }
