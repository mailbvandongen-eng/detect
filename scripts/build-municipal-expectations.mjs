// Haalt de open gemeentelijke archeologische verwachtingskaarten op en zet ze
// als lichte GeoJSON-kopie in public/data/gemeentelijke-verwachtingen/.
// Draaien: node scripts/build-municipal-expectations.mjs [bron-id ...]
// Valt een bron weg, dan blijft de vorige kopie staan (vangnet).
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, unlinkSync } from 'node:fs'
import ts from 'typescript'
import proj4 from 'proj4'

const OUT = 'public/data/gemeentelijke-verwachtingen'
const SIMPLIFY_METERS = 1.5
const DECIMALS = 6
// Grote kaarten in vakken knippen, zodat de telefoon alleen laadt wat in beeld is.
const SPLIT_ABOVE_BYTES = 400_000
const CELL_LON = 0.04
const CELL_LAT = 0.025

const util = await import('data:text/javascript,' + encodeURIComponent(ts.transpileModule(
  readFileSync('src/utils/municipalExpectation.ts', 'utf8'),
  { compilerOptions: { module: ts.ModuleKind.ES2020, target: ts.ScriptTarget.ES2020 } },
).outputText))
const { classifyExpectation } = util

proj4.defs('EPSG:28992', '+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs')
const toRd = proj4('EPSG:4326', 'EPSG:28992')
const toWgs = proj4('EPSG:28992', 'EPSG:4326')

const ZEELAND = 'https://opengeodata.zeeland.nl/geoserver/Archeologie/wfs?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&typeNames=Archeologie:'
const arcgis = base => `${base}/query?where=1%3D1&outFields=*&f=geojson&outSR=4326`
const clean = v => (v === null || v === undefined ? '' : String(v).trim())

