import { useEffect, useRef, useState } from 'react'
import 'ol/ol.css'
import { Tile as TileLayer } from 'ol/layer'
import VectorTileLayer from 'ol/layer/VectorTile'
import WMTSCapabilities from 'ol/format/WMTSCapabilities'
import { OSM, XYZ } from 'ol/source'
import WMTS, { optionsFromCapabilities } from 'ol/source/WMTS'
import { applyStyle } from 'ol-mapbox-style'
import { useMap } from '../../hooks/useMap'
import { useLayerStore, useMapStore, useSettingsStore, useGPSStore } from '../../store'
import { TimeTravelControl } from '../UI/TimeTravelControl'
import { TOPOTIJDREIS_JAREN, TOPOTIJDREIS_STANDAARD, jaarLabel, jaarVan, topotijdreisSource } from '../../layers/topotijdreis'
import { BASE_LAYER_NAMES, IMAGERY_BASE_LAYERS } from '../../config/baseLayers'
import LayerGroup from 'ol/layer/Group'
import TileWMS from 'ol/source/TileWMS'
import { normalizeWaybackCapabilitiesXml } from '../../utils/wmtsCapabilities'
import { readableImageryLabels } from '../../utils/imageryLabelStyle'

const ESRI_WORLD_IMAGERY_URL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
const ESRI_HYBRID_REFERENCE_STYLE_URL = 'https://cdn.arcgis.com/sharing/rest/content/items/30d6b8271e1849cd9c3042060001f425/resources/styles/root.json'
const OPENFREEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty'
const PDOK_WMTS_CAPABILITIES_URL = 'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0?request=GetCapabilities&service=WMTS'
const WAYBACK_WMTS_CAPABILITIES_URL = 'https://wayback.maptiles.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/WMTS/1.0.0/WMTSCapabilities.xml'
const REFERENCE_LINE_WIDTH_SCALE = 0.72

const BASE_LAYERS: string[] = [...BASE_LAYER_NAMES, 'TMK 1850', 'Bonnebladen 1900', 'Topotijdreis']

const FIELD_LABEL_BASE_LAYERS = ['TMK 1850', 'Bonnebladen 1900', 'Topotijdreis']
const IMAGERY_WITH_REFERENCE: string[] = [...IMAGERY_BASE_LAYERS]

type ArchiveStatus = 'loading' | 'ready' | 'error'

interface ArchiveRelease {
  year: number
  identifier: string
  title: string
  date?: string
}

interface ScoredArchiveRelease extends ArchiveRelease {
  score: number
}

interface MapboxStyleLayer {
  id?: string
  type?: string
  source?: string
  paint?: Record<string, unknown>
}

interface MapboxStyleDocument {
  layers?: MapboxStyleLayer[]
}

function scaleReferenceLineWidth(width: unknown): unknown {
  if (typeof width === 'number') return width * REFERENCE_LINE_WIDTH_SCALE
  if (Array.isArray(width)) return ['*', REFERENCE_LINE_WIDTH_SCALE, width]
  if (!width || typeof width !== 'object') return width

  const legacyWidth = { ...width } as Record<string, unknown>
  if (Array.isArray(legacyWidth.stops)) {
    legacyWidth.stops = legacyWidth.stops.map(stop => (
      Array.isArray(stop) && typeof stop[1] === 'number'
        ? [stop[0], stop[1] * REFERENCE_LINE_WIDTH_SCALE]
        : stop
    ))
  }
  if (typeof legacyWidth.default === 'number') {
    legacyWidth.default *= REFERENCE_LINE_WIDTH_SCALE
  }

  return legacyWidth
}

function thinReferenceLineWidths(style: MapboxStyleDocument): MapboxStyleDocument {
  const lineWidthProperties = ['line-width', 'line-gap-width']

  style.layers?.forEach(layer => {
    if (layer.type !== 'line' || !layer.paint) return

    lineWidthProperties.forEach(property => {
      const width = layer.paint?.[property]
      if (width !== undefined) layer.paint![property] = scaleReferenceLineWidth(width)
    })
  })

  return style
}

