// Browsertest (iPhone 13): Meten zoals Google Maps (2.61.0). Vizier in het midden, kaart schuiven,
// Punt toevoegen, afstand loopt live mee; Terug, Wis en sluiten. Licht en donker.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-meten-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const getal = t => { const m = t.replace(/\s/g, '').match(/([\d,]+)(k?m)/); const n = Number(m[1].replace(',', '.')); return m[2] === 'km' ? n * 1000 : n }

const browser = await webkit.launch({ headless: true })
try {
  for (const kleur of ['light', 'dark']) {
    const page = await (await browser.newContext({ ...devices['iPhone 13'], colorScheme: kleur })).newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)
    // Start in Utrecht, zoom 17
    await page.evaluate(() => { const v = window.__olMap.getView(); v.setCenter([570000, 6816000]); v.setZoom(17) })
    await page.getByRole('button', { name: 'Afstanden meten' }).tap()
    const meting = page.locator('[data-meting]')
    assert.equal((await meting.innerText()).trim(), '0 m')
    await page.getByRole('button', { name: 'Punt toevoegen' }).tap()
    // Kaart 100 kaartmeters naar het oosten schuiven: op 52° is dat ~62 m echt (Mercator)
    await page.evaluate(() => { const v = window.__olMap.getView(); const c = v.getCenter(); v.setCenter([c[0] + 100, c[1]]) })
    await page.waitForTimeout(300)
    const live = getal(await meting.innerText())
    console.log(kleur, 'live', await meting.innerText())
    assert.ok(live > 55 && live < 70, 'live afstand tot vizier ~62 m: ' + live)
    await page.getByRole('button', { name: 'Punt toevoegen' }).tap()
    await page.evaluate(() => { const v = window.__olMap.getView(); const c = v.getCenter(); v.setCenter([c[0], c[1] + 100]) })
    await page.waitForTimeout(300)
    const twee = getal(await meting.innerText())
    assert.ok(twee > 115 && twee < 135, 'twee stukken ~123 m: ' + twee)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/meten-${kleur}.png` })
    // Terug: laatste punt weg → weer alleen het eerste punt, afstand tot vizier
    await page.getByRole('button', { name: 'Laatste punt weghalen' }).tap()
    const terug = getal(await meting.innerText())
    assert.ok(terug > 80 && terug < 95, 'na Terug: schuin van punt 1 naar het vizier ~87 m: ' + terug)
    // Tikken op de kaart zet ook een punt
    const box = await page.locator('canvas').first().boundingBox()
    await page.touchscreen.tap(box.x + 80, box.y + 200)
    await page.waitForTimeout(300)
    assert.notEqual(getal(await meting.innerText()), terug, 'tik op de kaart zet een punt')
    await page.getByRole('button', { name: 'Meting wissen' }).tap()
    assert.equal((await meting.innerText()).trim(), '0 m', 'Wis zet terug op 0')
    for (const naam of ['Laatste punt weghalen', 'Punt toevoegen', 'Meting wissen', 'Meten sluiten']) assert.ok((await page.getByRole('button', { name: naam }).boundingBox()).height >= 44, naam + ' 44 px')
    await page.getByRole('button', { name: 'Meten sluiten' }).tap()
    assert.equal(await meting.count(), 0, 'sluiten')
    assert.deepEqual(errors, [], 'geen fouten in de pagina')
    await page.context().close()
  }
  console.log('meten in de browser: ok')
} finally {
  await browser.close()
}