const SOURCES = [
  {
    id: 'walcheren', gemeente: 'Walcheren (Middelburg, Vlissingen, Veere)', crs: 'rd',
    titel: 'Archeologische beleidsadvieskaart Walcherse gemeenten', bron: 'Provincie Zeeland', licentie: 'CC0',
    url: 'https://www.nationaalgeoregister.nl/geonetwork/srv/dut/catalog.search#/search?any=geocmd_vrwwalvlk',
    fetch: [ZEELAND + 'geocmd_vrwwalvlk'],
    map: p => ({ t: clean(p.omschrijving) }),
  },
  {
    id: 'hulst', gemeente: 'Hulst', crs: 'rd',
    titel: 'Archeologische beleidsadvieskaart gemeente Hulst', bron: 'Provincie Zeeland', licentie: 'licentie niet vermeld',
    url: 'https://www.nationaalgeoregister.nl/geonetwork/srv/dut/catalog.search#/search?any=geocmd_vrwhulvlk',
    fetch: [ZEELAND + 'geocmd_vrwhulvlk'],
    map: p => ({ t: clean(p.omschrijving) }),
  },
  {
    id: 'hulst-stad', gemeente: 'Hulst (stad)', crs: 'rd',
    titel: 'Archeologische beleidsadvieskaart stad Hulst', bron: 'Provincie Zeeland', licentie: 'licentie niet vermeld',
    url: 'https://www.nationaalgeoregister.nl/geonetwork/srv/dut/catalog.search#/search?any=geocmd_bldkrthlsvlk',
    fetch: [ZEELAND + 'geocmd_bldkrthlsvlk'],
    map: p => ({ t: clean(p.verwachting) }),
  },
  {
    id: 'sluis', gemeente: 'Sluis', crs: 'rd',
    titel: 'Archeologische beleidsadvieskaart gemeente Sluis', bron: 'Provincie Zeeland', licentie: 'licentie niet vermeld',
    url: 'https://www.nationaalgeoregister.nl/geonetwork/srv/dut/catalog.search#/search?any=geocmd_vrwslsvlk',
    fetch: [ZEELAND + 'geocmd_vrwslsvlk'],
    map: p => ({ t: clean(p.omschrijving) }),
  },
  {
    id: 'schouwen-duiveland', gemeente: 'Schouwen-Duiveland', crs: 'rd',
    titel: 'Archeologische beleidsadvieskaart Schouwen-Duiveland', bron: 'Provincie Zeeland', licentie: 'publiek domein',
    url: 'https://www.nationaalgeoregister.nl/geonetwork/srv/dut/catalog.search#/search?any=geocmd_vrwsdlvlk',
    fetch: [ZEELAND + 'geocmd_vrwsdlvlk'],
    map: p => ({ t: clean(p.waarde) }),
  },
  {
    id: 'eindhoven', gemeente: 'Eindhoven', crs: 'wgs',
    titel: 'Archeologische verwachtingen- en waardenkaart 2022', bron: 'Gemeente Eindhoven', licentie: 'publiek domein',
    url: 'https://data.eindhoven.nl/explore/dataset/archeologische-waardenkaart/',
    fetch: ['https://data.eindhoven.nl/api/v2/catalog/datasets/archeologische-waardenkaart/exports/geojson'],
    map: p => ({ t: clean(p.waarde_verwachting), r: clean(p.onderzoeksplicht) }),
  },
  {
    id: 'ede', gemeente: 'Ede', crs: 'rd', paged: 3000,
    titel: 'Archeologische verwachtingszones (Cultuurhistorische waardenkaart)', bron: 'Gemeente Ede', licentie: 'open (geen beperkingen)',
    url: 'https://geo.ede.nl/geoserver/CHW/wms?service=WMS&request=GetCapabilities',
    fetch: ['https://geo.ede.nl/geoserver/CHW/wfs?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&typeNames=CHW:chw2_archeologische_verwachtingszones_extern&sortBy=id'],
    map: p => ({ t: clean(p.vw_omschrijf_eenv), x: clean(p.vw_omschrijf_uitgebr) }),
  },
  {
    id: 'nijmegen', gemeente: 'Nijmegen', crs: 'rd',
    titel: 'Archeologische beleidskaart (ABK)', bron: 'Gemeente Nijmegen', licentie: 'CC-BY 4.0',
    url: 'https://data.overheid.nl/dataset/archeologische-beleidskaart-abk',
    fetch: ['https://services.nijmegen.nl/geoservices/extern_Archeologie/ows?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&typeNames=ARC_ABAK_BELEIDSKAART'],
    map: p => {
      const status = clean(p.STATUS)
      const rule = status.match(/\(([^)]*m2[^)]*)\)/)
      return { k: classifyExpectation(p.CATEGORIE), t: status.replace(/\s*\([^)]*\)\s*$/, '') || clean(p.CATEGORIE), r: rule ? `vergunning vanaf ${rule[1]}` : '' }
    },
  },
  {
    id: 'utrecht', gemeente: 'Utrecht', crs: 'rd',
    titel: 'Archeologische waardenkaart', bron: 'Gemeente Utrecht', licentie: 'CC0',
    url: 'https://data.overheid.nl/dataset/archeologische-waardenkaart',
    fetch: ['https://geodata.utrecht.nl/geoserver/UtrechtOpen/ows?service=WFS&version=2.0.0&request=GetFeature&outputFormat=application/json&typeNames=UtrechtOpen:ARCHEOLOGISCHE_WAARDENKAART'],
    map: p => ({ t: clean(p.NAAM), r: clean(p.VERGUNNINGSPLICHT), x: clean(p.BESCHRIJVING) }),
  },
  {
    id: 'den-haag', gemeente: 'Den Haag', crs: 'wgs',
    titel: 'Archeologische waarden en verwachtingen', bron: 'Gemeente Den Haag', licentie: 'CC0',
    url: 'https://den-haag-opendata.opendatasoft.com/explore/dataset/archeologischewaarden/',
    fetch: ['https://den-haag-opendata.opendatasoft.com/api/explore/v2.1/catalog/datasets/archeologischewaarden/exports/geojson'],
    map: p => ({ t: clean(p.soort || p.name) }),
  },
  {
    id: 'delft', gemeente: 'Delft', crs: 'wgs',
    titel: 'Archeologische beleidsadvieskaart Delft', bron: 'Gemeente Delft', licentie: 'CC-BY 4.0',
    url: 'https://data.overheid.nl/dataset/archeologische-beleidsadvieskaart-delft',
    fetch: [arcgis('https://services3.arcgis.com/j07voPd56xoB4c87/arcgis/rest/services/Archeologische_beleidskaart_Delft/FeatureServer/0')],
    map: p => ({ k: classifyExpectation(p.VERWACHTIN), t: [clean(p.VERWACHTIN), clean(p.EENHEID)].filter(Boolean).join(' · '), r: clean(p.VRIJSTELLI) }),
  },
  {
    id: 'hilversum', gemeente: 'Hilversum', crs: 'wgs',
    titel: 'Archeologische verwachting', bron: 'Gemeente Hilversum', licentie: 'CC-BY 4.0',
    url: 'https://data.overheid.nl/dataset?q=archeologische%20verwachting%20hilversum',
    fetch: [
      ['Hoge verwachting', arcgis('https://services-eu1.arcgis.com/YcscSJ1XstO6iVhP/arcgis/rest/services/Archeologische_verwachting_hoog_ba0c0/FeatureServer/0')],
      ['Middelhoge verwachting', arcgis('https://services-eu1.arcgis.com/YcscSJ1XstO6iVhP/arcgis/rest/services/Archeologische_verwachting_middelhoog_2a976/FeatureServer/0')],
      ['Lage verwachting', arcgis('https://services-eu1.arcgis.com/YcscSJ1XstO6iVhP/arcgis/rest/services/Archeologische_verwachting_laag_42c2b/FeatureServer/0')],
      ['Zeer lage verwachting', arcgis('https://services-eu1.arcgis.com/YcscSJ1XstO6iVhP/arcgis/rest/services/Archeologische_verwachting_zeer_laag_f3de6/FeatureServer/0')],
    ],
    map: (p, label) => ({ t: label }),
  },
  {
    id: 'assen', gemeente: 'Assen', crs: 'wgs',
    titel: 'Landschaps- en archeologische verwachtingskaart', bron: 'Gemeente Assen', licentie: 'CC-BY 4.0',
    url: 'https://data.overheid.nl/dataset?q=archeologische%20verwachting%20assen',
    fetch: [arcgis('https://services1.arcgis.com/p5QhXC0i0sZjprM1/arcgis/rest/services/Landschaps__en_archeologische_verwachtingskaart_WFL1/FeatureServer/0')],
    map: p => {
      const avw = clean(p.avw).toLowerCase()
      const eenheid = clean(p.eenheden)
      const k = ['hoog', 'middelhoog', 'laag'].includes(avw) ? avw : classifyExpectation(eenheid)
      const vrij = clean(p.vrij_opp)
      return { k, t: eenheid, x: clean(p.landschap), r: [clean(p.advies), vrij && vrij !== '0' ? `vrijstelling tot ${vrij} m²` : ''].filter(Boolean).join(' · ') }
    },
  },
]

