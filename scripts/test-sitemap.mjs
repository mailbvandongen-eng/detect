import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import ts from 'typescript'

// Sitemap (detectapp.nl/?sitemap): volledig en in de pas met de app.
const tsx = p => ts.transpileModule(readFileSync(p, 'utf8'), { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } }).outputText
const url = code => 'data:text/javascript;base64,' + Buffer.from(code).toString('base64')
const layout = await import(url(tsx('src/config/controlLayout.ts')))
const sm = await import(url(tsx('src/config/sitemap.ts')))

const alleKnoppen = Object.values(layout.CONTROL_LAYOUT).flat()
const inSitemap = new Set(sm.SITEMAP_KNOPPEN.map(k => k.control))
for (const id of alleKnoppen) assert.ok(inSitemap.has(id), `knop '${id}' staat in de sitemap (nieuwe knop? voeg hem toe in src/config/sitemap.ts)`)
for (const id of inSitemap) assert.ok(alleKnoppen.includes(id), `sitemap-knop '${id}' bestaat in het knoppenschema`)

// Verborgen ingangen kloppen met INGANGEN
assert.equal(sm.SITEMAP_KNOPPEN.find(k => k.control === 'presets').verborgen, !layout.INGANGEN.presetKnop)
assert.equal(!!sm.SITEMAP_KNOPPEN.find(k => k.control === 'monumentFilter').verborgen, !layout.INGANGEN.amkDoorzoeken)

// Alle plaatjes bestaan, licht en donker
const plaatjes = sm.sitemapPlaatjes()
assert.ok(plaatjes.length >= 25)
for (const p of plaatjes) for (const s of ['licht', 'donker']) assert.ok(existsSync(`public/sitemap/${p}-${s}.jpg`), `plaatje ${p}-${s}.jpg`)

// Knoppen op het kaartplaatje
const pagina = readFileSync('src/components/UI/SitemapPagina.tsx', 'utf8')
const opPlaatje = [...pagina.match(/KNOPPEN_OP_PLAATJE: ControlId\[\] = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1])
for (const id of opPlaatje) assert.ok(alleKnoppen.includes(id), `${id} op het kaartplaatje`)

// Namen in de sitemap bestaan echt in de app
const menu = readFileSync('src/components/UI/HamburgerMenu.tsx', 'utf8')
for (const t of ['Lijstweergave', 'Toestemmingen', 'Info & handleiding', 'Wijzigingen', 'Knoppen op de kaart', 'Contact met de maker', 'Instellingen', 'Nieuwe versie · bijwerken']) assert.ok(menu.includes(t), `menu: ${t}`)
const lang = readFileSync('src/components/Map/LongPressMenu.tsx', 'utf8')
for (const t of ['Punt toevoegen', 'Toestemming toevoegen', 'Vondst registreren', 'Open in Google Maps', 'Street View']) assert.ok(lang.includes(t), `lang drukken: ${t}`)
const inst = readFileSync('src/components/UI/SettingsPanel.tsx', 'utf8')
for (const t of ["'Algemeen'", "'Lagen'", "'Vondsten'", 'Detect huisstijl', 'Laag importeren', 'Vondsten beheren']) assert.ok(inst.includes(t), `instellingen: ${t}`)
console.log('sitemap: ok')
