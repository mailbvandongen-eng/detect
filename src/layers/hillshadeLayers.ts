import TileLayer from 'ol/layer/Tile'
import ImageLayer from 'ol/layer/Image'
import LayerGroup from 'ol/layer/Group'
import TileWMS from 'ol/source/TileWMS'
import ImageWMS from 'ol/source/ImageWMS'
import XYZ from 'ol/source/XYZ'
import TileArcGISRest from 'ol/source/TileArcGISRest'
import ImageArcGISRest from 'ol/source/ImageArcGISRest'
import { createVersionedAhnLayer } from './ahnVersions'
import { transformExtent } from 'ol/proj'

// AHN-lagen tonen altijd de nieuwste AHN die er ligt (AHN6 > AHN5 > AHN4),
// zie ahnVersions.ts. De laagnamen (sleutels) blijven 'AHN4 …' zodat opgeslagen
// presets en instellingen blijven werken; in beeld heten ze 'AHN …'.
const AHN_ATTRIBUTION = '© Esri Nederland, AHN (Stuurgroep AHN)'

// Kleur naar hoogte. Eén export-image voor het volledige kaartbeeld: de ArcGIS
// kleur-rasterfunctie rekt anders per tegel af, waardoor zichtbare blokken ontstaan.
function colorRampImage(url: string, version: string) {
  return new ImageLayer({
    properties: { title: `Kleur ${version}` },
    source: new ImageArcGISRest({
      url,
      params: { renderingRule: JSON.stringify({ rasterFunction: 'AHN - Color Ramp D' }) },
      ratio: 1.25,
      crossOrigin: 'anonymous',
      attributions: AHN_ATTRIBUTION
    })
  })
}

// AHN Hoogtekaart Kleur - 50cm, blauw=laag → groen → oranje/bruin=hoog
export function createAHN4ColorElevationLayerOL() {
  return createVersionedAhnLayer(
    { title: 'AHN4 Hoogtekaart Kleur', type: 'arcgis' },
    (url, version) => colorRampImage(url, version),
  )
}

// AHN Hillshade Kleur - kleur + hillshade (multiply) zoals de Esri Hoogteviewer
export function createAHN4ShadedReliefLayerOL() {
  return createVersionedAhnLayer(
    { title: 'AHN4 Hillshade Kleur', type: 'group' },
    (url, version) => {
      const hillshadeLayer = new TileLayer({
        properties: { title: `Hillshade Overlay ${version}` },
        opacity: 0.7,
        source: new TileArcGISRest({
          url,
          params: { renderingRule: JSON.stringify({ rasterFunction: 'AHN - Hillshade' }) },
          crossOrigin: 'anonymous'
        })
      })
      // Canvas blend mode voor multiply effect (3D schaduwwerking)
      hillshadeLayer.on('prerender', (evt) => {
        if (evt.context) (evt.context as CanvasRenderingContext2D).globalCompositeOperation = 'multiply'
      })
      hillshadeLayer.on('postrender', (evt) => {
        if (evt.context) (evt.context as CanvasRenderingContext2D).globalCompositeOperation = 'source-over'
      })
      return new LayerGroup({ layers: [colorRampImage(url, version), hillshadeLayer] })
    },
  )
}

// AHN Hillshade - dynamische hillshade, 50 cm
export function createAHN4HillshadeLayerOL() {
  return createVersionedAhnLayer(
    { title: 'AHN4 Hillshade NL', type: 'arcgis' },
    url => new TileLayer({
      source: new TileArcGISRest({
        url,
        params: { renderingRule: JSON.stringify({ rasterFunction: 'AHN - Hillshade' }) },
        crossOrigin: 'anonymous',
        attributions: AHN_ATTRIBUTION
      })
    }),
    { opacity: 0.7 },
  )
}

// AHN Multi-Hillshade - multidirectioneel, beter voor subtiel reliëf
export function createAHN4MultiHillshadeLayerOL() {
  return createVersionedAhnLayer(
    { title: 'AHN4 Multi-Hillshade NL', type: 'arcgis' },
    url => new ImageLayer({
      source: new ImageArcGISRest({
        url,
        params: { renderingRule: JSON.stringify({ rasterFunction: 'AHN - Hillshade (Multidirectionaal)' }) },
        ratio: 1.25,
        crossOrigin: 'anonymous',
        attributions: AHN_ATTRIBUTION
      })
    }),
    { opacity: 0.7 },
  )
}

