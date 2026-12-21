// Browsertest (iPhone 13): proef Hulshorst. Tik op een ARCHIS-steentijdvindplaats op het Hulshorsterzand
// geeft 'veel, aantal onbekend' (geen 9999), literatuur en rapporten in de buurt met links.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-rapporten-hulshorst-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const PLEK = [637666, 6862788] // ARCHIS-waarneming 40847, Hulshorster Zand (RD 178240, 484200)

const browser = await webkit.launch({ headless: true })
try {
  for (const kleur of ['light', 'dark']) {
    const page = await (await browser.newContext({ ...devices['iPhone 13'], colorScheme: kleur })).newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)
    await page.evaluate(plek => { const v = window.__olMap.getView(); v.setCenter(plek); v.setZoom(16) }, PLEK)
    // Echte route: Archis-knop twee keer tikken = Steentijd.
    const archis = page.locator('[data-carousel="archis"]')
    await archis.tap(); await page.waitForTimeout(2500)
    await archis.tap()
    await page.waitForFunction(() => /Steentijd/.test(document.querySelector('[data-carousel="archis"]')?.getAttribute('aria-label') || ''), null, { timeout: 10000 })
    await page.waitForTimeout(12000)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/voor-tik-${kleur}.png` })
    const [x, y] = await page.evaluate(c => window.__olMap.getPixelFromCoordinate(c), PLEK)
    await page.touchscreen.tap(x, y)
    const kaartje = page.getByText('veel, aantal onbekend').first()
    await kaartje.waitFor({ timeout: 20000 })
    assert.ok(!/9999/.test(await page.locator('body').innerText()), 'kaartje zonder 9999')
    await page.getByRole('button', { name: 'Details bekijken' }).tap()
    const kop = page.getByText('Rapporten in de buurt').first()
    await kop.waitFor({ timeout: 20000 }).catch(async e => { await page.screenshot({ path: '/tmp/hshots/fout.png' }); throw e })
    const tekst = await page.locator('body').innerText()
    assert.match(tekst, /veel, aantal onbekend/, 'geen 9999 maar veel, aantal onbekend')
    assert.ok(!/9999/.test(tekst), 'nergens 9999')
    assert.match(tekst, /Galis/, 'literatuur')
    assert.match(tekst, /Begraven bodems in het Hulshorster Zand/, 'rapport in de buurt')
    const links = await page.locator('a[href^="https://doi.org/10.17026"]').count()
    assert.ok(links >= 1, 'link naar het rapport bij DANS')
    if (process.env.SHOTS) { await kop.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.SHOTS}/hulshorst-${kleur}.png` }) }
    assert.deepEqual(errors, [], 'geen fouten in de pagina')
    await page.context().close()
    console.log(kleur, 'ok')
  }
  console.log('rapporten Hulshorst: ok')
} finally {
  await browser.close()
}
