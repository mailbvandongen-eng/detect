// Archeologie in bestemmingsplannen (PDOK Ruimtelijke plannen, laag dubbelbestemming).
// Elke gemeente schrijft het anders ("Waarde - Archeologie 1", "- 3", "4 middelhoog",
// "hoge verwachting", of zonder niveau). Hier: één indeling in niveaus, zowel voor de
// kaartkleuren (SLD, door PDOK getekend) als voor de pop-up, zodat die altijd overeenkomen.
//
// Let op: PDOK weigert aanvragen langer dan ongeveer 7.000 tekens (HTTP 431), en
// zonder namespaces of zonder singleChar/escape negeert MapServer het filter stil.
// Een vlak krijgt de eerste regel die past.

export const PLU_WMS = 'https://service.pdok.nl/kadaster/plu/wms/v1_0'

export interface Niveau { key: string; label: string; kleur: string }

export const NIVEAUS: Niveau[] = [
  { key: '1', label: 'Niveau 1', kleur: '#7f1d1d' },
  { key: '2', label: 'Niveau 2', kleur: '#b91c1c' },
  { key: '3', label: 'Niveau 3', kleur: '#dc2626' },
  { key: '4', label: 'Niveau 4', kleur: '#ea580c' },
  { key: '5', label: 'Niveau 5', kleur: '#f59e0b' },
  { key: '6', label: 'Niveau 6', kleur: '#eab308' },
  { key: '7', label: 'Niveau 7 of hoger', kleur: '#a3a3a3' },
  { key: 'zeer-hoog', label: 'Zeer hoge waarde of verwachting', kleur: '#b91c1c' },
  { key: 'middelhoog', label: 'Middelhoge verwachting', kleur: '#ea580c' },
  { key: 'hoog', label: 'Hoge verwachting', kleur: '#dc2626' },
  { key: 'laag', label: 'Lage verwachting', kleur: '#eab308' },
  { key: 'zonder', label: 'Zonder niveau', kleur: '#6b7280' },
]

/** Zelfde volgorde en patronen als de kaartregels hieronder (eerste die past). */
const PATRONEN: Array<[string, string]> = [
  ...[1, 2, 3, 4, 5, 6, 7].map(n => [String(n), `*rcheolog*${n}*`] as [string, string]),
  ['zeer-hoog', '*rcheolog*zeer ho*'],
  ['middelhoog', '*rcheolog*middel*'],
  ['hoog', '*rcheolog*ho*g*'],
  ['laag', '*rcheolog*la*g*'],
  ['zonder', '*rcheolog*'],
]

