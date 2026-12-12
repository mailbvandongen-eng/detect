import { useCustomPointLayerStore, type CustomPoint, type CustomPointLayer } from '../store/customPointLayerStore'

/**
 * RAAP-rapport 35 (Land van Maas en Waal, 1991): de 76 catalogusvindplaatsen
 * komen één keer in Bobs eigen laag "Vondsten en locaties".
 *
 * De punten zelf blijven klein (naam, korte notitie, link), want alle eigen
 * lagen staan samen in één cloudbestand. De volledige beschrijving per
 * vindplaats zit in src/data/raap35MaasEnWaal.json en wordt in de popup
 * opgebouwd.
 */

export const RAAP35_SOURCE_LAYER = 'RAAP-rapport 35 · Land van Maas en Waal (1991)'
export const RAAP35_SOURCE_PREFIX = 'raap35:cat-'
export const RAAP35_CATEGORY = 'RAAP 35'
export const RAAP35_URL = 'https://doi.org/10.17026/dans-znk-6bzz'
const SEED_VERSION = 'raap35-v1'
const TARGET_LAYER_NAMES = ['vondsten en locaties', 'vondsten', 'vondsten & locaties']

export interface Raap35Site {
  nr: number
  lon: number
  lat: number
  rdX: number
  rdY: number
  objectnummers: string[]
  robCodes: string
  kaartblad: string
  gemeente: string
  plaats: string
  toponiem: string
  beschrijving: string
  vondsten: string
  conclusies: string
  vondstenAai2: string
  ligging: string
  grondgebruik: string
  opmerkingen: string
  huidigeBestemming: string
  waardering: string
  voorgesteldeBestemming: string
  aanvullendOnderzoek: string
  beheersadvies: string
  bladzijde: number
}

let sitesCache: Raap35Site[] | null = null
let loading: Promise<Raap35Site[]> | null = null

export function loadRaap35Sites(): Promise<Raap35Site[]> {
  if (sitesCache) return Promise.resolve(sitesCache)
  loading ||= import('../data/raap35MaasEnWaal.json').then(module => {
    sitesCache = (module.default ?? module) as unknown as Raap35Site[]
    return sitesCache
  })
  return loading
}

export function setRaap35SitesForTest(sites: Raap35Site[] | null) {
  sitesCache = sites
  loading = null
}

export function raap35SourceId(nr: number): string {
  return `${RAAP35_SOURCE_PREFIX}${nr}`
}

export function raap35NrFromPoint(point: Pick<CustomPoint, 'sourceId'>): number | null {
  const id = point.sourceId
  if (!id || !id.startsWith(RAAP35_SOURCE_PREFIX)) return null
  const nr = Number(id.slice(RAAP35_SOURCE_PREFIX.length))
  return Number.isInteger(nr) ? nr : null
}

export function raap35PointName(site: Pick<Raap35Site, 'nr' | 'toponiem' | 'plaats'>): string {
  const where = site.toponiem || site.plaats
  return `RAAP 35 · nr. ${site.nr}${where ? ` · ${where}` : ''}`
}

export function raap35Point(site: Raap35Site): Omit<CustomPoint, 'id' | 'createdAt' | 'status'> {
  return {
    name: raap35PointName(site),
    category: RAAP35_CATEGORY,
    notes: site.beschrijving,
    url: RAAP35_URL,
    coordinates: [site.lon, site.lat],
    sourceLayer: RAAP35_SOURCE_LAYER,
    sourceId: raap35SourceId(site.nr),
  }
}

export function findRaap35TargetLayer(layers: CustomPointLayer[]): CustomPointLayer | undefined {
  const usable = layers.filter(layer =>
    !layer.archived &&
    layer.kind !== 'permissions' &&
    layer.buddyRole !== 'read' &&
    layer.sharePermission !== 'read'
  )
  for (const name of TARGET_LAYER_NAMES) {
    const match = usable.find(layer => layer.name.trim().toLowerCase() === name)
    if (match) return match
  }
  return undefined
}

function markerKey(layerId: string): string {
  return `detect:${SEED_VERSION}:${layerId}`
}

/**
 * Voegt ontbrekende RAAP 35-punten toe en ruimt dubbele op (bijvoorbeeld als
 * twee toestellen tegelijk vulden). Bewerkt of verwijderd na de eerste keer?
 * Dan blijft dat zo: het merkteken per laag voorkomt opnieuw vullen.
 */
export function seedRaap35Points(sites: Raap35Site[]): number {
  const store = useCustomPointLayerStore.getState()
  const layer = findRaap35TargetLayer(store.layers)
  if (!layer) return 0

  const seen = new Set<string>()
  for (const point of layer.points) {
    if (!point.sourceId?.startsWith(RAAP35_SOURCE_PREFIX)) continue
    if (seen.has(point.sourceId)) store.removePoint(layer.id, point.id)
    else seen.add(point.sourceId)
  }

  const key = markerKey(layer.id)
  if (typeof localStorage !== 'undefined' && localStorage.getItem(key) === 'done') return 0

  if (!layer.categories.includes(RAAP35_CATEGORY)) store.addCategory(layer.id, RAAP35_CATEGORY)
  let added = 0
  for (const site of sites) {
    if (seen.has(raap35SourceId(site.nr))) continue
    if (store.addPoint(layer.id, raap35Point(site))) added++
    else return added // gedeelde laag nog niet klaar: later opnieuw proberen
  }
  if (typeof localStorage !== 'undefined') localStorage.setItem(key, 'done')
  return added
}

export async function seedRaap35IfPresent(): Promise<number> {
  const layers = useCustomPointLayerStore.getState().layers
  if (!findRaap35TargetLayer(layers)) return 0
  const sites = await loadRaap35Sites()
  return seedRaap35Points(sites)
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

function row(label: string, value: string, multiline = false): string {
  if (!value) return ''
  const body = multiline ? esc(value).replace(/\n/g, '<br/>') : esc(value)
  return `<br/><span class="text-sm text-gray-700"><strong>${esc(label)}:</strong> ${body}</span>`
}

/** Volledige popup voor een RAAP 35-punt, of null als de gegevens nog laden. */
export function raap35PopupHtml(point: Pick<CustomPoint, 'sourceId'>, color = '#b45309'): string | null {
  const nr = raap35NrFromPoint(point)
  if (nr === null || !sitesCache) return null
  const site = sitesCache.find(candidate => candidate.nr === nr)
  if (!site) return null
  const place = [site.toponiem, site.plaats, site.gemeente].filter(Boolean).join(', ')
  return [
    `<strong style="color:${esc(color)}">RAAP 35 · catalogusnummer ${site.nr}</strong>`,
    place ? `<br/><span class="text-sm text-gray-600">${esc(place)}</span>` : '',
    row('Vindplaats', site.beschrijving),
    row('Objectnummers', site.objectnummers.join(', ')),
    row('Boringen en veldwerk', site.conclusies),
    row('Vondsten', site.vondsten, true),
    row('Later gevonden', site.vondstenAai2),
    row('Ligging', site.ligging),
    row('Grondgebruik (1991)', site.grondgebruik),
    row('Waardering', site.waardering),
    row('Advies', site.voorgesteldeBestemming),
    row('Opmerkingen', site.opmerkingen),
    `<br/><span class="text-xs text-gray-500">RD ${site.rdX} / ${site.rdY} · rapport blz. ${site.bladzijde}</span>`,
    `<br/><a href="${RAAP35_URL}" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:underline text-sm">Rapport in DANS</a>`,
  ].join('')
}
