// Archeologie en cultuurhistorie in bestemmingsplannen (PDOK Ruimtelijke plannen, laag dubbelbestemming).
// Elke gemeente schrijft het anders ("Waarde - Archeologie 1", "- 3", "4 middelhoog",
// "hoge verwachting", of zonder niveau). Hier: één indeling in losse lagen, zowel voor de
// kaartkleuren (SLD, door PDOK getekend) als voor de pop-up, zodat die altijd overeenkomen.
//
// Let op: PDOK weigert aanvragen langer dan ongeveer 7.000 tekens (HTTP 431), en
// zonder namespaces of zonder singleChar/escape negeert MapServer het filter stil.
// MapServer tekent een vlak voor élke regel die past; uitsluiten kan alleen met ogc:Not.

export const PLU_WMS = 'https://service.pdok.nl/kadaster/plu/wms/v1_0'

export interface Niveau { key: string; label: string; kleur: string }

/**
 * Losse lagen (vormgever, 18-12-2026): elke waarde een eigen laag met een duidelijk andere kleur.
 * Volgorde = voorrang: een vlak hoort bij de eerste laag waarvan een patroon past.
 */
export interface BestemmingsplanLaag {
  key: string
  /** Laagsleutel in Detect (vast, ook voor presets en carrousels). */
  laag: string
  /** Naam in beeld. */
  label: string
  kleur: string
  patronen: string[]
}

export const BESTEMMINGSPLAN_LAGEN: BestemmingsplanLaag[] = [
  ...([
    ['1', '#991b1b'], ['2', '#f97316'], ['3', '#eab308'], ['4', '#16a34a'], ['5', '#0891b2'], ['6', '#2563eb'],
  ] as const).map(([n, kleur]) => ({ key: n, laag: `Bestemmingsplan archeologie ${n}`, label: `Archeologie niveau ${n}`, kleur, patronen: [`*rcheolog*${n}*`] })),
  { key: '7', laag: 'Bestemmingsplan archeologie 7+', label: 'Archeologie niveau 7 en hoger', kleur: '#7c3aed', patronen: ['*rcheolog*7*', '*rcheolog*8*', '*rcheolog*9*'] },
  { key: 'hoog', laag: 'Bestemmingsplan archeologie hoog', label: 'Archeologie: hoge verwachting', kleur: '#c026d3', patronen: ['*rcheolog*zeer ho*', '*rcheolog*hoge*', '*rcheolog*hoog*'] },
  { key: 'middelhoog', laag: 'Bestemmingsplan archeologie middelhoog', label: 'Archeologie: middelhoge verwachting', kleur: '#1e3a8a', patronen: ['*rcheolog*middel*'] },
  { key: 'laag', laag: 'Bestemmingsplan archeologie laag', label: 'Archeologie: lage verwachting', kleur: '#84cc16', patronen: ['*rcheolog*lage*', '*rcheolog*laag*'] },
  { key: 'zonder', laag: 'Bestemmingsplan archeologie zonder niveau', label: 'Archeologie zonder niveau', kleur: '#6b7280', patronen: ['*rcheolog*'] },
  { key: 'cultuurhistorie', laag: 'Bestemmingsplan cultuurhistorie', label: 'Cultuurhistorie (o.a. waardevol ensemble)', kleur: '#db2777', patronen: ['*ultuurhistor*'] },
]

/** 'middelhoog' moet vóór 'hoog' passen: de volgorde van het passen (niet van het menu). */
const PAS_VOLGORDE = ['1', '2', '3', '4', '5', '6', '7', 'middelhoog', 'hoog', 'laag', 'zonder', 'cultuurhistorie']
const IN_VOLGORDE = PAS_VOLGORDE.map(k => BESTEMMINGSPLAN_LAGEN.find(l => l.key === k)!)

export const BESTEMMINGSPLAN_LAAGNAMEN = BESTEMMINGSPLAN_LAGEN.map(l => l.laag)

