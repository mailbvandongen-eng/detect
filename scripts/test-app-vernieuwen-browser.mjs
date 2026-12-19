// Browsertest (iPhone 13): knop "App vernieuwen" onder het versienummer in het menu.
// Laadt de appbestanden vers (herlaadt de pagina); gegevens van de gebruiker blijven staan.
// Draaien tegen de gebouwde app (servicewerker nodig), bv. python3 -m http.server 5189 in docs/:
// BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> BASE=http://localhost:5189/ [SHOTS=<map>] node scripts/test-app-vernieuwen-browser.mjs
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
    await page.evaluate(() => localStorage.setItem('detect-test-gegeven', 'blijft'))
    await page.getByRole('button', { name: 'Menu', exact: true }).tap()
    const knop = page.getByRole('button', { name: 'App vernieuwen' })
    await knop.waitFor({ timeout: 10000 })
    const box = await knop.boundingBox()
    assert.ok(box.height >= 44, 'knop minstens 44 px hoog')
    if (process.env.SHOTS) { await knop.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.SHOTS}/vernieuwen-${kleur}.png` }) }
    await Promise.all([page.waitForURL(/detect-refresh=/, { timeout: 30000 }), knop.tap()])
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    assert.equal(await page.evaluate(() => localStorage.getItem('detect-test-gegeven')), 'blijft', 'gegevens blijven staan')
    assert.deepEqual(errors, [], 'geen fouten in de pagina')
    await page.context().close()
    console.log(kleur, 'ok')
  }
  console.log('app vernieuwen: ok')
} finally {
  await browser.close()
}