// AHN2 (gevlogen 2007–2012): oudere LiDAR om te vergelijken. Reliëf dat sindsdien is
// weggeploegd, geëgaliseerd of afgegraven, is hier soms nog te zien. AHN2_i = maaiveld
// met opgevulde gaten (AHN2_r bevat ook gebouwen en bomen).
export function createAHN2MultiHillshadeLayerOL() {
  return new ImageLayer({
    properties: { title: 'AHN2 Multi-Hillshade (2007–2012)', type: 'arcgis' },
    visible: false,
    opacity: 0.7,
    source: new ImageArcGISRest({
      url: 'https://ahn.arcgisonline.nl/arcgis/rest/services/Hoogtebestand/AHN2_i/ImageServer',
      params: { renderingRule: JSON.stringify({ rasterFunction: 'AHN - Hillshade (Multidirectionaal)' }) },
      ratio: 1.25,
      crossOrigin: 'anonymous',
      attributions: AHN_ATTRIBUTION + ', AHN2'
    })
  })
}

// AHN4 Slope visualization - Shows steepness
export function createAHN4SlopeLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'AHN4 Helling NL', type: 'arcgis' },
    visible: false,
    opacity: 0.6,
    source: new TileArcGISRest({
      url: 'https://ahn.arcgisonline.nl/arcgis/rest/services/Hoogtebestand/AHN4_DTM_5m/ImageServer',
      params: {
        renderingRule: JSON.stringify({
          rasterFunction: 'AHN - Slope'
        })
      },
      crossOrigin: 'anonymous',
      attributions: '© Esri Nederland, AHN'
    })
  })

  return layer
}

// Esri World Hillshade - Global coverage, good base layer
// minZoom 8 prevents "Map data not yet available" at low zoom levels
export function createWorldHillshadeLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'World Hillshade', type: 'overlay' },
    visible: false,
    opacity: 0.6,
    minZoom: 8,  // Voorkomt "Map data not yet available" foutmelding
    source: new XYZ({
      url: 'https://services.arcgisonline.com/arcgis/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
      attributions: '© Esri',
      crossOrigin: 'anonymous',
      maxZoom: 23
    })
  })

  return layer
}

// Brussel: hillshade uit het terreinmodel van de LiDAR-vlucht van 9 oktober 2021 (50 cm),
// CIRB-CIBG / UrbIS, CC0. Alleen het Brussels Gewest; buiten dat gebied geen verzoeken.
export const BRUSSEL_LIDAR_EXTENT_LONLAT = [4.2265, 50.7504, 4.4968, 50.9214]
export function createBrusselHillshadeLayerOL() {
  // Eén beeld per kaartbeeld: in tegels gaf de dienst grijze strepen op de tegelranden.
  return new ImageLayer({
    properties: { title: 'LiDAR Brussel 50cm (hillshade)', type: 'wms' },
    visible: false,
    opacity: 0.7,
    extent: transformExtent(BRUSSEL_LIDAR_EXTENT_LONLAT, 'EPSG:4326', 'EPSG:3857'),
    source: new ImageWMS({
      url: 'https://geoservices-grid.irisnet.be/geoserver/urbisgrid/ows',
      params: { 'LAYERS': 'Hillshade', 'STYLES': '', 'FORMAT': 'image/png' },
      serverType: 'geoserver',
      ratio: 1.25,
      crossOrigin: 'anonymous',
      attributions: '© CIRB-CIBG UrbIS, LiDAR 9 oktober 2021 (CC0)'
    })
  })
}

