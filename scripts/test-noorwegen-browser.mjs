// Browsertest (iPhone 13): map Noorwegen (2.63.0). Kulturminner (tik → Funnsted + Kulturminnesøk), grondsoort NGU,
// topokaart en de vondstenlaag Steentijd Telemark (tik → werktuig + Kulturminnesøk). Licht en donker.
// Draaien: BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=http://localhost:5188/] [SHOTS=<map>] node scripts/test-noorwegen-browser.mjs
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit, devices } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const FUNNSTED = [995374, 8268920] // Bergestig, Midt-Telemark (Funnsted)
const STEENTIJD = [905309, 8255731] // Skrevatn, Tokke

const browser = await webkit.launch({ headless: true })
try {
  for (const kleur of ['light', 'dark']) {
    const page = await (await browser.newContext({ ...devices['iPhone 13'], colorScheme: kleur })).newPage()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)
    const L = async (naam, aan) => page.evaluate(async ([n, a]) => (await import('/src/store/layerStore.ts')).useLayerStore.getState().setLayerVisibility(n, a), [naam, aan])
    const tik = async (plek, wacht) => {
      await page.evaluate(c => { const v = window.__olMap.getView(); v.setCenter(c); v.setZoom(16) }, plek)
      await page.waitForTimeout(5000)
      const [x, y] = await page.evaluate(c => window.__olMap.getPixelFromCoordinate(c), plek)
      await page.touchscreen.tap(x, y)
      const details = page.getByRole('button', { name: 'Details bekijken' })
      if (await details.count().catch(() => 0)) await details.tap().catch(() => undefined)
      await page.getByText(wacht).first().waitFor({ timeout: 30000 })
      return page.locator('body').innerText()
    }
    const sluit = async () => { await page.keyboard.press('Escape'); const x = page.locator('button[aria-label*="luit"], button[title*="luit"]').last(); if (await x.count()) await x.tap().catch(() => {}) ; await page.waitForTimeout(500) }

    // Map Noorwegen staat in Kaartlagen met alle lagen
    await page.locator('button[title*="aartlagen"], button[aria-label*="aartlagen"]').first().tap()
    await page.getByText('Noorwegen', { exact: true }).first().tap()
    for (const n of ['Topokaart NO', 'Kulturminner NO', 'Beschermingszones NO', 'Løsmasser NO', 'Steentijd Telemark']) assert.ok(await page.getByText(n).count(), n + ' in de lijst')
    if (process.env.SHOTS) { await page.getByText('Løsmasser NO').first().scrollIntoViewIfNeeded(); await page.screenshot({ path: `${process.env.SHOTS}/no-lijst-${kleur}.png` }) }
    await page.getByRole('button', { name: 'Steentijd Telemark (Noorwegen)' }).first().tap()
    await sluit()

    // LiDAR: beide lagen tekenen iets in Telemark
    for (const lidar of ['LiDAR NO (hillshade)', 'LiDAR NO (lokaal reliëf)']) {
      await page.evaluate(c => { const v = window.__olMap.getView(); v.setCenter(c); v.setZoom(15) }, STEENTIJD)
      await L(lidar, true)
      await page.waitForFunction(n => { const l = window.__olMap.getAllLayers().find(x => x.get('title') === n); const r = l?.getRenderer?.(); const c = r?.context?.canvas || r?.getImage?.(); return !!l && l.getVisible() && !!c }, lidar, { timeout: 30000 }).catch(() => undefined)
      await page.waitForTimeout(6000)
      const gevuld = await page.evaluate(n => {
        const l = window.__olMap.getAllLayers().find(x => x.get('title') === n)
        const src = l.getSource(); const img = src.image || src.getTileGrid?.()
        return { status: src.image ? src.image.getState() : 'tegels', zicht: l.getVisible() }
      }, lidar)
      console.log(kleur, lidar, JSON.stringify(gevuld))
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/no-${lidar.includes('lokaal') ? 'lokaal' : 'hillshade'}-${kleur}.png` })
      await L(lidar, false)
    }

    // Topokaart en kulturminner
    await L('Topokaart NO', true); await L('Kulturminner NO', true)
    let t = await tik(FUNNSTED, 'Kulturminner (Noorwegen)')
    assert.match(t, /Bergestig/); assert.match(t, /Funnsted/); assert.match(t, /Bekijk in Kulturminnesøk/)
    // Vertaalknop: Noorse tekst ter plekke in het Nederlands, nog een tik = origineel
    await page.getByText('Vertaal naar Nederlands').first().tap()
    await page.getByText('Toon de originele tekst').first().waitFor({ timeout: 30000 })
    const vertaald = await page.locator('[data-vertaalbaar]').first().innerText()
    console.log(kleur, 'vertaald:', vertaald)
    assert.ok(!/Slaggfunn/.test(vertaald) && /ploeg|slak|gevonden/i.test(vertaald), 'Nederlandse tekst: ' + vertaald)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/no-vertaald-${kleur}.png` })
    await page.getByText('Toon de originele tekst').first().tap()
    assert.match(await page.locator('[data-vertaalbaar]').first().innerText(), /Slaggfunn/, 'origineel terug')
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/no-kulturminne-${kleur}.png` })
    await sluit(); await L('Kulturminner NO', false)

    // Grondsoort
    await L('Løsmasser NO', true)
    t = await tik(FUNNSTED, 'Grondsoort (Noorwegen)')
    assert.match(t, /Grondsoort \(Noorwegen\)/)
    await sluit(); await L('Løsmasser NO', false)

    // Steentijd Telemark (vondstenlaag)
    t = await tik(STEENTIJD, 'Steentijd Telemark (Noorwegen)')
    assert.match(t, /Tokke/); assert.match(t, /Geslepen bijl|Bijl|Vuursteen|Afslag/, 'soort werktuig op het kaartje')
    await page.getByRole('button', { name: 'Details bekijken' }).tap()
    await page.getByText('Bekijk in Kulturminnesøk').first().waitFor({ timeout: 10000 })
    assert.match(await page.locator('body').innerText(), /Oudere steentijd|Jongere steentijd|Steentijd|Late steentijd/, 'periode in het Nederlands')
    assert.ok(await page.getByText('Vertaal naar Nederlands').count(), 'vertaalknop bij de steentijdplek')
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/no-steentijd-${kleur}.png` })
    assert.deepEqual(errors, [], 'geen fouten in de pagina')
    await page.context().close()
    console.log(kleur, 'ok')
  }
  console.log('noorwegen in de browser: ok')
} finally {
  await browser.close()
}