/** SQL-achtig LIKE-patroon met * als joker, hoofdletterongevoelig zoals MapServer. */
function past(naam: string, patroon: string): boolean {
  const re = new RegExp('^' + patroon.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i')
  return re.test(naam)
}

/** Niveau van een vlak, of null als het geen archeologievlak is. */
export function niveauVan(naam: unknown): Niveau | null {
  const n = String(naam ?? '')
  for (const [key, patroon] of PATRONEN) if (past(n, patroon)) return NIVEAUS.find(x => x.key === key)!
  return null
}

/** Geldig plan: geen (voor)ontwerp en niet historisch. */
export function isGeldig(p: { planstatus?: unknown; historisch?: unknown }): boolean {
  const status = String(p.planstatus ?? '').toLowerCase()
  return status !== 'ontwerp' && status !== 'voorontwerp' && String(p.historisch ?? '0') !== '1'
}

const A = 'wildCard="*" singleChar="." escape="!"'
const like = (p: string) => `<ogc:PropertyIsLike ${A}><ogc:PropertyName>naam</ogc:PropertyName><ogc:Literal>${p}</ogc:Literal></ogc:PropertyIsLike>`
const eq = (k: string, v: string) => `<ogc:PropertyIsEqualTo><ogc:PropertyName>${k}</ogc:PropertyName><ogc:Literal>${v}</ogc:Literal></ogc:PropertyIsEqualTo>`
const regel = (filter: string, kleur?: string, dekking = 0.4) =>
  `<Rule><ogc:Filter>${filter}</ogc:Filter>${kleur ? `<PolygonSymbolizer><Fill><CssParameter name="fill">${kleur}</CssParameter><CssParameter name="fill-opacity">${dekking}</CssParameter></Fill></PolygonSymbolizer>` : ''}</Rule>`

/** Kaartregels voor PDOK (SLD_BODY). Eerste regel: ontwerpen en oude plannen onzichtbaar. */
export function archeologieSld(): string {
  let regels = regel(`<ogc:Or>${eq('planstatus', 'ontwerp')}${eq('planstatus', 'voorontwerp')}${eq('historisch', '1')}</ogc:Or>`)
  for (const [key, patroon] of PATRONEN) {
    const n = NIVEAUS.find(x => x.key === key)!
    regels += regel(like(patroon), n.kleur, key === 'zonder' ? 0.25 : 0.4)
  }
  return `<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld" xmlns:ogc="http://www.opengis.net/ogc"><NamedLayer><Name>dubbelbestemming</Name><UserStyle><FeatureTypeStyle>${regels}</FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>`
}

function esc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function datumNl(iso: unknown): string {
  const m = String(iso ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!m) return ''
  const maanden = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']
  return `${Number(m[3])} ${maanden[Number(m[2]) - 1]} ${m[1]}`
}

interface Feature { id?: string; properties: Record<string, unknown> }

/** Pop-up voor een tik: alle geldige archeologievlakken op die plek, met plan en link naar de regels. */
export function archeologieBestemmingPopup(features: Feature[]): string | null {
  const plannen = new Map<string, string>()
  for (const f of features) {
    if (String(f.id ?? '').startsWith('plangebied') && f.properties.identificatie) plannen.set(String(f.properties.identificatie), String(f.properties.naam ?? ''))
  }
  const vlakken = features
    .filter(f => !String(f.id ?? '').startsWith('plangebied'))
    .filter(f => niveauVan(f.properties.naam) && isGeldig(f.properties))
  if (!vlakken.length) return null
  const gezien = new Set<string>()
  let html = '<strong>Archeologie in bestemmingsplan</strong>'
  for (const f of vlakken) {
    const p = f.properties
    const sleutel = `${p.naam}|${p.plangebied}`
    if (gezien.has(sleutel)) continue
    gezien.add(sleutel)
    const niveau = niveauVan(p.naam)!
    const link = String(p.verwijzingnaartekst ?? '').split(',')[0].trim().replace(/^http:/, 'https:')
    const plan = plannen.get(String(p.plangebied ?? ''))
    html += `<div class="mt-2 pt-2" style="border-top:1px solid #e5e7eb">`
    html += `<span class="text-sm font-semibold" style="color:${niveau.kleur}">${esc(p.naam)}</span>`
    if (plan) html += `<br/><span class="text-sm text-gray-700">${esc(plan)}</span>`
    const status = [p.typeplan, p.planstatus, datumNl(p.datum)].filter(Boolean).map(esc).join(' · ')
    if (status) html += `<br/><span class="text-xs text-gray-500">${status}</span>`
    if (/^https:\/\//.test(link)) html += `<br/><a href="${esc(link)}" target="_blank" rel="noopener noreferrer" class="text-sm text-blue-600 underline">Regels bekijken</a>`
    html += '</div>'
  }
  html += '<div class="mt-2 text-xs text-gray-500">Niveaus verschillen per gemeente; de regels zeggen wanneer een vergunning nodig is. Bron: ruimtelijkeplannen.nl via PDOK.</div>'
  return html
}

/** PDOK tekent dubbelbestemmingen pas onder deze resolutie (m per pixel, in de kaartprojectie). */
export const PDOK_MAX_RESOLUTIE = 11
const PDOK_MAX_PIXELS = 4000

/**
 * GetMap-adres met zoveel meer pixels dat de resolutie onder de PDOK-grens komt
 * (zelfde BBOX, dus zelfde gebied). Begrensd op 4000 pixels per kant.
 */
export function meerPixelsUrl(src: string): string {
  const url = new URL(src)
  const p = url.searchParams
  const sleutel = (naam: string) => [...p.keys()].find(k => k.toLowerCase() === naam) ?? naam.toUpperCase()
  const bbox = (p.get(sleutel('bbox')) ?? '').split(',').map(Number)
  const w = Number(p.get(sleutel('width')))
  const h = Number(p.get(sleutel('height')))
  if (bbox.length !== 4 || !w || !h || bbox.some(Number.isNaN)) return src
  const resolutie = (bbox[2] - bbox[0]) / w
  if (resolutie <= PDOK_MAX_RESOLUTIE) return src
  const factor = Math.min(resolutie / PDOK_MAX_RESOLUTIE, PDOK_MAX_PIXELS / w, PDOK_MAX_PIXELS / h)
  if (factor <= 1) return src
  p.set(sleutel('width'), String(Math.round(w * factor)))
  p.set(sleutel('height'), String(Math.round(h * factor)))
  return url.toString()
}