// Flanders DHMV II - Multidirectional hillshade 25cm resolution
// Extremely detailed! Derived from 8 light directions, 35° sun height
export function createDHMVHillshadeLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'LiDAR Vlaanderen 25cm (hillshade)', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://geo.api.vlaanderen.be/DHMV/wms',
      params: {
        'LAYERS': 'DHMV_II_HILL_25cm',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      serverType: 'geoserver',
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// Flanders DHMV II - Skyview Factor 25cm
// Excellent for detecting archaeological features in flat terrain
export function createDHMVSkyviewLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'LiDAR Vlaanderen 25cm (skyview)', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://geo.api.vlaanderen.be/DHMV/wms',
      params: {
        'LAYERS': 'DHMV_II_SVF_25cm',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      serverType: 'geoserver',
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// Flanders DHMV II - Digital Terrain Model 1m
export function createDHMVDTMLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'DTM Vlaanderen 1m', type: 'wms' },
    visible: false,
    opacity: 0.6,
    source: new TileWMS({
      url: 'https://geo.api.vlaanderen.be/DHMV/wms',
      params: {
        'LAYERS': 'DHMVII_DTM_1m',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      serverType: 'geoserver',
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// NRW Germany - DGM Schummerung (Hillshade) uit DGM1 (1 m)
// Grayscale hillshade with NW light source
export function createNRWHillshadeLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'LiDAR Noordrijn-Westfalen 1m', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://www.wms.nrw.de/geobasis/wms_nw_dgm-schummerung',
      params: {
        'LAYERS': 'nw_dgm-schummerung_pan',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// NRW Germany - DGM Schummerung Color
// Colored hillshade with NW light source
export function createNRWHillshadeColorLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'Hillshade NRW Kleur', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://www.wms.nrw.de/geobasis/wms_nw_dgm-schummerung',
      params: {
        'LAYERS': 'nw_dgm-schummerung_col',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// France IGN - Hillshade from BD Alti (25m resolution)
// Two light sources: NE at 45° elevation + zenith
export function createFranceHillshadeLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'Hillshade Frankrijk', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://data.geopf.fr/wms-r/wms',
      params: {
        'LAYERS': 'ELEVATION.ELEVATIONGRIDCOVERAGE.SHADOW',
        'STYLES': 'estompage_grayscale',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// France IGN - LiDAR HD MNT Hillshade (high resolution!)
// Available for areas with LiDAR HD coverage
export function createFranceLidarHDHillshadeLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'LiDAR HD Frankrijk', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://data.geopf.fr/wms-r/wms',
      params: {
        'LAYERS': 'IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.SHADOW',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// France IGN - RGE Alti High Resolution (1m DEM)
export function createFranceRGEAltiLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'RGE Alti Frankrijk 1m', type: 'wms' },
    visible: false,
    opacity: 0.6,
    source: new TileWMS({
      url: 'https://data.geopf.fr/wms-r/wms',
      params: {
        'LAYERS': 'ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// France IGN - Contour lines
export function createFranceContourLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'Hoogtelijn Frankrijk', type: 'wms' },
    visible: false,
    opacity: 0.8,
    source: new TileWMS({
      url: 'https://data.geopf.fr/wms-r/wms',
      params: {
        'LAYERS': 'ELEVATION.CONTOUR.LINE',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// Wallonia Belgium - Hillshade MNT 2021-2022 (0.5m resolution)
// Derived from LiDAR acquisition 2021-2022
export function createWallonieHillshadeLayerOL() {
  const layer = new TileLayer({
    properties: { title: 'LiDAR Wallonië 50cm', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://geoservices.wallonie.be/arcgis/services/RELIEF/WALLONIE_MNT_2021_2022_HILLSHADE/MapServer/WMSServer',
      params: {
        'LAYERS': '0',
        'STYLES': '',
        'TILED': true,
        'FORMAT': 'image/png'
      },
      crossOrigin: 'anonymous'
    })
  })

  return layer
}

// Beieren - Geländerelief (schuin belicht) uit DGM1 (1 m), Bayerische Vermessungsverwaltung (open data)
export function createBavariaReliefLayerOL() {
  return new TileLayer({
    properties: { title: 'LiDAR Beieren 1m', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://geoservices.bayern.de/od/wms/dgm/v1/relief',
      params: { 'LAYERS': 'by_relief_schraeglicht', 'STYLES': '', 'TILED': true, 'FORMAT': 'image/png' },
      crossOrigin: 'anonymous',
      attributions: '© Bayerische Vermessungsverwaltung'
    })
  })
}

// Heel Duitsland - basemap.de reliëf (BKG). Grover dan de deelstaat-LiDAR,
// maar dekt ook deelstaten zonder eigen open LiDAR-dienst.
export function createGermanyHillshadeLayerOL() {
  return new TileLayer({
    properties: { title: 'Reliëf Duitsland (basemap.de)', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://sgx.geodatenzentrum.de/wms_basemapde_schummerung',
      params: { 'LAYERS': 'de_basemapde_web_raster_hillshade', 'STYLES': '', 'TILED': true, 'FORMAT': 'image/png' },
      crossOrigin: 'anonymous',
      attributions: '© GeoBasis-DE / BKG'
    })
  })
}

// Engeland - Environment Agency LIDAR Composite DTM 1 m, hillshade (Open Government Licence)
export function createEnglandLidarHillshadeLayerOL() {
  return new TileLayer({
    properties: { title: 'LiDAR Engeland 1m', type: 'wms' },
    visible: false,
    opacity: 0.7,
    source: new TileWMS({
      url: 'https://environment.data.gov.uk/spatialdata/lidar-composite-digital-terrain-model-dtm-1m/wms',
      params: { 'LAYERS': 'Lidar_Composite_Hillshade_DTM_1m', 'STYLES': '', 'TILED': true, 'FORMAT': 'image/png' },
      crossOrigin: 'anonymous',
      attributions: '© Environment Agency (Open Government Licence)'
    })
  })
}
