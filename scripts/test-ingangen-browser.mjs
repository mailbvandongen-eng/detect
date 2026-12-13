// Browsertest (iPhone 13, WebKit): 2.46.0 - presetknop, monumentenzoeker en AMK doorzoeken zijn standaard uit beeld (INGANGEN in controlLayout.ts),
// maar met ?ingangen=aan werken ze nog: de knop Presets opent het presetvenster, de monumentknop in de zoekbalk opent de monumentzoeker.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<map met node_modules/playwright dat WebKit start> node scripts/test-ingangen-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'vite'

const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' })
await server.listen()
const base = server.resolvedUrls.local[0]
let browser
try {
  browser = await webkit.launch({ headless: true })
  for (const aan of [false, true]) {
    const context = await browser.newContext({ ...devices['iPhone 13'] })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(base + (aan ? '?ingangen=aan' : ''), { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
    await page.locator('button[aria-label="Zoeken in Europa"], button[title="Zoeken in Europa"]').first().click({ timeout: 10000, force: true }).catch(() => undefined)
    await page.waitForTimeout(600)
    const presets = await page.getByTitle('Presets', { exact: true }).count()
    const monument = await page.getByRole('button', { name: 'Zoek in monumenten' }).count()
    if (!aan) {
      assert.equal(presets, 0, 'presetknop onzichtbaar')
      assert.equal(monument, 0, 'monumentknop onzichtbaar')
    } else {
      assert.equal(presets, 1, 'presetknop terug met ?ingangen=aan')
      assert.equal(monument, 1, 'monumentknop terug met ?ingangen=aan')
      await page.getByRole('button', { name: 'Zoek in monumenten' }).first().click({ force: true })
      await page.waitForTimeout(500)
      assert.equal(await page.evaluate(async () => (await import('/src/store/uiStore.ts')).useUIStore.getState().activeWindow), 'monumentSearch', 'monumentzoeker opent')
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.waitForFunction(() => document.querySelector('canvas'), null, { timeout: 60000 })
      await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
      await page.getByTitle('Presets', { exact: true }).first().click({ force: true })
      await page.waitForTimeout(500)
      assert.ok(await page.getByRole('dialog', { name: /Presets/ }).count() >= 1 || await page.getByText('Metaal', { exact: true }).count() >= 1, 'presetvenster opent')
    }
    await page.evaluate(async () => { (await import('/src/store/uiStore.ts')).useUIStore.getState().closeWindow?.(); (await import('/src/store/layerStore.ts')).useLayerStore.getState().setLayerVisibility('AMK Monumenten', true) })
    await page.waitForTimeout(500)
    const amk = await page.getByRole('button', { name: 'AMK doorzoeken' }).count()
    if (!aan) assert.equal(amk, 0, 'AMK doorzoeken onzichtbaar, ook met AMK aan')
    else {
      assert.equal(amk, 1, 'AMK doorzoeken terug met ?ingangen=aan')
      await page.getByRole('button', { name: 'AMK doorzoeken' }).first().click({ force: true })
      await page.waitForTimeout(400)
      assert.equal(await page.evaluate(async () => (await import('/src/store/uiStore.ts')).useUIStore.getState().activeWindow), 'monumentFilter', 'AMK-filter opent')
    }
    assert.deepEqual(errors.filter(e => !/Load failed|fetch|NetworkError|Script error/i.test(e)), [], 'geen scriptfouten')
    console.log(`Ingangen (${aan ? '?ingangen=aan' : 'standaard'}) ok`)
    await context.close()
  }
  console.log('Ingangen geslaagd.')
} finally { await browser?.close(); await server.close() }
