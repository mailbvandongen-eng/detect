import { metDekking, vlakDekking } from '../../utils/color'
import { useEffect, useRef, useState } from 'react'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Feature from 'ol/Feature'
import GeoJSON from 'ol/format/GeoJSON'
import { Fill, Stroke, Style } from 'ol/style'
import { useMapStore } from '../../store'
import { useCustomPointLayerStore } from '../../store/customPointLayerStore'
import { usePermissionStore } from '../../store/permissionStore'
import { getParcelGeometry, type Parcel } from '../../utils/kadasterParcels'
import { getPermissionParcels } from '../../utils/permissions'
import { Z } from '../../config/kaartVolgorde'

const format = new GeoJSON()

/**
 * Tekent de percelen van alle toestemmingen in zichtbare eigen lagen. Elk
 * perceel draagt dezelfde gegevens als het punt van de eigenaar, zodat een
 * tik op een perceel de gewone popup van die toestemming opent.
 */
export function PermissionParcelsLayer() {
  const map = useMapStore(state => state.map)
  const layers = useCustomPointLayerStore(state => state.layers)
  const highlight = usePermissionStore(state => state.highlight)
  const layerRef = useRef<VectorLayer<VectorSource> | null>(null)
  const [geometries, setGeometries] = useState<Record<string, Parcel | null>>({})

  // Vormen ophalen die nog niet bekend zijn.
  useEffect(() => {
    let cancelled = false
    const wanted = layers.filter(layer => layer.visible && !layer.archived)
      .flatMap(layer => layer.points.flatMap(point => getPermissionParcels(point) || []))
      .filter(ref => !(ref.id in geometries))
    if (!wanted.length) return
    void Promise.all(wanted.map(async ref => [ref.id, await getParcelGeometry(ref)] as const)).then(results => {
      if (cancelled) return
      setGeometries(current => ({ ...current, ...Object.fromEntries(results) }))
    })
    return () => { cancelled = true }
  }, [layers, geometries])

  useEffect(() => {
    if (!map) return
    const layer = new VectorLayer({
      source: new VectorSource(),
      zIndex: Z.toestemmingPercelen, // onder alle puntlagen en routes
      properties: { title: 'Toestemmingen · percelen' },
    })
    map.addLayer(layer)
    layerRef.current = layer
    return () => {
      map.removeLayer(layer)
      layerRef.current = null
    }
  }, [map])

  useEffect(() => {
    const layer = layerRef.current
    if (!layer) return
    const source = layer.getSource()!
    source.clear()
    for (const customLayer of layers) {
      if (!customLayer.visible || customLayer.archived) continue
      for (const point of customLayer.points) {
        const parcels = getPermissionParcels(point)
        if (!parcels?.length) continue
        const lit = highlight?.layerId === customLayer.id && highlight.pointId === point.id
        const style = lit
          ? [
              new Style({ stroke: new Stroke({ color: '#ffffff', width: 7 }) }),
              new Style({ fill: new Fill({ color: '#facc1599' }), stroke: new Stroke({ color: '#ca8a04', width: 4 }) }),
            ]
          : new Style({ fill: new Fill({ color: metDekking(customLayer.color, vlakDekking(customLayer.fillOpacity)) }), stroke: new Stroke({ color: customLayer.color, width: 2 }) })
        for (const ref of parcels) {
          const parcel = geometries[ref.id]
          if (!parcel) continue
          const feature = new Feature({
            geometry: format.readGeometry(parcel.geometry, { featureProjection: 'EPSG:3857' }),
            layerType: 'customPoint',
            customPoint: point,
            customLayerId: customLayer.id,
            customLayerName: customLayer.name,
            customLayerColor: customLayer.color,
            permissionParcel: ref,
          })
          feature.setStyle(style)
          source.addFeature(feature)
        }
      }
    }
  }, [layers, geometries, highlight])

  return null
}
