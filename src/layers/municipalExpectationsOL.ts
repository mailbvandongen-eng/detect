/**
 * Gemeentelijke archeologische verwachtingskaarten.
 *
 * Elke gemeente met een open verwachtingskaart staat als eigen kopie in
 * public/data/gemeentelijke-verwachtingen/ (bijwerken met
 * scripts/build-municipal-expectations.mjs). Grote kaarten zijn in vakken
 * geknipt; de laag laadt alleen de vakken die in beeld komen.
 */
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import GeoJSON from 'ol/format/GeoJSON'
import { bbox as bboxStrategy } from 'ol/loadingstrategy'
import { transformExtent } from 'ol/proj'
import { Fill, Stroke, Style } from 'ol/style'
import { version } from '../../package.json'
import { EXPECTATION_CLASSES, type MunicipalSourceInfo } from '../utils/municipalExpectation'

export const MUNICIPAL_EXPECTATIONS_LAYER = 'Gemeentelijke verwachtingen'
const DATA_URL = './data/gemeentelijke-verwachtingen/'

interface IndexFile { file: string; bbox: [number, number, number, number] }
type IndexEntry = MunicipalSourceInfo & { bestanden: IndexFile[] }

function hexToRgba(hex: string, alpha: number) {
  const value = parseInt(hex.slice(1), 16)
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`
}

const STYLES: Record<string, Style> = Object.fromEntries(EXPECTATION_CLASSES.map(({ key, color }) => [
  key,
  new Style({
    fill: new Fill({ color: hexToRgba(color, key === 'geen' ? 0.15 : 0.4) }),
    stroke: key === 'geen' ? undefined : new Stroke({ color: hexToRgba(color, 0.9), width: 1 }),
  }),
]))

export function intersects(a: number[], b: number[]) {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]
}

/** Welke bestanden nog geladen moeten worden voor dit kaartbeeld (lon/lat). */
export function filesForExtent(index: IndexEntry[], lonLatExtent: number[], loaded: Set<string>) {
  const result: Array<{ source: IndexEntry; file: string }> = []
  for (const source of index) {
    if (!intersects(source.bbox, lonLatExtent)) continue
    for (const part of source.bestanden) {
      if (!loaded.has(part.file) && intersects(part.bbox, lonLatExtent)) result.push({ source, file: part.file })
    }
  }
  return result
}

export function createMunicipalExpectationsLayerOL() {
  const format = new GeoJSON()
  const loaded = new Set<string>()
  let indexPromise: Promise<IndexEntry[]> | null = null
  const loadIndex = () => {
    indexPromise ??= fetch(`${DATA_URL}index.json?v=${version}`)
      .then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<IndexEntry[]>
      })
      .catch(error => {
        indexPromise = null
        throw error
      })
    return indexPromise
  }

  const source: VectorSource = new VectorSource({
    strategy: bboxStrategy,
    loader: async (extent, _resolution, projection, success, failure) => {
      try {
        const index = await loadIndex()
        const lonLatExtent = transformExtent(extent, projection, 'EPSG:4326')
        const todo = filesForExtent(index, lonLatExtent, loaded)
        todo.forEach(({ file }) => loaded.add(file))
        const added = await Promise.all(todo.map(async ({ source: info, file }) => {
          try {
            const response = await fetch(`${DATA_URL}${file}?v=${version}`)
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            const data = await response.json()
            const texts: string[] = data.teksten ?? []
            const features = format.readFeatures(data, { featureProjection: projection })
            const { bestanden: _files, ...meta } = info
            features.forEach(feature => {
              const props = feature.getProperties()
              feature.setProperties({
                gv: true,
                t: texts[props.t] ?? '',
                x: texts[props.x] ?? '',
                r: texts[props.r] ?? '',
                gvSource: meta,
              }, true)
            })
            return features
          } catch (error) {
            loaded.delete(file)
            console.warn(`Gemeentelijke verwachtingen: ${file} niet geladen`, error)
            return []
          }
        }))
        const features = added.flat()
        source.addFeatures(features)
        success?.(features)
      } catch (error) {
        console.warn('Gemeentelijke verwachtingen: index niet geladen', error)
        source.removeLoadedExtent(extent)
        failure?.()
      }
    },
  })

  return new VectorLayer({
    properties: { title: MUNICIPAL_EXPECTATIONS_LAYER, type: 'overlay' },
    source,
    visible: false,
    // Uitgezoomd zou de hele set (17 MB) laden; de kaarten zijn per gemeente.
    minZoom: 10,
    style: feature => STYLES[String(feature.get('k'))] ?? STYLES.overig,
  })
}
