import { useEffect, useRef } from 'react'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import WebGLVectorLayer from 'ol/layer/WebGLVector'
import VectorSource from 'ol/source/Vector'
import { fromLonLat } from 'ol/proj'
import type OlMap from 'ol/Map'
import type { FrameState } from 'ol/Map'
import type { Coordinate } from 'ol/coordinate'
import { useMapStore } from '../../store'
import { getLoadedDataset, isZichtbaar, useDatasetStore, type DatasetMeta } from '../../store/datasetStore'
import { Z } from '../../config/kaartVolgorde'

export const DATASET_LAYER_TYPE = 'detectDataset'

/**
 * WebGL tekent tienduizenden punten vlot, maar herkent een tik alleen op één
 * pixel. Deze laag zoekt bij een tik het dichtstbijzijnde punt binnen de
 * gewone tiktolerantie van Detect, via de ruimtelijke index van de bron.
 */
class TolerantWebGLVectorLayer extends WebGLVectorLayer {
  override createRenderer() {
    const renderer = super.createRenderer()
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    const layer = this
    ;(renderer as unknown as { forEachFeatureAtCoordinate: unknown }).forEachFeatureAtCoordinate = (
      coordinate: Coordinate,
      frameState: FrameState,
      hitTolerance: number,
      callback: (feature: Feature, layer: unknown, geometry: unknown) => unknown,
    ) => {
      const source = layer.getSource()
      if (!source) return undefined
      const resolution = frameState.viewState.resolution
      const reach = (7 + Math.max(0, hitTolerance)) * resolution
      const [x, y] = coordinate
      const hits = source.getFeaturesInExtent([x - reach, y - reach, x + reach, y + reach])
        .map(feature => {
          const [fx, fy] = (feature.getGeometry() as Point).getCoordinates()
          return { feature, d: Math.hypot(fx - x, fy - y) }
        })
        .filter(hit => hit.d <= reach)
        .sort((a, b) => a.d - b.d)
      for (const hit of hits) {
        const result = callback(hit.feature as Feature, layer, null)
        if (result) return result
      }
      return undefined
    }
    return renderer
  }
}

function pointStyle(color: string) {
  // Zelfde maat en rand als alle andere punten in Detect (src/utils/mapPointStyle.ts).
  return {
    'circle-radius': ['case', ['>', ['resolution'], 80], 3, ['>', ['resolution'], 20], 4, ['>', ['resolution'], 5], 5, 6],
    'circle-fill-color': color,
    'circle-stroke-color': 'rgba(255,255,255,0.85)',
    'circle-stroke-width': 0.75,
  }
}

/**
 * Geheugen en tekentijd op de iPhone: een OpenLayers-punt kost ruim 1 kB. Heel Nederland met
 * alle ARCHIS-lagen aan zijn ruim 100.000 punten, en dat bleek op de iPhone-emulatie te zwaar.
 * Daarom krijgen grote lagen (meer dan MAX_ALLES plekken) twee standen:
 *  - vanaf ZOOM_PUNTEN: elke vindplek als punt, maar alleen in het beeld plus een marge;
 *  - uitgezoomd: een raster van bollen met het aantal vindplekken per vak (grootte = aantal).
 * Kleine lagen (zoals een eigen import) blijven altijd volledig als punten staan.
 */
export const MAX_ALLES = 8000
export const ZOOM_PUNTEN = 9
const MARGE = 0.4

/** Rastergrootte (meter) van de bollen bij een zoomniveau. */
export function rasterGrootte(zoom: number): number {
  // Ongeveer 15 tot 30 schermpunten per vak, zodat de bollen elkaar niet bedekken.
  return zoom < 6 ? 60000 : zoom < 7 ? 30000 : zoom < 8 ? 15000 : 8000
}

type Modus = 'alles' | 'punten' | 'bollen'

