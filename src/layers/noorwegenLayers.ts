/**
 * Noorwegen (Bob, 22-12-2026, eerst voor Telemark; de diensten dekken heel Noorwegen).
 * - Kulturminner: Riksantikvaren (Askeladden, open deel), WMS kart.ra.no, NLOD.
 *   Lokaliteter en hun iconen: monumenten, gebouwen en vindplaatsen van losse vondsten (Funnsted).
 * - Beschermingszones (sikringssoner) rond beschermde monumenten.
 * - Løsmasser: NGU, de grondsoort in de bovenste meters (morene, zeeklei, rivierzand, veen ...), NLOD.
 * - Topografische kaart: Kartverket (gratis tegels, webmercator).
 * - LiDAR (Kartverket, nationaal detailhoogtemodel): hillshade (WMS, UTM-zone 32: Zuid- en West-Noorwegen, met Telemark)
 *   en lokaal reliëf (hoydedata.no, ImageServer), dat kleine hoogteverschillen zoals grafheuvels laat zien.
 */
import TileLayer from 'ol/layer/Tile'
import TileWMS from 'ol/source/TileWMS'
import XYZ from 'ol/source/XYZ'
import ImageLayer from 'ol/layer/Image'
import ImageArcGISRest from 'ol/source/ImageArcGISRest'
import { transformExtent } from 'ol/proj'

export const RA_WMS = 'https://kart.ra.no/wms/kulturminner2'
export const NGU_LOSMASSER_WMS = 'https://geo.ngu.no/mapserver/LosmasserWMS2'

/** Ruwe begrenzing van Noorwegen (vasteland), lon/lat. */
const NORGE = [4.0, 57.8, 31.5, 71.5]
const norgeExtent = () => transformExtent(NORGE, 'EPSG:4326', 'EPSG:3857')

export const NOORWEGEN_LAGEN = ['Kulturminner NO', 'Beschermingszones NO', 'Løsmasser NO', 'Topokaart NO', 'LiDAR NO (hillshade)', 'LiDAR NO (lokaal reliëf)'] as const

function wmsLaag(title: string, url: string, layers: string, opacity: number, attributions: string, zIndex: number) {
  return new TileLayer({
    properties: { title, type: 'wms' },
    visible: false,
    opacity,
    zIndex,
    extent: norgeExtent(),
    source: new TileWMS({
      url,
      params: { LAYERS: layers, STYLES: '', FORMAT: 'image/png', TRANSPARENT: true, TILED: true },
      serverType: 'mapserver',
      crossOrigin: 'anonymous',
      attributions,
    }),
  })
}

export function createKulturminnerNOLayerOL() {
  return wmsLaag('Kulturminner NO', RA_WMS, 'Lokaliteter,Lokalitetsikoner', 1, '© Riksantikvaren, Kulturminnesøk (NLOD)', 27)
}

export function createSikringssonerNOLayerOL() {
  return wmsLaag('Beschermingszones NO', RA_WMS, 'Sikringssoner', 0.6, '© Riksantikvaren (NLOD)', 26)
}

export function createLosmasserNOLayerOL() {
  return wmsLaag('Løsmasser NO', NGU_LOSMASSER_WMS, 'Losmasse_flate,Losmasseflate_detaljkart_full', 0.6, '© NGU, Løsmasser (NLOD)', 21)
}

export function createTopoNOLayerOL() {
  return new TileLayer({
    properties: { title: 'Topokaart NO', type: 'wms' },
    visible: false,
    opacity: 1,
    zIndex: 5,
    extent: norgeExtent(),
    source: new XYZ({
      url: 'https://cache.kartverket.no/v1/wmts/1.0.0/topo/default/webmercator/{z}/{y}/{x}.png',
      maxZoom: 18,
      crossOrigin: 'anonymous',
      attributions: '© Kartverket (CC BY 4.0)',
    }),
  })
}

export function createLidarHillshadeNOLayerOL() {
  return wmsLaag('LiDAR NO (hillshade)', 'https://wms.geonorge.no/skwms1/wms.hoyde-dtm-nhm-25832', 'NHM_DTM_25832:skyggerelieff', 0.7, '© Kartverket, Nasjonal detaljert høydemodell (CC BY 4.0)', 15)
}

export function createLidarLokaalNOLayerOL() {
  return new ImageLayer({
    properties: { title: 'LiDAR NO (lokaal reliëf)', type: 'wms' },
    visible: false,
    opacity: 0.7,
    zIndex: 15,
    extent: norgeExtent(),
    source: new ImageArcGISRest({
      url: 'https://hoydedata.no/arcgis/rest/services/DTM_lokalhoyde_graatone/ImageServer',
      ratio: 1.2,
      crossOrigin: 'anonymous',
      attributions: '© Kartverket, høydedata.no (CC BY 4.0)',
    }),
  })
}
