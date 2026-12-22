// Test: vertalen naar NL (src/utils/vertaal.ts), met een nagemaakte vertaaldienst.
import assert from 'node:assert/strict'
const { createServer } = await import('vite')
const server = await createServer({ server: { middlewareMode: true }, logLevel: 'error', appType: 'custom' })
try {
  const v = await server.ssrLoadModule('/src/utils/vertaal.ts')
  const lang = 'Dit is zin één. ' + 'x'.repeat(300) + '. En nog een zin. ' + 'y'.repeat(600)
  const stukken = v.inStukken(lang, 450)
  assert.ok(stukken.every(s => s.length <= 450), 'stukken van hoogstens 450 tekens')
  assert.equal(stukken.join(' ').replace(/\s+/g, ''), lang.replace(/\s+/g, ''), 'niets kwijt')
  const vragen = []
  const nep = async url => { vragen.push(url); return { ok: true, json: async () => ({ responseData: { translatedText: 'NL:' + decodeURIComponent(url.split('q=')[1].split('&')[0]) } }) } }
  assert.equal(await v.vertaalNaarNl('Slaggfunn.', 'no', nep), 'NL:Slaggfunn.')
  assert.match(vragen[0], /langpair=no\|nl/)
  await v.vertaalNaarNl('Slaggfunn.', 'no', nep); assert.equal(vragen.length, 1, 'tweede keer uit het geheugen')
  const op = async () => ({ ok: true, json: async () => ({ quotaFinished: true, responseData: { translatedText: 'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS' } }) })
  await assert.rejects(v.vertaalNaarNl('Andere tekst.', 'no', op), /limiet/, 'limiet op → fout, dan Google als uitwijk')
  assert.match(v.googleVertaalUrl('Hei på deg'), /^https:\/\/translate\.google\.com\/\?sl=no&tl=nl&op=translate&text=Hei%20p%C3%A5%20deg$/)
  assert.match(v.vertaalKnopHtml('Hei'), /data-vertaal="no"/)
  console.log('vertalen: ok')
} finally { await server.close() }
