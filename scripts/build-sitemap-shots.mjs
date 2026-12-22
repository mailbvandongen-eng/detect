// Maakt de plaatjes voor de sitemap (detectapp.nl/?sitemap): elk scherm in licht en donker,
// iPhone-formaat (390 x 844), in een schone browser (raakt geen gegevens van de gebruiker).
// Draaien (dev-server op :5188): BUDDY_BROWSER_MODULE_ROOT=<playwright-shim> [BASE=...] node scripts/build-sitemap-shots.mjs [plaatje ...]
import { mkdirSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(process.env.BUDDY_BROWSER_MODULE_ROOT ? process.env.BUDDY_BROWSER_MODULE_ROOT + '/package.json' : import.meta.url)
const { webkit } = require('playwright')
const BASE = process.env.BASE || 'http://localhost:5188/'
const OUT = 'public/sitemap'
const alleen = new Set(process.argv.slice(2))
mkdirSync(OUT, { recursive: true })

const browser = await webkit.launch({ headless: true })
const gemist = []
try {
  for (const [schema, achtervoegsel] of [['light', 'licht'], ['dark', 'donker']]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, colorScheme: schema })
    const page = await context.newPage()
    await page.goto(BASE, { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.__olMap, null, { timeout: 60000 })
    await page.getByRole('button', { name: 'Toon niet meer' }).first().click({ timeout: 8000 }).catch(() => undefined)
    await page.evaluate(async s => {
      const imp = p => import(p)
      window.__m = {
        ui: (await imp('/src/store/uiStore.ts')).useUIStore, layer: (await imp('/src/store/layerStore.ts')).useLayerStore,
        ds: (await imp('/src/store/datasetStore.ts')).useDatasetStore, car: (await imp('/src/store/carouselStore.ts')).useCarouselStore,
        perm: (await imp('/src/store/permissionStore.ts')).usePermissionStore, pts: (await imp('/src/store/customPointLayerStore.ts')).useCustomPointLayerStore,
        settings: (await imp('/src/store/settingsStore.ts')).useSettingsStore,
      }
      window.__m.settings.getState().setColorScheme(s)
      // Voorbeeldlaag, zodat Eigen lagen en Toestemmingen iets laten zien.
      const st = window.__m.pts.getState()
      const id = st.addLayer('Voorbeeldlaag', ['Vlak'])
      st.updateLayer(id, { color: '#b45309', fillOpacity: 0.6 })
      const v = window.__olMap.getView(); v.setCenter([620400, 6697300]); v.setZoom(14) // Heeze
    }, schema)
    await page.waitForTimeout(4000)
    const sluit = () => page.evaluate(() => window.__m.ui.getState().closeWindow())
    const foto = async (naam, wacht = 700) => {
      if (alleen.size && !alleen.has(naam)) return
      await page.waitForTimeout(wacht)
      await page.screenshot({ path: `${OUT}/${naam}-${achtervoegsel}.jpg`, type: 'jpeg', quality: 72 })
    }
    const venster = async (id, naam, voor) => {
      try {
        await page.evaluate(id => window.__m.ui.getState().openWindow(id), id)
        if (voor) await voor()
        await foto(naam)
      } catch (e) { gemist.push(`${naam}: ${e.message.split('\n')[0]}`) }
      await sluit(); await page.waitForTimeout(200)
    }

    await foto('kaart', 300)
    // Lang drukken op de kaart
    if (!alleen.size || alleen.has('lang-drukken')) {
      await page.mouse.move(195, 380); await page.mouse.down(); await page.waitForTimeout(1000); await page.mouse.up()
      await foto('lang-drukken', 800)
      await page.getByRole('button', { name: 'Annuleren' }).last().click().catch(() => undefined)
      await page.waitForTimeout(400)
    }
    await venster('menu', 'menu')
    await venster('settings', 'instellingen')
    await venster('settings', 'instellingen-lagen', () => page.getByRole('button', { name: 'Lagen', exact: true }).first().click())
    await venster('settings', 'instellingen-vondsten', () => page.getByRole('button', { name: 'Vondsten', exact: true }).first().click())
    await venster('info', 'info')
    await venster('changeLog', 'wijzigingen')
    await venster('layers', 'kaartlagen')
    await venster('layers', 'eigen-lagen', async () => {
      await page.getByRole('button', { name: 'Eigen lagen', exact: true }).click()
      await page.getByTitle('Laaginstellingen').first().click()
    })
    await venster('createLayer', 'nieuwe-laag')
    await venster('importLayer', 'importeren')
    await venster('placeList', 'lijstweergave')
    await venster('permissionOwners', 'toestemmingen')
    await venster('vondstDashboard', 'mijn-vondsten')
    await venster('vondstForm', 'vondst')
    await venster('routeDashboard', 'routes')
    await venster('measure', 'meten')
    // Tekenen is weggehaald (22-12-2026)
    await venster('print', 'exporteren')
    for (const c of ['periode', 'ondergrond', 'archis']) {
      await venster('carousel', `${c}-beheer`, () => page.evaluate(c => window.__m.car.setState({ beheer: c }), c))
    }
    // Toestemming: perceelkiezer bij Heeze
    await page.evaluate(() => window.__olMap.getView().setZoom(16.5))
    await venster('permissionEditor', 'toestemming', () => page.evaluate(() => window.__m.perm.getState().setEditor({ layerId: null, pointId: null, location: [5.5735, 51.3826] })).then(() => page.waitForTimeout(4000)))
    await page.evaluate(() => window.__olMap.getView().setZoom(14))
    // Zoeken
    if (!alleen.size || alleen.has('zoeken')) {
      await page.getByRole('button', { name: /Zoeken/ }).first().click().catch(e => gemist.push('zoeken: ' + e.message))
      await page.keyboard.type('Heeze', { delay: 30 }).catch(() => undefined)
      await foto('zoeken', 2500)
      await page.keyboard.press('Escape'); await sluit()
    }
    // Transparantie: AMK aan
    await page.evaluate(() => window.__m.layer.getState().setLayerVisibility('AMK Monumenten', true))
    await venster('opacity', 'transparantie')
    // Pop-up: tik op de kaart
    if (!alleen.size || alleen.has('popup')) {
      // Tik op een echt AMK-monument: zoek een pixel waar een vlak ligt.
      await page.waitForTimeout(2500)
      const plek = await page.evaluate(() => {
        const m = window.__olMap
        for (let y = 200; y < 640; y += 12) for (let x = 40; x < 350; x += 12) {
          let raak = false
          m.forEachFeatureAtPixel([x, y], () => { raak = true; return true })
          if (raak) return [x, y]
        }
        return [195, 420]
      })
      await page.mouse.click(plek[0], plek[1])
      await foto('popup', 4500)
      await page.keyboard.press('Escape'); await sluit()
    }
    await page.evaluate(() => window.__m.layer.getState().setLayerVisibility('AMK Monumenten', false))
    // Jaarkeuze: luchtfoto
    await page.evaluate(() => { const L = window.__m.layer.getState(); L.setLayerVisibility('Esri (licht)', false); L.setLayerVisibility('Luchtfoto', true) })
    await page.waitForTimeout(1500)
    await venster('timeTravel', 'jaarkeuze')
    await page.evaluate(() => { const L = window.__m.layer.getState(); L.setLayerVisibility('Luchtfoto', false); L.setLayerVisibility('Esri (licht)', true) })
    // Vondsten filteren: ARCHIS metaal aan
    if (!alleen.size || alleen.has('vondstenfilter')) {
      await page.evaluate(() => window.__m.ds.getState().toggleVisibility('vast:archis-metaal'))
      await page.waitForFunction(() => Object.values(window.__m.ds.getState().vastStatus).every(x => x.status !== 'laden'), null, { timeout: 120000 }).catch(() => undefined)
      await venster('datasetFilter', 'vondstenfilter')
    }
    await context.close()
  }
} finally { await browser.close() }
const ts = (await import('typescript')).default
const { readFileSync } = await import('node:fs')
const code = ts.transpileModule(readFileSync('src/config/sitemap.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText
const { sitemapPlaatjes } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'))
const ontbreekt = sitemapPlaatjes().flatMap(p => ['licht', 'donker'].map(s => `${p}-${s}.jpg`)).filter(f => !existsSync(`${OUT}/${f}`))
if (gemist.length) console.warn('Niet gelukt:\n  ' + gemist.join('\n  '))
if (ontbreekt.length) { console.warn('Ontbrekende plaatjes: ' + ontbreekt.join(', ')); process.exitCode = 1 }
console.log('Sitemap-plaatjes klaar.')