async function getJson(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(120000) })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return await response.json()
    } catch (error) {
      if (attempt === 3) throw error
      await new Promise(resolve => setTimeout(resolve, 2000 * attempt))
    }
  }
}

async function fetchAll(source, url) {
  if (!source.paged) return (await getJson(url)).features ?? []
  const all = []
  for (let start = 0; ; start += source.paged) {
    const page = await getJson(`${url}&count=${source.paged}&startIndex=${start}`)
    all.push(...(page.features ?? []))
    if (!page.features || page.features.length < source.paged) break
  }
  return all
}

// Douglas-Peucker in meters (RD).
function simplifyRing(points, tolerance) {
  if (points.length <= 4) return points
  const keep = new Uint8Array(points.length)
  keep[0] = keep[points.length - 1] = 1
  const stack = [[0, points.length - 1]]
  while (stack.length) {
    const [first, last] = stack.pop()
    const [ax, ay] = points[first]
    const [bx, by] = points[last]
    const dx = bx - ax
    const dy = by - ay
    const length = Math.hypot(dx, dy)
    let maxDistance = 0
    let index = -1
    for (let i = first + 1; i < last; i++) {
      const [px, py] = points[i]
      const distance = length === 0 ? Math.hypot(px - ax, py - ay) : Math.abs(dy * px - dx * py + bx * ay - by * ax) / length
      if (distance > maxDistance) { maxDistance = distance; index = i }
    }
    if (maxDistance > tolerance && index > 0) {
      keep[index] = 1
      stack.push([first, index], [index, last])
    }
  }
  const out = points.filter((_, i) => keep[i])
  return out.length >= 4 ? out : points
}

const round = value => Number(value.toFixed(DECIMALS))

function convertRing(ring, crs) {
  const rd = crs === 'rd' ? ring : ring.map(([x, y]) => toRd.forward([x, y]))
  return simplifyRing(rd, SIMPLIFY_METERS).map(point => {
    const [lon, lat] = toWgs.forward(point)
    return [round(lon), round(lat)]
  })
}

function convertGeometry(geometry, crs) {
  if (!geometry) return null
  // Lege of kapotte ringen uit de bron overslaan.
  const polygon = rings => {
    const out = rings.filter(ring => Array.isArray(ring) && ring.length >= 4).map(ring => convertRing(ring, crs))
    return out.length && rings[0]?.length >= 4 ? out : null
  }
  if (geometry.type === 'Polygon') {
    const coordinates = polygon(geometry.coordinates)
    return coordinates ? { type: 'Polygon', coordinates } : null
  }
  if (geometry.type === 'MultiPolygon') {
    const coordinates = geometry.coordinates.map(polygon).filter(Boolean)
    return coordinates.length ? { type: 'MultiPolygon', coordinates } : null
  }
  return null
}

function extendBbox(bbox, geometry) {
  const visit = coords => {
    if (typeof coords[0] === 'number') {
      bbox[0] = Math.min(bbox[0], coords[0]); bbox[1] = Math.min(bbox[1], coords[1])
      bbox[2] = Math.max(bbox[2], coords[0]); bbox[3] = Math.max(bbox[3], coords[1])
      return
    }
    coords.forEach(visit)
  }
  visit(geometry.coordinates)
}

