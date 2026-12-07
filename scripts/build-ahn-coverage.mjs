// Dekkingskaart van AHN5 en AHN6 in vakken van 1 km (RD).
// Detect kiest hiermee per kaartbeeld de nieuwste AHN die er ligt en haalt
// oudere versies alleen op waar de nieuwe (nog) niet compleet is.
// Per vak: 0 = geen data, 1 = deels, 2 = helemaal.
// Draaien: node scripts/build-ahn-coverage.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'

const OUT = 'public/data/ahn-dekking.json'
const SERVICE = 'https://ahn.arcgisonline.nl/arcgis/rest/services/Hoogtebestand'
const VERSIONS = ['AHN5', 'AHN6']
const X0 = 10000
const Y0 = 306250
const X1 = 290000
const Y1 = 620000
const CELL = 1000
const SAMPLE = 250 // meter per pixel; 4 x 4 pixels per vak

/** Kleine PNG-lezer voor 8-bit RGBA zonder interlacing (wat ArcGIS png32 levert). */
export function decodePng(buffer) {
  let offset = 8
  let width = 0
  let height = 0
  const idat = []
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset)
    const type = buffer.toString('ascii', offset + 4, offset + 8)
    const data = buffer.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error('alleen 8-bit RGBA zonder interlacing')
    } else if (type === 'IDAT') idat.push(data)
    else if (type === 'IEND') break
    offset += 12 + length
  }
  const raw = inflateSync(Buffer.concat(idat))
  const bpp = 4
  const stride = width * bpp
  const out = Buffer.alloc(stride * height)
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1))
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0
      const b = y > 0 ? out[(y - 1) * stride + x] : 0
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0
      let value = line[x]
      if (filter === 1) value += a
      else if (filter === 2) value += b
      else if (filter === 3) value += (a + b) >> 1
      else if (filter === 4) {
        const p = a + b - c
        const pa = Math.abs(p - a); const pb = Math.abs(p - b); const pc = Math.abs(p - c)
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c
      }
      out[y * stride + x] = value & 255
    }
  }
  return { width, height, data: out }
}

async function coverage(version) {
  const width = (X1 - X0) / SAMPLE
  const height = (Y1 - Y0) / SAMPLE
  const url = `${SERVICE}/${version}_DTM_50cm/ImageServer/exportImage?bbox=${X0},${Y0},${X1},${Y1}&bboxSR=28992&imageSR=28992`
    + `&size=${width},${height}&format=png32&interpolation=RSP_NearestNeighbor&f=image`
    + `&renderingRule=${encodeURIComponent(JSON.stringify({ rasterFunction: 'AHN - Hillshade' }))}`
  const response = await fetch(url, { signal: AbortSignal.timeout(180000) })
  if (!response.ok) throw new Error(`${version}: HTTP ${response.status}`)
  const png = decodePng(Buffer.from(await response.arrayBuffer()))
  if (png.width !== width || png.height !== height) throw new Error(`${version}: onverwachte maat ${png.width}x${png.height}`)
  const per = CELL / SAMPLE
  const cols = (X1 - X0) / CELL
  const rows = Math.ceil((Y1 - Y0) / CELL)
  const lines = []
  // Rij 0 = zuidelijkste rij (laagste RD-y); het plaatje begint bovenaan (noorden).
  for (let row = 0; row < rows; row++) {
    let line = ''
    for (let col = 0; col < cols; col++) {
      let filled = 0
      let total = 0
      for (let dy = 0; dy < per; dy++) {
        const py = height - 1 - (row * per + dy)
        if (py < 0) continue
        for (let dx = 0; dx < per; dx++) {
          const px = col * per + dx
          total++
          if (png.data[(py * width + px) * 4 + 3] > 0) filled++
        }
      }
      line += filled === 0 ? '0' : filled === total ? '2' : '1'
    }
    lines.push(line)
  }
  return markInteriorHolesFull(lines)
}

/**
 * Halve vakken midden in het gebied zijn water of gebouwen (geen maaiveld):
 * daar heeft ook een oudere AHN niets. Alleen halve vakken naast een leeg vak
 * liggen aan de rand van de vlucht en houden '1'.
 */
export function markInteriorHolesFull(input) {
  // Lege vakken die niet met de rand van het raster verbonden zijn, zijn meren
  // of steden midden in een vlucht: ook daar heeft een oudere AHN geen maaiveld.
  const rows = input.length
  const cols = input[0]?.length ?? 0
  const outside = Array.from({ length: rows }, () => new Uint8Array(cols))
  const stack = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if ((r === 0 || c === 0 || r === rows - 1 || c === cols - 1) && input[r][c] === '0') { outside[r][c] = 1; stack.push([r, c]) }
  }
  while (stack.length) {
    const [r, c] = stack.pop()
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nr = r + dr; const nc = c + dc
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || outside[nr][nc] || input[nr][nc] !== '0') continue
      outside[nr][nc] = 1
      stack.push([nr, nc])
    }
  }
  const lines = input.map((line, r) => [...line].map((cell, c) => (cell === '0' && !outside[r][c] ? '2' : cell)).join(''))
  const at = (r, c) => lines[r]?.[c] ?? '0'
  return lines.map((line, r) => [...line].map((cell, c) => {
    if (cell !== '1') return cell
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if ((dr || dc) && at(r + dr, c + dc) === '0') return '1'
    }
    return '2'
  }).join(''))
}

const result = { bron: 'Dekking afgeleid uit de AHN-dienst van Esri Nederland (ahn.arcgisonline.nl)', opgehaald: new Date().toISOString().slice(0, 10), x0: X0, y0: Y0, vak: CELL, versies: {} }
if (import.meta.url === `file://${process.argv[1]}`) for (const version of VERSIONS) {
  result.versies[version] = await coverage(version)
  const cells = result.versies[version].join('')
  console.log(`${version}: ${[...cells].filter(c => c === '2').length} hele en ${[...cells].filter(c => c === '1').length} halve vakken`)
}
// AHN6 van voorjaar 2025 (eerste deel, noordoosten) vastleggen; latere AHN6-vluchten
// krijgen zo niet ten onrechte die datum in de popup.
if (import.meta.url === `file://${process.argv[1]}`) {
  const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : null
  result.ahn6Voorjaar2025 = previous?.ahn6Voorjaar2025 ?? result.versies.AHN6
  writeFileSync(OUT, JSON.stringify(result))
}