/** SQL-achtig LIKE-patroon met * als joker, hoofdletterongevoelig zoals MapServer. */
function past(naam: string, patroon: string): boolean {
  const re = new RegExp('^' + patroon.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i')
  return re.test(naam)
}

/** Bij welke laag een vlak hoort, of null als het geen archeologie of cultuurhistorie is. */
export function laagVan(naam: unknown): BestemmingsplanLaag | null {
  const n = String(naam ?? '')
  for (const l of IN_VOLGORDE) if (l.patronen.some(p => past(n, p))) return l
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
const of = (xs: string[]) => (xs.length > 1 ? `<ogc:Or>${xs.join('')}</ogc:Or>` : xs[0])
const regel = (filter: string, kleur?: string, dekking = 0.45) =>
  `<Rule><ogc:Filter>${filter}</ogc:Filter>${kleur ? `<PolygonSymbolizer><Fill><CssParameter name="fill">${kleur}</CssParameter><CssParameter name="fill-opacity">${dekking}</CssParameter></Fill><Stroke><CssParameter name="stroke">${kleur}</CssParameter></Stroke></PolygonSymbolizer>` : ''}</Rule>`

/**
 * Kaartregels voor één laag. Let op: MapServer tekent een vlak voor elke regel die past
 * (niet alleen de eerste), en een regel zonder kleur sluit niets uit. Daarom één regel met
 * een expliciet filter: eigen patroon EN NIET ontwerp/oud EN NIET een laag die vóór deze komt.
 */
export function bestemmingsplanSld(key: string): string {
  const doel = IN_VOLGORDE.findIndex(l => l.key === key)
  if (doel < 0) throw new Error(`Onbekende laag: ${key}`)
  const eigen = IN_VOLGORDE[doel]
  const delen = [
    of(eigen.patronen.map(like)),
    `<ogc:Not>${of([eq('planstatus', 'ontwerp'), eq('planstatus', 'voorontwerp'), eq('historisch', '1')])}</ogc:Not>`,
  ]
  // Cultuurhistorie overlapt niet met archeologie: daar hoeven de archeologiepatronen niet bij.
  const voorganger = eigen.key === 'cultuurhistorie' ? [] : IN_VOLGORDE.slice(0, doel)
  if (voorganger.length) delen.push(`<ogc:Not>${of(voorganger.flatMap(l => l.patronen.map(like)))}</ogc:Not>`)
  const regels = regel(`<ogc:And>${delen.join('')}</ogc:And>`, eigen.kleur)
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

/**
 * Plannamen uit een GetFeatureInfo van de laag plangebied in text/plain.
 * In JSON stuurt PDOK de volledige omtrek van elk plan mee, ook van landelijke plannen
 * (heel Nederland): ruim 30 MB per tik, ongeveer 10 seconden. In tekst is het ca. 0,1 MB.
 */
export function plangebiedenUitTekst(tekst: string): Feature[] {
  const uit: Feature[] = []
  let huidig: Feature | null = null
  for (const regel of tekst.split(/\r?\n/)) {
    if (/^\s*Feature\s+\S+:/.test(regel)) { huidig = { id: 'plangebied.tekst', properties: {} }; uit.push(huidig); continue }
    const m = regel.match(/^\s+(\w+) = '(.*)'\s*$/)
    if (m && huidig) huidig.properties[m[1]] = m[2]
  }
  return uit.filter(f => f.properties.identificatie)
}

/** Pop-up voor een tik: geldige vlakken uit de lagen die aan staan, met plan en link naar de regels. */
export function archeologieBestemmingPopup(features: Feature[], zichtbaar?: (laag: string) => boolean): string | null {
  const plannen = new Map<string, string>()
  for (const f of features) {
    if (String(f.id ?? '').startsWith('plangebied') && f.properties.identificatie) plannen.set(String(f.properties.identificatie), String(f.properties.naam ?? ''))
  }
  const vlakken = features
    .filter(f => !String(f.id ?? '').startsWith('plangebied'))
    .filter(f => { const l = laagVan(f.properties.naam); return !!l && isGeldig(f.properties) && (!zichtbaar || zichtbaar(l.laag)) })
  if (!vlakken.length) return null
  // Eén regel per waarde en plan: hetzelfde plan staat soms dubbel in PDOK (bv. met een herstelbesluit),
  // de ene keer zonder status en link. Houd dan de meest volledige.
  const volledig = (f: Feature) => ['typeplan', 'planstatus', 'datum', 'verwijzingnaartekst'].filter(k => f.properties[k]).length
  const perSleutel = new Map<string, Feature>()
  for (const f of vlakken) {
    const p = f.properties
    const sleutel = `${p.naam}|${plannen.get(String(p.plangebied ?? '')) || p.plangebied}`
    const eerder = perSleutel.get(sleutel)
    if (!eerder || volledig(f) > volledig(eerder)) perSleutel.set(sleutel, f)
  }
  let html = '<strong>Bestemmingsplan</strong>'
  for (const f of perSleutel.values()) {
    const p = f.properties
    const laag = laagVan(p.naam)!
    const link = String(p.verwijzingnaartekst ?? '').split(',')[0].trim().replace(/^http:/, 'https:')
    const plan = plannen.get(String(p.plangebied ?? ''))
    html += `<div class="mt-2 pt-2" style="border-top:1px solid #e5e7eb">`
    html += `<span class="text-sm font-semibold" style="color:${laag.kleur}">${esc(p.naam)}</span>`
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
  return meerPixels(src).url
}

/**
 * Zoals meerPixelsUrl, plus de echte resolutie van het grotere beeld (m per pixel, x en y).
 * Die moet de kaart weten: anders tekent hij het grotere beeld te groot en schuiven
 * alle vlakken weg, steeds anders per zoomstap (fout tot 2.54.2).
 */
export function meerPixels(src: string): { url: string; resolutie?: [number, number] } {
  const url = new URL(src)
  const p = url.searchParams
  const sleutel = (naam: string) => [...p.keys()].find(k => k.toLowerCase() === naam) ?? naam.toUpperCase()
  const bbox = (p.get(sleutel('bbox')) ?? '').split(',').map(Number)
  const w = Number(p.get(sleutel('width')))
  const h = Number(p.get(sleutel('height')))
  if (bbox.length !== 4 || !w || !h || bbox.some(Number.isNaN)) return { url: src }
  const resolutie = (bbox[2] - bbox[0]) / w
  if (resolutie <= PDOK_MAX_RESOLUTIE) return { url: src }
  const factor = Math.min(resolutie / PDOK_MAX_RESOLUTIE, PDOK_MAX_PIXELS / w, PDOK_MAX_PIXELS / h)
  if (factor <= 1) return { url: src }
  const nw = Math.round(w * factor)
  const nh = Math.round(h * factor)
  p.set(sleutel('width'), String(nw))
  p.set(sleutel('height'), String(nh))
  return { url: url.toString(), resolutie: [(bbox[2] - bbox[0]) / nw, (bbox[3] - bbox[1]) / nh] }
}
