// Browsertest (iPhone 13, licht en donker): laagkleur kiezen en dekking van vlakken.
// Route: Kaartlagen -> Eigen lagen -> Laaginstellingen -> kleurbolletje -> tint / kleurcode -> schuif Vlakken;
// Nieuwe laag met eigen kleur; kleur en dekking op de kaart (getekend vlak).
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-layer-colors-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const SHOTS = process.env.SHOTS

const browser = await webkit.launch({ headless: true })
try {
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({ ...devices['iPhone 13'], colorScheme: scheme })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 6000 }).catch(() => undefined)
    await page.evaluate(async s => {
      window.__s = (await import('/src/store/customPointLayerStore.ts')).useCustomPointLayerStore
      ;(await import('/src/store/settingsStore.ts')).useSettingsStore.getState().setColorScheme(s)
      const st = window.__s.getState()
      const id = st.addLayer('Testlaag', ['Vlak'])
      st.addPoint(id, { name: 'Akker', category: 'Vlak', notes: '', coordinates: [5.3871, 52.1561],
        geometry: { type: 'Polygon', coordinates: [[[5.386, 52.155], [5.389, 52.155], [5.389, 52.157], [5.386, 52.157], [5.386, 52.155]]] } })
      window.__id = id
      const v = window.__olMap.getView(); v.setCenter([599700, 6828700]); v.setZoom(15)
    }, scheme)
    const laag = () => page.evaluate(() => window.__s.getState().layers.find(l => l.id === window.__id))
    // Vulkleur van het getekende vlak op de kaart.
    const vlakKleur = () => page.evaluate(() => {
      for (const l of window.__olMap.getAllLayers()) {
        const src = l.getSource?.(); if (!src?.getFeatures) continue
        for (const f of src.getFeatures()) {
          if (f.get('customLayerId') === window.__id && f.getGeometry()?.getType() === 'Polygon') {
            const st = f.getStyle(); const s = typeof st === 'function' ? st(f, 1) : st
            return (Array.isArray(s) ? s[0] : s).getFill().getColor()
          }
        }
      }
      return null
    })
    const begin = (await laag()).color
    assert.equal(await vlakKleur(), begin + '40', 'oude standaard: 25% dekking')

    // Laaginstellingen openen via het lagenmenu
    await page.locator('button[title*="aartlagen"], button[aria-label*="aartlagen"]').first().click()
    await page.getByRole('button', { name: 'Eigen lagen', exact: true }).click()
    await page.getByTitle('Laaginstellingen').first().click()
    const venster = page.locator('[data-layer-color-settings]').first()
    await venster.waitFor()
    // Kleurbolletje: venstertje met vaste kleuren, tinten en kleurvlak
    await venster.getByRole('button', { name: 'Laagkleur kiezen' }).click()
    await venster.locator('[data-colorpicker-venster]').waitFor()
    assert.equal(await venster.locator('[aria-label="Vaste kleuren"] button').count(), 8)
    assert.equal(await venster.locator('[aria-label="Tinten"] button').count(), 48)
    if (SHOTS) { await venster.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SHOTS}/kiezer-${scheme}.png` }) }
    await venster.getByRole('button', { name: 'Kleur #22c55e' }).click()
    assert.equal((await laag()).color, '#22c55e', 'vaste kleur gekozen')
    // Een tint
    const tint = venster.locator('[aria-label="Tinten"] button').nth(8 * 4 + 3) // donkere tint van groen
    const tintKleur = (await tint.getAttribute('aria-label')).replace('Tint ', '')
    await tint.click()
    assert.equal((await laag()).color, tintKleur, 'tint gekozen')
    // Kleurvlak: tik rechtsboven = verzadigd en helder
    const vlak = venster.getByRole('slider', { name: 'Verzadiging en helderheid' })
    const b = await vlak.boundingBox()
    await page.mouse.click(b.x + b.width - 2, b.y + 2)
    const naVlak = (await laag()).color
    assert.notEqual(naVlak, tintKleur, 'kleurvlak verandert de kleur')
    // Kleurcode typen
    const code = venster.getByRole('textbox', { name: 'Laagkleur als kleurcode' })
    await code.fill('#7C2D12'); await code.press('Enter')
    assert.equal((await laag()).color, '#7c2d12', 'kleurcode gebruikt')
    await code.fill('onzin'); await code.press('Enter')
    assert.equal(await code.inputValue(), '#7C2D12', 'ongeldige code: terug naar de laatste kleur')
    await venster.getByRole('button', { name: 'Klaar' }).click()
    // Vlakken: vol gekleurd
    await venster.getByRole('spinbutton', { name: 'Dekking van de vlakken in procent' }).fill('100')
    assert.equal((await laag()).fillOpacity, 1)
    await page.waitForTimeout(300)
    assert.equal(await vlakKleur(), '#7c2d12ff', 'op de kaart: eigen kleur, vol gekleurd')
    await venster.getByRole('slider', { name: 'Dekking van de vlakken' }).fill('0')
    await page.waitForTimeout(200)
    assert.equal(await vlakKleur(), '#7c2d1200', '0% = alleen de rand')
    await venster.getByRole('slider', { name: 'Dekking van de vlakken' }).fill('60')
    if (SHOTS) { await venster.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${SHOTS}/laaginstellingen-${scheme}.png` }) }
    // Na herladen bewaard
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    // __id is weg na herladen; zoek op naam
    const naHerladen = await page.evaluate(async () => (await import('/src/store/customPointLayerStore.ts')).useCustomPointLayerStore.getState().layers.find(l => l.name === 'Testlaag'))
    assert.equal(naHerladen.color, '#7c2d12'); assert.equal(naHerladen.fillOpacity, 0.6, 'na herladen bewaard')

    // Nieuwe laag met eigen kleur
    await page.evaluate(async () => (await import('/src/store/uiStore.ts')).useUIStore.getState().openWindow('createLayer'))
    await page.getByLabel('Naam van de laag').fill('Nieuw met kleur')
    await page.getByRole('textbox', { name: 'Laagkleur als kleurcode' }).fill('#0E7490')
    await page.getByRole('spinbutton', { name: 'Dekking van de vlakken in procent' }).fill('100')
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/nieuwe-laag-${scheme}.png` })
    await page.getByRole('button', { name: 'Aanmaken' }).click()
    const nieuw = await page.evaluate(async () => (await import('/src/store/customPointLayerStore.ts')).useCustomPointLayerStore.getState().layers.find(l => l.name === 'Nieuw met kleur'))
    assert.equal(nieuw.color, '#0e7490'); assert.equal(nieuw.fillOpacity, 1, 'nieuwe laag: eigen kleur, vol')

    assert.deepEqual(errors, [], 'geen scriptfouten')
    console.log(`laagkleuren in de browser (${scheme}): ok`)
    await context.close()
  }
} finally { await browser.close() }