function capabilityLayers(capabilities: any): any[] {
  return Array.isArray(capabilities?.Contents?.Layer) ? capabilities.Contents.Layer : []
}

function pdokReleasesFromCapabilities(capabilities: any): ArchiveRelease[] {
  const bestByYear = new Map<number, ScoredArchiveRelease>()

  capabilityLayers(capabilities).forEach(layer => {
    const title = String(layer?.Title ?? '')
    if (/Quick/i.test(title)) return

    const match = title.match(/Luchtfoto\s+(\d{4})\s+Ortho\s+(.+?)\s+RGB/i)
    if (!match) return

    const year = Number(match[1])
    const identifier = String(layer?.Identifier ?? '')
    if (!identifier || year < 2016) return

    const resolutionText = match[2]
    const score = /(5\s*(en|\/)\s*8|8cm|5cm)/i.test(resolutionText) ? 2 : /25cm/i.test(resolutionText) ? 1 : 0
    const existing = bestByYear.get(year)

    if (!existing || score > existing.score) {
      bestByYear.set(year, { year, identifier, title, score })
    }
  })

  return Array.from(bestByYear.values())
    .sort((a, b) => a.year - b.year)
    .map(release => ({ year: release.year, identifier: release.identifier, title: release.title }))
}

function waybackReleasesFromCapabilities(capabilities: any): ArchiveRelease[] {
  const latestByYear = new Map<number, ArchiveRelease>()

  capabilityLayers(capabilities).forEach(layer => {
    const title = String(layer?.Title ?? '')
    const match = title.match(/Wayback\s+(\d{4}-\d{2}-\d{2})/i)
    if (!match) return

    const date = match[1]
    const year = Number(date.slice(0, 4))
    const identifier = String(layer?.Identifier ?? '')
    if (!identifier || year < 2014) return

    const existing = latestByYear.get(year)
    if (!existing?.date || date > existing.date) {
      latestByYear.set(year, { year, identifier, title, date })
    }
  })

  return Array.from(latestByYear.values()).sort((a, b) => a.year - b.year)
}

function createWmtsSource(capabilities: any, release: ArchiveRelease, attribution: string): WMTS | null {
  try {
    const options = optionsFromCapabilities(capabilities, {
      layer: release.identifier,
      projection: 'EPSG:3857'
    })

    if (!options) return null

    return new WMTS({
      ...options,
      attributions: attribution,
      crossOrigin: 'anonymous'
    })
  } catch (error) {
    console.error(`WMTS-bron kon niet worden gemaakt voor ${release.title}`, error)
    return null
  }
}

function openFreeMapReferenceLayerIds(style: MapboxStyleDocument): string[] {
  const layers = Array.isArray(style.layers) ? style.layers : []
  const sourceId = layers.find(layer => layer.type === 'symbol' && typeof layer.source === 'string')?.source
    ?? layers.find(layer => layer.type === 'line' && typeof layer.source === 'string')?.source

  if (!sourceId) return []

  return layers
    .filter(layer => layer.source === sourceId && typeof layer.id === 'string')
    .filter(layer => {
      const id = String(layer.id).toLowerCase()

      if (layer.type === 'symbol') {
        return !/(poi|housenumber|building|airport|aeroway)/.test(id)
      }

      if (layer.type === 'line') {
        return /(road|street|highway|motor|trunk|path|rail|boundary|water|river|stream|canal|ferry)/.test(id)
      }

      return false
    })
    .map(layer => String(layer.id))
}

function shouldShowRichReference(): boolean {
  const visible = useLayerStore.getState().visible
  return IMAGERY_WITH_REFERENCE.some(layerName => Boolean(visible[layerName]))
}

