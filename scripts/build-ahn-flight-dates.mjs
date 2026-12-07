// Vliegdata van de AHN4- en AHN5-LiDAR per kaartblad (5 x 6,25 km).
// AHN6 (noordoosten, voorjaar 2025) staat nog niet bij GeoTiles.
// Bron: de lasinfo-samenvatting per AHN4-puntenwolk op TU Delft GeoTiles
// (geotiles.citg.tudelft.nl, AHN: Stuurgroep AHN, publiek domein). Het
// GPS-tijdbereik van de metingen geeft de eerste en laatste vliegdag.
// Draaien: node scripts/build-ahn-flight-dates.mjs
import { writeFileSync, readFileSync, existsSync } from 'node:fs'

const OUT = 'public/data/ahn-vliegdata.json'
const BASE = 'https://geotiles.citg.tudelft.nl'
const SHEET_W = 5000
const SHEET_H = 6250
const GPS_EPOCH_MS = Date.UTC(1980, 0, 6)
const LEAP_SECONDS = 18

/** LAS 'adjusted standard GPS time' (GPS-seconden min 1e9) naar datum (JJJJ-MM-DD, NL-tijd). */
export function gpsAdjustedToDate(seconds) {
  const ms = GPS_EPOCH_MS + (seconds + 1e9 - LEAP_SECONDS) * 1000
  return new Date(ms).toLocaleDateString('sv-SE', { timeZone: 'Europe/Amsterdam' })
}

export function parseLasinfo(text) {
  const gps = text.match(/gps_time\s+(-?[\d.]+)\s+(-?[\d.]+)/)
  const min = text.match(/min x y z:\s+(-?[\d.]+)\s+(-?[\d.]+)/)
  const max = text.match(/max x y z:\s+(-?[\d.]+)\s+(-?[\d.]+)/)
  if (!gps || !min || !max) return null
  const start = gpsAdjustedToDate(Number(gps[1]))
  const end = gpsAdjustedToDate(Number(gps[2]))
  const minX = Number(min[1]); const minY = Number(min[2])
  const maxX = Number(max[1]); const maxY = Number(max[2])
  // Middelpunt van de data ligt altijd binnen het kaartblad.
  const x0 = Math.floor((minX + maxX) / 2 / SHEET_W) * SHEET_W
  const y0 = Math.floor((minY + maxY) / 2 / SHEET_H) * SHEET_H
  return { start, end, x0, y0 }
}

const PLAUSIBLE = { 4: ['2019-01-01', '2023-12-31'], 5: ['2022-06-01', '2026-12-31'] }
const plausible = (version, date) => date >= PLAUSIBLE[version][0] && date <= PLAUSIBLE[version][1]

async function main() {
  const index = await (await fetch(`${BASE}/index.tile.html`)).text()
  const sheets = [...new Set(index.match(/\/tiles\/html\/(\d{2}[A-Z]{2}\d)\.html/g).map(s => s.slice(12, 17)))]
  const result = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).bladen : {}
  let done = 0
  const found = { 4: 0, 5: 0 }
  const queue = [...sheets]
  const get = async url => {
    const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
    if (!response.ok) throw new Error(`HTTP ${response.status} ${url}`)
    return response.text()
  }
  const worker = async () => {
    while (queue.length) {
      const sheet = queue.shift()
      try {
        const page = await get(`${BASE}/tiles/html/${sheet}.html`)
        for (const version of [4, 5]) {
          const link = page.match(new RegExp(`/AHN${version}/(?:\\d{4}_)?C_${sheet}\\.txt`))
          if (!link) continue
          const info = parseLasinfo(await get(`${BASE}${link[0]}`))
          if (!info || !plausible(version, info.start) || !plausible(version, info.end)) continue
          const key = `${info.x0}_${info.y0}`
          result[key] = { ...(result[key] ?? {}), b: sheet, [version]: [info.start, info.end] }
          found[version]++
        }
      } catch (error) {
        console.warn(`${sheet}: ${error.message}`)
      }
      if (++done % 200 === 0) console.log(`${done}/${sheets.length}`)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  const ordered = Object.fromEntries(Object.entries(result).sort())
  writeFileSync(OUT, JSON.stringify({
    bron: 'AHN4 en AHN5 (Stuurgroep AHN, publiek domein); vliegdagen uit de puntenwolken via TU Delft GeoTiles',
    opgehaald: new Date().toISOString().slice(0, 10),
    blad: { breedte: SHEET_W, hoogte: SHEET_H },
    bladen: ordered,
  }))
  console.log(`${Object.keys(ordered).length} kaartbladen; AHN4: ${found[4]}, AHN5: ${found[5]}`)
}

if (import.meta.url === `file://${process.argv[1]}`) await main()
