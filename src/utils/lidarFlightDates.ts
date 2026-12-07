// Vliegdatum van de LiDAR onder een tik op de kaart.
// NL: AHN4, per kaartblad uit public/data/ahn4-vliegdata.json (zie
//     scripts/build-ahn-flight-dates.mjs).
// Vlaanderen: DHMV II, live uit de vliegdatumcontouren van Digitaal Vlaanderen.
import proj4 from 'proj4'

export const NL_LIDAR_LAYERS = ['AHN4 Hillshade Kleur', 'AHN4 Hillshade NL', 'AHN4 Multi-Hillshade NL', 'AHN4 Hoogtekaart Kleur']
export const FLANDERS_LIDAR_LAYERS = ['LiDAR Vlaanderen 25cm (hillshade)', 'LiDAR Vlaanderen 25cm (skyview)', 'DTM Vlaanderen 1m']

const RD = '+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs'
const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december']

function parts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return { y, m, d }
}

/** "4 april 2020", "4 – 6 april 2020", of bij losse vluchten "tussen april 2020 en juni 2023". */
export function formatFlightRange(start: string, end: string): string {
  const a = parts(start)
  const b = parts(end)
  const days = (Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000
  if (days === 0) return `${a.d} ${MONTHS[a.m - 1]} ${a.y}`
  if (days > 60) return `tussen ${MONTHS[a.m - 1]} ${a.y} en ${MONTHS[b.m - 1]} ${b.y}, in meerdere vluchten`
  if (a.y === b.y && a.m === b.m) return `${a.d} – ${b.d} ${MONTHS[a.m - 1]} ${a.y}`
  if (a.y === b.y) return `${a.d} ${MONTHS[a.m - 1]} – ${b.d} ${MONTHS[b.m - 1]} ${a.y}`
  return `${a.d} ${MONTHS[a.m - 1]} ${a.y} – ${b.d} ${MONTHS[b.m - 1]} ${b.y}`
}

interface AhnFlightData {
  blad: { breedte: number; hoogte: number }
  bladen: Record<string, [string, string, string]>
}

let ahnData: Promise<AhnFlightData> | null = null

export function ahnSheetKey(rdX: number, rdY: number, width = 5000, height = 6250) {
  return `${Math.floor(rdX / width) * width}_${Math.floor(rdY / height) * height}`
}

export async function ahnFlightDateAt(lon: number, lat: number) {
  ahnData ??= fetch('./data/ahn4-vliegdata.json').then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    return response.json()
  }).catch(error => {
    ahnData = null
    throw error
  })
  const data = await ahnData
  const [x, y] = proj4('EPSG:4326', RD, [lon, lat])
  const entry = data.bladen[ahnSheetKey(x, y, data.blad.breedte, data.blad.hoogte)]
  return entry ? { start: entry[0], end: entry[1], sheet: entry[2] } : null
}

/**
 * Datums uit het tekstantwoord van de DHMV-vliegdatumcontouren (dd/m/jjjj, tot vijf per vlak).
 * De dienst zet kop en waarden soms op één regel: "@laag naam1;naam2; Polygon;waarde;...".
 */
export function parseFlandersFlightDates(text: string): string[] {
  const body = text.replace(/^\s*@\S+\s*/, '')
  const tokens = body.split(';').map(token => token.trim())
  const valuesAt = tokens.findIndex(token => /^(Multi)?Polygon$/i.test(token))
  if (valuesAt <= 0) return []
  const names = tokens.slice(0, valuesAt)
  const dates: string[] = []
  for (let row = valuesAt; row + names.length <= tokens.length; row += names.length) {
    names.forEach((name, i) => {
      if (!name.startsWith('OpnDatum')) return
      const match = tokens[row + i]?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
      if (match) dates.push(`${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}`)
    })
  }
  return [...new Set(dates)].sort()
}

export async function flandersFlightDatesAt(coordinate3857: number[], fetchImpl: typeof fetch = fetch) {
  const [x, y] = coordinate3857
  const d = 5
  const url = 'https://geo.api.vlaanderen.be/DHMV/wms?service=WMS&version=1.3.0&request=GetFeatureInfo'
    + '&layers=DHMVII_vdc&query_layers=DHMVII_vdc&crs=EPSG:3857'
    + `&bbox=${x - d},${y - d},${x + d},${y + d}&width=3&height=3&i=1&j=1&info_format=text/plain`
  const response = await fetchImpl(url)
  if (!response.ok) return []
  return parseFlandersFlightDates(await response.text())
}

function formatDateList(dates: string[]) {
  if (dates.length === 1) return formatFlightRange(dates[0], dates[0])
  return dates.map(date => formatFlightRange(date, date)).join(' en ')
}

/** Eén regel voor onderin de popup, of null als er geen LiDAR-laag aan staat of niets bekend is. */
export async function lidarFlightLine(coordinate3857: number[], lonLat: number[], visible: Record<string, boolean>): Promise<string | null> {
  try {
    if (NL_LIDAR_LAYERS.some(name => visible[name])) {
      const found = await ahnFlightDateAt(lonLat[0], lonLat[1])
      if (found) return `AHN4 gevlogen: ${formatFlightRange(found.start, found.end)}`
    }
    if (FLANDERS_LIDAR_LAYERS.some(name => visible[name])) {
      const dates = await flandersFlightDatesAt(coordinate3857)
      if (dates.length) return `LiDAR Vlaanderen gevlogen: ${formatDateList(dates)}`
    }
  } catch (error) {
    console.warn('LiDAR-vliegdatum niet gevonden', error)
  }
  return null
}