export function MapContainer() {
  const containerRef = useRef<HTMLDivElement>(null)
  const initialBgApplied = useRef(false)
  const pdokLayerRef = useRef<TileLayer | null>(null)
  const worldArchiveLayerRef = useRef<TileLayer | null>(null)
  const topotijdreisLayerRef = useRef<TileLayer | null>(null)
  const [topoJaar, setTopoJaar] = useState(TOPOTIJDREIS_STANDAARD)
  const pdokCapabilitiesRef = useRef<any>(null)
  const waybackCapabilitiesRef = useRef<any>(null)

  const [pdokReleases, setPdokReleases] = useState<ArchiveRelease[]>([])
  const [pdokYear, setPdokYear] = useState(2026)
  const [pdokStatus, setPdokStatus] = useState<ArchiveStatus>('loading')
  const [worldReleases, setWorldReleases] = useState<ArchiveRelease[]>([])
  const [worldYear, setWorldYear] = useState(2026)
  const [worldStatus, setWorldStatus] = useState<ArchiveStatus>('loading')

  useMap({ target: 'map' })
  const map = useMapStore(state => state.map)
  const registerLayer = useLayerStore(state => state.registerLayer)
  const setLayerVisibility = useLayerStore(state => state.setLayerVisibility)
  const visibleLayers = useLayerStore(state => state.visible)
  const fieldModeEnabled = useSettingsStore(state => state.fieldModeEnabled)
  const fieldModeOfflineLabels = useSettingsStore(state => state.fieldModeOfflineLabels)

  useEffect(() => {
    if (!map) {
      console.warn('Map not initialized yet')
      return
    }

    console.log('Initializing map layers...')

    const osmLayer = new TileLayer({
      properties: { title: 'OpenStreetMap', type: 'base' },
      visible: false,
      source: new OSM()
    })

    const lightGrayLayer = new TileLayer({
      properties: { title: 'Esri (licht)', type: 'base' },
      visible: true,
      source: new XYZ({
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        attributions: '© Esri, HERE, Garmin, OpenStreetMap contributors en de GIS-community',
        crossOrigin: 'anonymous',
        maxZoom: 16
      })
    })

    const satelliteLayer = new TileLayer({
      properties: { title: 'Luchtfoto', type: 'base' },
      visible: false,
      source: new XYZ({
        url: 'https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg',
        attributions: '© Kadaster / PDOK Luchtfoto',
        // PDOK heeft tegels tot zoom 21 (8 cm); de kaart mag ook tot 21 (2.55.0).
        maxZoom: 21,
        crossOrigin: 'anonymous'
      })
    })
    pdokLayerRef.current = satelliteLayer

    const worldSatelliteLayer = new TileLayer({
      properties: { title: 'Satelliet (wereld)', type: 'base' },
      visible: false,
      source: new XYZ({
        url: ESRI_WORLD_IMAGERY_URL,
        attributions: '© Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
        crossOrigin: 'anonymous'
      })
    })
    worldArchiveLayerRef.current = worldSatelliteLayer

    const hybridWorldLayer = new TileLayer({
      properties: { title: 'Hybride (wereld)', type: 'base' },
      visible: false,
      source: new XYZ({
        url: ESRI_WORLD_IMAGERY_URL,
        attributions: '© Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
        crossOrigin: 'anonymous'
      })
    })

    const labelsLayer = new TileLayer({
      properties: { title: 'Labels Overlay', type: 'overlay' },
      visible: false,
      source: new XYZ({
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        attributions: '© Esri, HERE, Garmin, OpenStreetMap contributors en de GIS-community',
        crossOrigin: 'anonymous',
        maxZoom: 16
      }),
      zIndex: 100
    })

    const hybridReferenceLayer = new VectorTileLayer({
      properties: { title: 'Hybrid Reference Overlay', type: 'overlay' },
      visible: false,
      declutter: true,
      // Onder alle puntlagen, maar boven de basiskaart en rasteranalyses.
      zIndex: 17
    })

    const syncHybridReferenceVisibility = () => {
      hybridReferenceLayer.setVisible(shouldShowRichReference())
    }

    void (async () => {
      try {
        const response = await fetch(OPENFREEMAP_STYLE_URL)
        if (!response.ok) throw new Error(`OpenFreeMap style HTTP ${response.status}`)

        const style = readableImageryLabels(thinReferenceLineWidths(await response.json() as MapboxStyleDocument))
        const referenceLayerIds = openFreeMapReferenceLayerIds(style)
        if (referenceLayerIds.length === 0) throw new Error('Geen bruikbare referentielagen in OpenFreeMap style')

        await applyStyle(hybridReferenceLayer, style, referenceLayerIds, OPENFREEMAP_STYLE_URL)
        hybridReferenceLayer.getSource()?.setAttributions('OpenFreeMap © OpenMapTiles · Data from OpenStreetMap')
        syncHybridReferenceVisibility()
        console.log(`OpenFreeMap reference loaded (${referenceLayerIds.length} style layers)`)
      } catch (openFreeMapError) {
        console.warn('OpenFreeMap reference niet beschikbaar, Esri fallback wordt gebruikt', openFreeMapError)
        try {
          const response = await fetch(ESRI_HYBRID_REFERENCE_STYLE_URL)
          if (!response.ok) throw new Error(`Esri reference style HTTP ${response.status}`)

          const style = readableImageryLabels(thinReferenceLineWidths(await response.json() as MapboxStyleDocument))
          await applyStyle(hybridReferenceLayer, style, undefined, ESRI_HYBRID_REFERENCE_STYLE_URL)
          syncHybridReferenceVisibility()
        } catch (esriError) {
          hybridReferenceLayer.setVisible(false)
          console.error('Ook Esri Hybrid Reference kon niet worden geladen', esriError)
        }
      }
    })()

    const tmk1850Layer = new TileLayer({
      properties: { title: 'TMK 1850', type: 'base' },
      visible: false,
      // Topotijdreis: zelfde TMK, maar tot 1:6.000 in te zoomen (map5 stopte bij zoom 14).
      source: topotijdreisSource('1850')
    })

    const bonne1900Layer = new TileLayer({
      properties: { title: 'Bonnebladen 1900', type: 'base' },
      visible: false,
      source: topotijdreisSource('1900')
    })

    // Topotijdreis: alle jaren 1815–2015, jaar via de jaarschuif.
    const topotijdreisLayer = new TileLayer({
      properties: { title: 'Topotijdreis', type: 'base' },
      visible: false,
      source: topotijdreisSource(TOPOTIJDREIS_STANDAARD)
    })
    topotijdreisLayerRef.current = topotijdreisLayer

    // Luchtfoto België: nieuwste opnamen van Vlaanderen (Digitaal Vlaanderen)
    // en Wallonië (SPW), met de wereldsatelliet eronder buiten België.
    const belgiumAerialLayer = new LayerGroup({
      properties: { title: 'Luchtfoto (BE)', type: 'base' },
      visible: false,
      layers: [
        new TileLayer({
          source: new XYZ({ url: ESRI_WORLD_IMAGERY_URL, attributions: '© Esri, Maxar, Earthstar Geographics', maxZoom: 19, crossOrigin: 'anonymous' })
        }),
        new TileLayer({
          source: new TileWMS({
            url: 'https://geo.api.vlaanderen.be/OMWRGBMRVL/wms',
            params: { LAYERS: 'Ortho', TILED: true, FORMAT: 'image/jpeg' },
            crossOrigin: 'anonymous',
            attributions: '© Digitaal Vlaanderen — orthofoto meest recent'
          })
        }),
        new TileLayer({
          source: new TileWMS({
            url: 'https://geoservices.wallonie.be/arcgis/services/IMAGERIE/ORTHO_LAST/MapServer/WMSServer',
            params: { LAYERS: '0', TILED: true, FORMAT: 'image/png', TRANSPARENT: true },
            crossOrigin: 'anonymous',
            attributions: '© SPW — orthophoto la plus récente'
          })
        })
      ]
    })

    map.addLayer(osmLayer)
    map.addLayer(lightGrayLayer)
    map.addLayer(satelliteLayer)
    map.addLayer(worldSatelliteLayer)
    map.addLayer(hybridWorldLayer)
    map.addLayer(belgiumAerialLayer)
    map.addLayer(labelsLayer)
    map.addLayer(hybridReferenceLayer)
    map.addLayer(tmk1850Layer)
    map.addLayer(topotijdreisLayer)
    map.addLayer(bonne1900Layer)

    registerLayer('OpenStreetMap', osmLayer)
    registerLayer('Esri (licht)', lightGrayLayer)
    registerLayer('Luchtfoto', satelliteLayer)
    registerLayer('Satelliet (wereld)', worldSatelliteLayer)
    registerLayer('Hybride (wereld)', hybridWorldLayer)
    registerLayer('Luchtfoto (BE)', belgiumAerialLayer as any)
    registerLayer('Labels Overlay', labelsLayer)
    registerLayer('Hybrid Reference Overlay', hybridReferenceLayer)
    registerLayer('TMK 1850', tmk1850Layer)
    registerLayer('Topotijdreis', topotijdreisLayer)
    registerLayer('Bonnebladen 1900', bonne1900Layer)

    map.updateSize()

    return () => {
      pdokLayerRef.current = null
      worldArchiveLayerRef.current = null
    }
  }, [map, registerLayer])

  useEffect(() => {
    if (!map) return
    let cancelled = false
    setPdokStatus('loading')

    void fetch(PDOK_WMTS_CAPABILITIES_URL)
      .then(response => {
        if (!response.ok) throw new Error(`PDOK WMTS HTTP ${response.status}`)
        return response.text()
      })
      .then(text => {
        if (cancelled) return
        const capabilities = new WMTSCapabilities().read(text)
        const releases = pdokReleasesFromCapabilities(capabilities)
        if (releases.length === 0) throw new Error('Geen PDOK luchtfotojaargangen gevonden')

        pdokCapabilitiesRef.current = capabilities
        setPdokReleases(releases)
        setPdokYear(releases[releases.length - 1].year)
        setPdokStatus('ready')
      })
      .catch(error => {
        if (cancelled) return
        console.error('PDOK luchtfoto-archief kon niet worden geladen', error)
        setPdokStatus('error')
      })

    return () => { cancelled = true }
  }, [map])

  useEffect(() => {
    const capabilities = pdokCapabilitiesRef.current
    const layer = pdokLayerRef.current
    const release = pdokReleases.find(item => item.year === pdokYear)
    if (!capabilities || !layer || !release) return

    const source = createWmtsSource(capabilities, release, '© Kadaster / PDOK Luchtfoto')
    if (source) layer.setSource(source)
  }, [pdokReleases, pdokYear])

  useEffect(() => {
    if (!map) return
    let cancelled = false
    setWorldStatus('loading')

    void fetch(WAYBACK_WMTS_CAPABILITIES_URL)
      .then(response => {
        if (!response.ok) throw new Error(`Esri Wayback WMTS HTTP ${response.status}`)
        return response.text()
      })
      .then(text => {
        if (cancelled) return
        const capabilities = new WMTSCapabilities().read(normalizeWaybackCapabilitiesXml(text))
        const releases = waybackReleasesFromCapabilities(capabilities)
        if (releases.length === 0) throw new Error('Geen Esri Wayback-jaargangen gevonden')

        waybackCapabilitiesRef.current = capabilities
        setWorldReleases(releases)
        setWorldYear(releases[releases.length - 1].year)
        setWorldStatus('ready')
      })
      .catch(error => {
        if (cancelled) return
        console.error('Esri Wayback-archief kon niet worden geladen', error)
        setWorldStatus('error')
      })

    return () => { cancelled = true }
  }, [map])

  useEffect(() => {
    const capabilities = waybackCapabilitiesRef.current
    const layer = worldArchiveLayerRef.current
    const release = worldReleases.find(item => item.year === worldYear)
    if (!capabilities || !layer || !release) return

    const source = createWmtsSource(capabilities, release, '© Esri World Imagery Wayback')
    if (source) layer.setSource(source)
  }, [worldReleases, worldYear])

  // Topotijdreis: ander jaar = andere tegeldienst.
  useEffect(() => {
    topotijdreisLayerRef.current?.setSource(topotijdreisSource(topoJaar))
  }, [topoJaar])

  useEffect(() => {
    if (!map || initialBgApplied.current) return

    const timer = setTimeout(() => {
      // Schone lei (Bob, 19-12-2026): altijd de lichte kaart bij het opstarten.
      const bgToApply = 'Esri (licht)'

      BASE_LAYERS.forEach(layer => {
        setLayerVisibility(layer, false)
      })

      if (BASE_LAYERS.includes(bgToApply)) {
        setLayerVisibility(bgToApply, true)
      } else {
        setLayerVisibility('Esri (licht)', true)
      }

      initialBgApplied.current = true
      console.log(`Default background: ${bgToApply}`)
    }, 100)

    return () => clearTimeout(timer)
  }, [map, setLayerVisibility])

  const activeBaseLayer = BASE_LAYERS.find(layerName => visibleLayers[layerName]) ?? 'Esri (licht)'
  const labelsShouldBeVisible = activeBaseLayer === 'Esri (licht)'
    || (fieldModeEnabled && fieldModeOfflineLabels && FIELD_LABEL_BASE_LAYERS.includes(activeBaseLayer))
  const richReferenceShouldBeVisible = IMAGERY_WITH_REFERENCE.includes(activeBaseLayer)

  useEffect(() => {
    if (!map) return
    setLayerVisibility('Labels Overlay', labelsShouldBeVisible)
  }, [labelsShouldBeVisible, map, setLayerVisibility])

  useEffect(() => {
    if (!map) return
    setLayerVisibility('Hybrid Reference Overlay', richReferenceShouldBeVisible)
  }, [richReferenceShouldBeVisible, map, setLayerVisibility])

  const gpsAutoStart = useSettingsStore(state => state.gpsAutoStart)
  const startTracking = useGPSStore(state => state.startTracking)
  const gpsStarted = useRef(false)

  useEffect(() => {
    if (!map || gpsStarted.current) return

    if (gpsAutoStart) {
      const timer = setTimeout(() => {
        startTracking()
        gpsStarted.current = true
        console.log('GPS autostart enabled - tracking started')
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [map, gpsAutoStart, startTracking])

  const selectedPdokIndex = Math.max(0, pdokReleases.findIndex(release => release.year === pdokYear))
  const selectedWorldIndex = Math.max(0, worldReleases.findIndex(release => release.year === worldYear))
  // Topotijdreis ligt als historische kaart óver de basiskaart (zoals TMK 1850).
  const isTopo = !!visibleLayers['Topotijdreis']
  const timeTravelVisible = activeBaseLayer === 'Luchtfoto' || activeBaseLayer === 'Satelliet (wereld)' || isTopo
  const timeTravelYear = isTopo ? jaarLabel(topoJaar) : activeBaseLayer === 'Luchtfoto'
    ? pdokStatus === 'ready' ? String(pdokYear) : 'actueel'
    : worldStatus === 'ready' ? String(worldYear) : 'actueel'
  const timeTravelName = isTopo ? 'Topotijdreis' : activeBaseLayer === 'Luchtfoto' ? 'Luchtfoto NL' : 'Satelliet wereld'

  return (
    <div className="detect-map-viewport">
      <div
        id="map"
        ref={containerRef}
      />

      <TimeTravelControl
        visible={timeTravelVisible}
        name={timeTravelName}
        years={isTopo ? TOPOTIJDREIS_JAREN.map(jaarVan) : (activeBaseLayer === 'Luchtfoto' ? pdokReleases : worldReleases).map(release => release.year)}
        selectedIndex={isTopo ? Math.max(0, TOPOTIJDREIS_JAREN.indexOf(topoJaar)) : activeBaseLayer === 'Luchtfoto' ? selectedPdokIndex : selectedWorldIndex}
        year={timeTravelYear}
        status={isTopo ? 'ready' : activeBaseLayer === 'Luchtfoto' ? pdokStatus : worldStatus}
        onSelect={index => {
          if (isTopo) {
            const id = TOPOTIJDREIS_JAREN[index]
            if (id) setTopoJaar(id)
          } else if (activeBaseLayer === 'Luchtfoto') {
            const release = pdokReleases[index]
            if (release) setPdokYear(release.year)
          } else {
            const release = worldReleases[index]
            if (release) setWorldYear(release.year)
          }
        }}
      />
    </div>
  )
}
