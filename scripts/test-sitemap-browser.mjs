// Browsertest (iPhone 13): sitemap detectapp.nl/?sitemap.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] node scripts/test-sitemap-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'

const browser = await webkit.launch({ headless: true })
try {
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({ ...devices['iPhone 13'], colorScheme: scheme })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(BASE + '?sitemap', { waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { name: 'Detect · sitemap' }).waitFor({ timeout: 30000 })
    assert.equal(await page.evaluate(() => !!window.__olMap), false, 'geen kaart')
    assert.equal(await page.locator('[data-sitemap-nummer]').count(), 11, '11 genummerde knoppen op het kaartplaatje')
    // Nummer ligt op de echte knop in het plaatje: Menu rechtsboven, Reset linksonder
    const kaart = await page.locator('[data-sitemap-kaart]').boundingBox()
    const menu = await page.locator('[data-sitemap-nummer="menu"]').boundingBox()
    const reset = await page.locator('[data-sitemap-nummer="reset"]').boundingBox()
    assert.ok(menu.x > kaart.x + kaart.width * 0.75 && menu.y < kaart.y + kaart.height * 0.12, 'Menu rechtsboven')
    assert.ok(reset.x < kaart.x + kaart.width * 0.2 && reset.y > kaart.y + kaart.height * 0.85, 'Reset linksonder')
    // Alle plaatjes laden
    await page.evaluate(async () => { for (let y = 0; y < document.scrollingElement.scrollHeight; y += 600) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)) } scrollTo(0, 0) })
    await page.waitForTimeout(1500)
    const kapot = await page.evaluate(() => [...document.images].filter(i => !i.complete || i.naturalWidth === 0).map(i => i.src))
    assert.deepEqual(kapot, [], 'alle plaatjes laden')
    // Themagroepen uit de echte lagenboom
    assert.ok(await page.locator('[data-themas] li').count() >= 10, 'themagroepen getoond')
    // Tik op nummer 2: naar Kaartlagen
    await page.locator('[data-sitemap-nummer="layers"]').click()
    await page.waitForTimeout(500)
    const blok = await page.locator('[data-sitemap-knop="layers"]').boundingBox()
    assert.ok(blok.y >= -5 && blok.y < 200, 'nummer springt naar de uitleg van die knop')
    // Plaatje groot en weer dicht
    await page.getByRole('button', { name: 'Plaatje van Kaartlagen groot bekijken' }).click()
    await page.getByRole('dialog', { name: 'Plaatje groot' }).waitFor()
    await page.getByRole('button', { name: 'Sluiten' }).click()
    assert.equal(await page.getByRole('dialog', { name: 'Plaatje groot' }).count(), 0)
    // In- en uitzoomen mag hier
    assert.ok(!/user-scalable=no/.test(await page.locator('meta[name="viewport"]').getAttribute('content')), 'zoomen toegestaan')
    const r = await page.evaluate(() => ({ s: document.documentElement.scrollWidth, w: innerWidth }))
    assert.ok(r.s <= r.w + 1, 'niets valt rechts buiten beeld')
    assert.deepEqual(errors, [], 'geen scriptfouten')
    console.log(`sitemap in de browser (${scheme}): ok`)
    await context.close()
  }
} finally { await browser.close() }
