// Browsertest (iPhone 13): AMK doorzoeken (terug sinds 22-12-2026). Woord typen filtert de kaart,
// "Toon als lijst" opent de lijst met hetzelfde woord, tik op een monument springt ernaartoe.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-amk-doorzoeken-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'

const browser = await webkit.launch({ headless: true })
try {
  for (const kleur of ['light', 'dark']) {
    const page = await (await browser.newContext({ ...devices['iPhone 13'], colorScheme: kleur })).newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)
    await page.evaluate(async () => (await import('/src/store/layerStore.ts')).useLayerStore.getState().setLayerVisibility('AMK Monumenten', true))
    const knop = page.getByRole('button', { name: 'AMK doorzoeken' })
    await knop.waitFor({ timeout: 20000 })
    assert.ok((await knop.boundingBox()).height >= 44, 'knop 44 px')
    await knop.tap()
    await page.getByLabel('Doorzoek AMK op trefwoord').fill('bouwvoor')
    await page.getByText(/van \d+ monumenten zichtbaar/).waitFor({ timeout: 60000 })
    const telling = await page.getByText(/van \d+ monumenten zichtbaar/).innerText()
    const [gevonden, totaal] = telling.match(/\d[\d.]*/g).map(x => Number(x.replace(/\./g, '')))
    console.log(kleur, telling)
    assert.ok(gevonden > 0 && gevonden < totaal, 'filter laat een deel zien')
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/amk-filter-${kleur}.png` })
    await page.getByRole('button', { name: 'Toon als lijst' }).tap()
    const zoek = page.locator('.place-list input[type="search"], input[aria-label*="oek"]').first()
    await page.waitForFunction(() => document.querySelector('[class*="place-list"]'), null, { timeout: 10000 })
    assert.equal(await page.evaluate(async () => (await import('/src/store/uiStore.ts')).useUIStore.getState().placeListQuery), 'bouwvoor', 'lijst opent met hetzelfde woord')
    await page.waitForTimeout(4000)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/amk-lijst-${kleur}.png` })
    const lijstTekst = await page.locator('[class*="place-list"]').first().innerText()
    assert.ok(/\d/.test(lijstTekst), 'lijst heeft resultaten')
    const voor = await page.evaluate(() => window.__olMap.getView().getCenter().map(Math.round).join(','))
    const eerste = page.locator('.place-list-item, [class*="place-list-row"], li button').first()
    await eerste.tap()
    await page.waitForTimeout(1500)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/amk-gekozen-${kleur}.png` })
    assert.match(await page.locator('body').innerText(), /bouwvoor/i, 'beschrijving met het woord')
    await page.getByRole('button', { name: 'Toon op kaart' }).tap()
    await page.waitForTimeout(2000)
    const na = await page.evaluate(() => window.__olMap.getView().getCenter().map(Math.round).join(','))
    console.log(kleur, 'kaart voor', voor, 'na', na)
    assert.notEqual(na, voor, 'Toon op kaart springt naar het monument')
    assert.deepEqual(errors, [], 'geen fouten in de pagina')
    await page.context().close()
  }
  console.log('AMK doorzoeken: ok')
} finally {
  await browser.close()
}