interface Rendered {
  layer: TolerantWebGLVectorLayer
  source: VectorSource
  bollen: WebGLVectorLayer
  bollenSource: VectorSource
  kleur: string
  resultRef: unknown
  xy: Float64Array | null
  modus: Modus | null
  dekking: number[] | null
  raster: number
}

function bolStyle(color: string) {
  return {
    'circle-radius': ['interpolate', ['linear'], ['get', 'n'], 1, 3, 10, 5, 100, 8, 1000, 12, 10000, 16],
    'circle-fill-color': color,
    'circle-opacity': 0.55,
    'circle-stroke-color': 'rgba(255,255,255,0.85)',
    'circle-stroke-width': 0.75,
  }
}

function maakPunt(xy: Float64Array, i: number, meta: DatasetMeta) {
  return new Feature({
    geometry: new Point([xy[2 * i], xy[2 * i + 1]]),
    layerType: DATASET_LAYER_TYPE,
    datasetId: meta.id,
    datasetPlek: i,
    layerName: meta.naam,
    layerColor: meta.kleur,
  })
}

/** Zet de punten of bollen van deze laag in de bronnen, passend bij zoom en beeld. */
function ververs(item: Rendered, meta: DatasetMeta, map: OlMap) {
  const entry = getLoadedDataset(meta.id)
  if (!entry) return
  const { data, result } = entry
  if (!item.xy) {
    const n = data.plekken.lon.length
    item.xy = new Float64Array(2 * n)
    for (let i = 0; i < n; i++) {
      const [x, y] = fromLonLat([data.plekken.lon[i], data.plekken.lat[i]])
      item.xy[2 * i] = x; item.xy[2 * i + 1] = y
    }
  }
  const xy = item.xy
  const zet = (modus: Modus) => {
    item.layer.setVisible(modus !== 'bollen')
    item.bollen.setVisible(modus === 'bollen')
    if (modus !== 'bollen') item.bollenSource.clear(true)
    else item.source.clear(true)
    item.modus = modus
  }
  if (result.plekken.length <= MAX_ALLES) {
    if (item.modus === 'alles' && item.resultRef === result) return
    zet('alles')
    item.source.clear(true)
    item.source.addFeatures(result.plekken.map(p => maakPunt(xy, p, meta)))
    return
  }
  const zoom = map.getView().getZoom() ?? 0
  const size = map.getSize()
  if (!size) return
  if (zoom >= ZOOM_PUNTEN) {
    const ext = map.getView().calculateExtent(size)
    const d = item.dekking
    if (item.modus === 'punten' && d && ext[0] >= d[0] && ext[1] >= d[1] && ext[2] <= d[2] && ext[3] <= d[3]) return
    const w = ext[2] - ext[0], h = ext[3] - ext[1]
    const dek = [ext[0] - w * MARGE, ext[1] - h * MARGE, ext[2] + w * MARGE, ext[3] + h * MARGE]
    const features: Feature[] = []
    for (const p of result.plekken) {
      const x = xy[2 * p], y = xy[2 * p + 1]
      if (x >= dek[0] && x <= dek[2] && y >= dek[1] && y <= dek[3]) features.push(maakPunt(xy, p, meta))
    }
    zet('punten')
    item.dekking = dek
    item.source.clear(true)
    item.source.addFeatures(features)
    return
  }
  const raster = rasterGrootte(zoom)
  if (item.modus === 'bollen' && item.raster === raster) return
  const cellen = new Map<number, { n: number; x: number; y: number }>()
  for (const p of result.plekken) {
    const x = xy[2 * p], y = xy[2 * p + 1]
    const key = Math.floor(x / raster) * 1e6 + Math.floor(y / raster)
    const cel = cellen.get(key)
    if (cel) { cel.n++; cel.x += x; cel.y += y } else cellen.set(key, { n: 1, x, y })
  }
  zet('bollen')
  item.raster = raster
  item.dekking = null
  item.bollenSource.clear(true)
  item.bollenSource.addFeatures([...cellen.values()].map(c => new Feature({
    geometry: new Point([c.x / c.n, c.y / c.n]), layerType: 'detectDatasetBol', n: c.n,
  })))
}

