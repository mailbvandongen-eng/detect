/**
 * Stuifzandlagen uit de gepubliceerde Steentijdatlas (alleen de data, geen code):
 * actief, gefixeerd/beboste, relict (verdwenen) en stuifzand rond 1900 (HGN).
 *
 * De atlas levert een kern (alle gebieden met eigenschappen; de afgeleide vlakken zonder
 * begrenzing) en een apart bestand met die begrenzingen per gebied-id. Die voegen we hier
 * samen. De bron staat op GitHub Pages (CORS open). Lukt ophalen niet, dan gebruiken we de
 * laatst bekende kopie uit de browser; staat die er niet, dan meldt de laag een fout.
 */
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import GeoJSON from 'ol/format/GeoJSON'
import { Fill, Stroke, Style } from 'ol/style'
import type { Geometry } from 'ol/geom'
import {
  ATLAS_DATA_URL, STUIFZAND_1900_KLEUR, STUIFZAND_1900_LAAG, STUIFZAND_CATEGORIEEN, type StuifzandCategorie,
} from '../utils/stuifzandPopup'

const CACHE_NAAM = 'detect-stuifzand-v1'

function hexNaarRgba(hex: string, alpha: number) {
  const v = parseInt(hex.slice(1), 16)
  return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${alpha})`
}

/** Haalt JSON op; bij succes bewaren we de kopie, bij mislukken gebruiken we de laatst bekende. */
export async function fetchMetVangnet<T>(url: string): Promise<T> {
  const cache = typeof caches !== 'undefined' ? await caches.open(CACHE_NAAM).catch(() => null) : null
  try {
    const response = await fetch(url, { cache: 'no-cache' })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    if (cache) void cache.put(url, response.clone()).catch(() => undefined)
    return await response.json() as T
  } catch (error) {
    const oud = cache ? await cache.match(url) : undefined
    if (oud) { console.warn(`Stuifzand: ${url} niet bereikbaar, laatst bekende kopie gebruikt`, error); return await oud.json() as T }
    throw new Error(`De Steentijdatlas (${url.split('/').pop()}) is niet bereikbaar en er is geen eerdere kopie op dit toestel.`)
  }
}

interface KernFeature {
  type: 'Feature'
  geometry: { type: string; coordinates: unknown } | null
  properties: Record<string, unknown> & { id: string; categorie: string }
}

let gebiedenPromise: Promise<KernFeature[]> | null = null

/** Kern en vlakken samengevoegd; één keer per sessie, gedeeld door de drie lagen. */
export function laadStuifzandGebieden(): Promise<KernFeature[]> {
  gebiedenPromise ??= (async () => {
    const [kern, vlakken] = await Promise.all([
      fetchMetVangnet<{ features: KernFeature[] }>(`${ATLAS_DATA_URL}gebieden-kern.geojson`),
      fetchMetVangnet<Record<string, KernFeature['geometry']>>(`${ATLAS_DATA_URL}gebieden-vlakken.json`),
    ])
    return kern.features.map(f => (f.geometry ? f : { ...f, geometry: vlakken[f.properties.id] ?? null }))
  })().catch(error => { gebiedenPromise = null; throw error })
  return gebiedenPromise
}

const isVlak = (g: KernFeature['geometry']) => !!g && (g.type === 'Polygon' || g.type === 'MultiPolygon')

function categorieStijl(cat: StuifzandCategorie) {
  const gewoon = new Style({ fill: new Fill({ color: hexNaarRgba(cat.kleur, 0.38) }), stroke: new Stroke({ color: hexNaarRgba(cat.kleur, 0.95), width: 1.2 }) })
  const bevestigd = new Style({ fill: new Fill({ color: hexNaarRgba(cat.kleur, 0.55) }), stroke: new Stroke({ color: hexNaarRgba(cat.kleur, 1), width: 1.6 }) })
  return (feature: { get: (k: string) => unknown }) => feature.get('szStatus') === 'A' ? bevestigd : gewoon
}

export async function createStuifzandLayerOL(catId: StuifzandCategorie['id']) {
  const cat = STUIFZAND_CATEGORIEEN.find(c => c.id === catId)!
  const gebieden = await laadStuifzandGebieden()
  const format = new GeoJSON()
  const features = gebieden
    .filter(f => f.properties.categorie === catId && isVlak(f.geometry))
    .map(f => {
      const feature = format.readFeature(
        { type: 'Feature', geometry: f.geometry, properties: {} },
        { dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857' },
      ) as import('ol/Feature').default<Geometry>
      const p = f.properties
      feature.setProperties({
        stuifzand: true, szId: p.id, szNaam: p.naam, szCat: p.categorie, szHa: p.oppervlakte_ha, sz1900Ha: p.stuifzand1900_ha,
        szStatus: p.status_hoofd, szProvincie: p.provincie, szGemeente: p.gemeente,
      }, true)
      return feature
    })
  return new VectorLayer({
    properties: { title: cat.laag, type: 'overlay' },
    source: new VectorSource({ features }),
    visible: false,
    style: categorieStijl(cat) as never,
  })
}

export async function createStuifzand1900LayerOL() {
  const data = await fetchMetVangnet<object>(`${ATLAS_DATA_URL}stuifzand1900.geojson`)
  const features = new GeoJSON().readFeatures(data, { dataProjection: 'EPSG:4326', featureProjection: 'EPSG:3857' })
  features.forEach(f => f.set('stuifzand1900', true, true))
  const stijl = new Style({
    fill: new Fill({ color: hexNaarRgba(STUIFZAND_1900_KLEUR, 0.3) }),
    stroke: new Stroke({ color: hexNaarRgba(STUIFZAND_1900_KLEUR, 0.95), width: 1.2, lineDash: [4, 3] }),
  })
  return new VectorLayer({
    properties: { title: STUIFZAND_1900_LAAG, type: 'overlay' },
    source: new VectorSource({ features }),
    visible: false,
    style: stijl,
  })
}
