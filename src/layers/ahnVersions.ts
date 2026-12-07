/**
 * Altijd de nieuwste AHN: elke AHN-laag is een stapel AHN4 (onder), AHN5 en
 * AHN6 (boven). Per kaartbeeld staat alleen aan wat nodig is: de nieuwste
 * versie die er ligt, en een oudere alleen waar de nieuwe nog een gat laat.
 * Dekking per 1 km-vak in public/data/ahn-dekking.json
 * (scripts/build-ahn-coverage.mjs).
 */
import LayerGroup from 'ol/layer/Group'
import type BaseLayer from 'ol/layer/Base'
import { transformExtent } from 'ol/proj'
import { register } from 'ol/proj/proj4'
import proj4 from 'proj4'
import { useMapStore } from '../store/mapStore'
import { AHN_VERSIONS, loadAhnCoverage, pickAhnVersions, type AhnCoverage, type AhnVersionId } from '../utils/ahnCoverage'

export { AHN_VERSIONS, coverageAt, loadAhnCoverage, pickAhnVersions } from '../utils/ahnCoverage'

if (!proj4.defs('EPSG:28992')) {
  proj4.defs('EPSG:28992', '+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs')
}
register(proj4)

/**
 * Maakt een AHN-laag die per kaartbeeld de nieuwste versie toont.
 * makeVersion maakt de laag voor één versie (zelfde weergave, andere bron).
 */
export function createVersionedAhnLayer(
  properties: Record<string, unknown>,
  makeVersion: (url: string, version: AhnVersionId) => BaseLayer,
  options: { opacity?: number } = {},
) {
  // Onderaan AHN4, bovenaan AHN6: de nieuwste ligt altijd bovenop.
  const versions = [...AHN_VERSIONS].reverse().map(({ id, url }) => {
    const layer = makeVersion(url, id)
    layer.set('ahnVersion', id)
    // Pas tonen als de dekking bekend is (klein lokaal bestand): zo wordt nooit
    // een versie opgehaald die toch verborgen raakt.
    layer.setVisible(false)
    return layer
  })
  const group = new LayerGroup({ properties, visible: false, opacity: options.opacity ?? 1, layers: versions })

  let coverage: AhnCoverage | null = null
  const sync = () => {
    const map = useMapStore.getState().map
    if (!map || !coverage || !group.getVisible()) return
    const size = map.getSize()
    if (!size) return
    const extent = map.getView().calculateExtent(size)
    const rd = transformExtent(extent, map.getView().getProjection(), 'EPSG:28992')
    const wanted = new Set(pickAhnVersions(coverage, rd))
    versions.forEach(layer => layer.setVisible(wanted.has(layer.get('ahnVersion'))))
  }

  let attachedTo: unknown = null
  const attach = () => {
    const map = useMapStore.getState().map
    if (!map || attachedTo === map) return
    attachedTo = map
    map.on('moveend', sync)
    sync()
  }
  attach()
  useMapStore.subscribe(attach)
  group.on('change:visible', () => {
    attach()
    sync()
  })
  void loadAhnCoverage().then(result => {
    coverage = result
    // Zonder dekkingskaart: AHN4, die ligt overal.
    if (!result) versions.forEach(layer => layer.setVisible(layer.get('ahnVersion') === 'AHN4'))
    sync()
  })
  return group
}