function verwijder(map: OlMap, item: Rendered) {
  map.removeLayer(item.layer)
  map.removeLayer(item.bollen)
  // Een laag die nog nooit getekend is (de bollenlaag in puntenstand) heeft geen WebGL-hulpmiddelen om op te ruimen.
  // Pas opruimen na het volgende tekenen: het laatste kaartbeeld verwijst nog naar de laag, en een
  // lettertype dat daarna laadt (redrawText) liep anders tegen een laag zonder staat aan.
  let klaar = false
  const ruim = () => {
    if (klaar) return
    klaar = true
    for (const laag of [item.layer, item.bollen]) { try { laag.dispose() } catch { /* nooit getekend */ } }
  }
  map.once('postrender', ruim)
  window.setTimeout(ruim, 1500)
  map.render()
}

/** Zet de zichtbare grote puntenlagen op de kaart en houdt ze gelijk met het filter. */
export function DatasetMarkers() {
  const map = useMapStore(state => state.map)
  const datasets = useDatasetStore(state => state.datasets)
  const versie = useDatasetStore(state => state.versie)
  const ensureLoaded = useDatasetStore(state => state.ensureLoaded)
  const renderedRef = useRef(new Map<string, Rendered>())

  useEffect(() => {
    for (const meta of datasets) if (isZichtbaar(meta, datasets)) void ensureLoaded(meta.id)
  }, [datasets, ensureLoaded])

  useEffect(() => {
    if (!map) return
    const rendered = renderedRef.current
    const wanted = new Set(datasets.filter(d => isZichtbaar(d, datasets) && getLoadedDataset(d.id)).map(d => d.id))
    for (const [id, item] of rendered) {
      if (!wanted.has(id)) { verwijder(map, item); rendered.delete(id) }
    }
    for (const meta of datasets) {
      if (!wanted.has(meta.id)) continue
      let item = rendered.get(meta.id)
      if (item && item.kleur !== meta.kleur) { verwijder(map, item); rendered.delete(meta.id); item = undefined }
      if (!item) {
        const source = new VectorSource()
        const layer = new TolerantWebGLVectorLayer({
          source,
          style: pointStyle(meta.kleur) as never,
          zIndex: Z.vondstenlagen,
          disableHitDetection: true,
          properties: { title: meta.naam, datasetId: meta.id },
        })
        const bollenSource = new VectorSource()
        const bollen = new WebGLVectorLayer({
          source: bollenSource,
          style: bolStyle(meta.kleur) as never,
          zIndex: Z.vondstenlagen,
          disableHitDetection: true,
          visible: false,
          properties: { title: `${meta.naam} (bollen)`, datasetId: meta.id },
        })
        item = { layer, source, bollen, bollenSource, kleur: meta.kleur, resultRef: null, xy: null, modus: null, dekking: null, raster: 0 }
        rendered.set(meta.id, item)
        map.addLayer(layer)
        map.addLayer(bollen)
      }
      const current = getLoadedDataset(meta.id)?.result
      if (item.resultRef !== current) { item.dekking = null; item.modus = null }
      ververs(item, meta, map)
      item.resultRef = current
    }
  }, [map, datasets, versie])

  // Bij verschuiven en zoomen: punten in beeld bijwerken, of wisselen tussen punten en bollen.
  useEffect(() => {
    if (!map) return
    const onMoveEnd = () => {
      const all = useDatasetStore.getState().datasets
      for (const [id, item] of renderedRef.current) {
        const meta = all.find(d => d.id === id)
        if (meta) ververs(item, meta, map)
      }
    }
    map.on('moveend', onMoveEnd)
    return () => map.un('moveend', onMoveEnd)
  }, [map])

  useEffect(() => () => {
    const map = useMapStore.getState().map
    if (map) for (const item of renderedRef.current.values()) verwijder(map, item)
    renderedRef.current.clear()
  }, [])

  return null
}
