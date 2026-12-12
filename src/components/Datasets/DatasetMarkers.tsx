import { useEffect, useRef } from 'react'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import WebGLVectorLayer from 'ol/layer/WebGLVector'
import VectorSource from 'ol/source/Vector'
import { fromLonLat } from 'ol/proj'
import type { FrameState } from 'ol/Map'
import type { Coordinate } from 'ol/coordinate'
import { useMapStore } from '../../store'
import { getLoadedDataset, useDatasetStore, type DatasetMeta } from '../../store/datasetStore'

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

interface Rendered {
  layer: TolerantWebGLVectorLayer
  source: VectorSource
  kleur: string
  resultRef: unknown
}

function fillSource(source: VectorSource, meta: DatasetMeta): unknown {
  const entry = getLoadedDataset(meta.id)
  source.clear(true)
  if (!entry) return null
  const { data, result } = entry
  const features = result.plekken.map(p => new Feature({
    geometry: new Point(fromLonLat([data.plekken.lon[p], data.plekken.lat[p]])),
    layerType: DATASET_LAYER_TYPE,
    datasetId: meta.id,
    datasetPlek: p,
    layerName: meta.naam,
    layerColor: meta.kleur,
  }))
  source.addFeatures(features)
  return result
}

/** Zet de zichtbare grote puntenlagen op de kaart en houdt ze gelijk met het filter. */
export function DatasetMarkers() {
  const map = useMapStore(state => state.map)
  const datasets = useDatasetStore(state => state.datasets)
  const versie = useDatasetStore(state => state.versie)
  const ensureLoaded = useDatasetStore(state => state.ensureLoaded)
  const renderedRef = useRef(new Map<string, Rendered>())

  useEffect(() => {
    for (const meta of datasets) if (meta.zichtbaar) void ensureLoaded(meta.id)
  }, [datasets, ensureLoaded])

  useEffect(() => {
    if (!map) return
    const rendered = renderedRef.current
    const wanted = new Set(datasets.filter(d => d.zichtbaar && getLoadedDataset(d.id)).map(d => d.id))
    for (const [id, item] of rendered) {
      if (!wanted.has(id)) {
        map.removeLayer(item.layer)
        item.layer.dispose()
        rendered.delete(id)
      }
    }
    for (const meta of datasets) {
      if (!wanted.has(meta.id)) continue
      let item = rendered.get(meta.id)
      if (item && item.kleur !== meta.kleur) {
        map.removeLayer(item.layer); item.layer.dispose(); rendered.delete(meta.id); item = undefined
      }
      if (!item) {
        const source = new VectorSource()
        const layer = new TolerantWebGLVectorLayer({
          source,
          style: pointStyle(meta.kleur) as never,
          zIndex: 903,
          disableHitDetection: true,
          properties: { title: meta.naam, datasetId: meta.id },
        })
        item = { layer, source, kleur: meta.kleur, resultRef: null }
        rendered.set(meta.id, item)
        map.addLayer(layer)
      }
      const current = getLoadedDataset(meta.id)?.result
      if (item.resultRef !== current) item.resultRef = fillSource(item.source, meta)
    }
  }, [map, datasets, versie])

  useEffect(() => () => {
    const map = useMapStore.getState().map
    for (const item of renderedRef.current.values()) { map?.removeLayer(item.layer); item.layer.dispose() }
    renderedRef.current.clear()
  }, [])

  return null
}
