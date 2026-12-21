// Browsertest (iPhone 13): laag ARCHIS overig (sinds 2.57.0). Aanzetten via Kaartlagen, tik op een graf,
// en een vindplaats die alleen in ARCHIS 1 staat.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-archis-overig-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const GRAF = [574675, 6925808]    // ARCHIS 2, waarneming 119, Hoogkarspel
const ALLEEN_A1 = [793619, 6985797] // ARCHIS 1, waarneming 17, Vlagtwedde

const browser = await webkit.launch({ headless: true })
try {
  const page = await (await browser.newContext({ ...devices['iPhone 13'] })).newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(BASE, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
  await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)

  // Echte route: Kaartlagen → Archeologische lagen → ARCHIS-vondsten → Overig
  await page.locator('button[title*="aartlagen"], button[aria-label*="aartlagen"]').first().tap()
  await page.getByText('ARCHIS-vondsten (heel Nederland)').first().scrollIntoViewIfNeeded().catch(() => undefined)
  if (!(await page.getByRole('button', { name: 'ARCHIS overig · Nederland' }).count())) {
    await page.getByText('Archeologische lagen').first().tap().catch(() => undefined)
    await page.getByText('ARCHIS-vondsten (heel Nederland)').first().tap()
  } else if (!(await page.getByRole('button', { name: 'ARCHIS overig · Nederland' }).first().isVisible())) {
    await page.getByText('ARCHIS-vondsten (heel Nederland)').first().tap()
  }
  const knop = page.getByRole('button', { name: 'ARCHIS overig · Nederland' }).first()
  await knop.waitFor({ timeout: 10000 })
  if (process.env.SHOTS) { await knop.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.SHOTS}/overig-lijst.png` }) }
  await knop.tap()
  await page.keyboard.press('Escape')
  const sluit = page.locator('button[aria-label*="luit"], button[title*="luit"]').first(); if (await sluit.count()) await sluit.tap().catch(() => {})

  const tik = async (plek, verwacht) => {
    await page.evaluate(c => { const v = window.__olMap.getView(); v.setCenter(c); v.setZoom(17) }, plek)
    await page.waitForTimeout(6000)
    const [x, y] = await page.evaluate(c => window.__olMap.getPixelFromCoordinate(c), plek)
    await page.touchscreen.tap(x, y)
    await page.getByRole('button', { name: 'Details bekijken' }).tap({ timeout: 20000 })
    // Meerdere vindplaatsen op dezelfde plek: blader met het pijltje tot de verwachte tekst er staat.
    for (let k = 0; k < 6 && !(await page.getByText(verwacht).count()); k++) {
      await page.waitForTimeout(800)
      if (await page.getByText(verwacht).count()) break
      const volgende = page.locator('button[aria-label*="olgende"], button[title*="olgende"]').first()
      if (await volgende.count()) await volgende.tap(); else break
    }
    await page.getByText(verwacht).first().waitFor({ timeout: 10000 }).catch(async e => { await page.screenshot({ path: '/tmp/oshots/fout.png' }); throw e })
    return page.locator('body').innerText()
  }
  await page.waitForFunction(async () => { const { useDatasetStore } = await import('/src/store/datasetStore.ts'); return useDatasetStore.getState().vastStatus['vast:archis-overig']?.status === 'klaar' }, null, { timeout: 120000 }).catch(() => undefined)
  const graf = await tik(GRAF, 'ARCHIS overig · Nederland')
  assert.match(graf, /Graf/, 'graf in de pop-up')
  assert.match(graf, /Hoogkarspel/, 'plaats')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/overig-graf.png` })
  await page.keyboard.press('Escape')
  const sluitPop = page.locator('button[aria-label*="luit"], button[title*="luit"]').last(); if (await sluitPop.count()) await sluitPop.tap().catch(() => {})
  const a1 = await tik(ALLEEN_A1, 'Alleen in ARCHIS 1')
  assert.match(a1, /Vlagtwedde/, 'plaats ARCHIS 1')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/overig-archis1.png` })
  assert.deepEqual(errors, [], 'geen fouten in de pagina')
  console.log('ARCHIS overig: ok')
} finally {
  await browser.close()
}