function featureBbox(geometry) {
  const bbox = [Infinity, Infinity, -Infinity, -Infinity]
  extendBbox(bbox, geometry)
  return bbox
}

const roundBbox = bbox => bbox.map(v => Number(v.toFixed(5)))

/** Schrijft één bestand of een set vakken; geeft de bestandenlijst voor de index terug. */
function writeSource(id, texts, features) {
  for (const name of readdirSync(OUT)) {
    if (name === `${id}.json` || name.startsWith(`${id}--`)) unlinkSync(`${OUT}/${name}`)
  }
  const whole = JSON.stringify({ type: 'FeatureCollection', teksten: texts, features })
  if (whole.length <= SPLIT_ABOVE_BYTES) {
    writeFileSync(`${OUT}/${id}.json`, whole)
    const bbox = [Infinity, Infinity, -Infinity, -Infinity]
    features.forEach(f => extendBbox(bbox, f.geometry))
    return [{ file: `${id}.json`, bbox: roundBbox(bbox) }]
  }
  // Elk vlak hoort bij het vak van zijn middelpunt; het vak krijgt de omtrek van al zijn vlakken.
  const cells = new Map()
  for (const feature of features) {
    const b = featureBbox(feature.geometry)
    const key = `${Math.floor((b[0] + b[2]) / 2 / CELL_LON)}_${Math.floor((b[1] + b[3]) / 2 / CELL_LAT)}`
    if (!cells.has(key)) cells.set(key, { features: [], bbox: [Infinity, Infinity, -Infinity, -Infinity] })
    const cell = cells.get(key)
    cell.features.push(feature)
    cell.bbox = [Math.min(cell.bbox[0], b[0]), Math.min(cell.bbox[1], b[1]), Math.max(cell.bbox[2], b[2]), Math.max(cell.bbox[3], b[3])]
  }
  return [...cells.entries()].sort().map(([key, cell]) => {
    const file = `${id}--${key}.json`
    writeFileSync(`${OUT}/${file}`, JSON.stringify({ type: 'FeatureCollection', teksten: texts, features: cell.features }))
    return { file, bbox: roundBbox(cell.bbox) }
  })
}

mkdirSync(OUT, { recursive: true })
const indexPath = `${OUT}/index.json`
const previous = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : []
const wanted = new Set(process.argv.slice(2))
const today = new Date().toISOString().slice(0, 10)
const index = []
const problems = []

for (const source of SOURCES) {
  const old = previous.find(item => item.id === source.id)
  if (wanted.size && !wanted.has(source.id)) {
    if (old) index.push(old)
    continue
  }
  try {
    const features = []
    // Herhaalde teksten één keer opslaan; vlakken verwijzen met een nummer.
    const texts = []
    const textIndex = new Map()
    const textId = value => {
      if (!textIndex.has(value)) { textIndex.set(value, texts.length); texts.push(value) }
      return textIndex.get(value)
    }
    const bbox = [Infinity, Infinity, -Infinity, -Infinity]
    for (const entry of source.fetch) {
      const [label, url] = Array.isArray(entry) ? entry : [undefined, entry]
      for (const feature of await fetchAll(source, url)) {
        const geometry = convertGeometry(feature.geometry, source.crs)
        if (!geometry) continue
        const mapped = source.map(feature.properties ?? {}, label)
        const props = { k: mapped.k ?? classifyExpectation(mapped.t) }
        for (const key of ['t', 'x', 'r']) if (mapped[key]) props[key] = textId(mapped[key])
        features.push({ type: 'Feature', properties: props, geometry })
        extendBbox(bbox, geometry)
      }
    }
    if (!features.length) throw new Error('geen vlakken ontvangen')
    const files = writeSource(source.id, texts, features)
    const { fetch: _fetch, map: _map, crs: _crs, paged: _paged, ...meta } = source
    index.push({ ...meta, opgehaald: today, bbox: roundBbox(bbox), features: features.length, bestanden: files })
    console.log(`${source.id}: ${features.length} vlakken, ${files.length} ${files.length === 1 ? 'bestand' : 'vakken'}`)
  } catch (error) {
    problems.push(`${source.id}: ${error.message}`)
    if (old) index.push(old)
    console.warn(`${source.id}: NIET bijgewerkt (${error.message})${old ? ', vorige kopie blijft' : ''}`)
  }
}

writeFileSync(indexPath, JSON.stringify(index, null, 1))
if (problems.length) {
  console.warn(`Problemen: ${problems.join('; ')}`)
  process.exitCode = 1
}
