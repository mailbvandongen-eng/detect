// Bouwt src/data/raap35MaasEnWaal.json uit de catalogus van RAAP-rapport 35
// (Land van Maas en Waal, 1991; DANS doi:10.17026/dans-znk-6bzz).
//
// Gebruik: node scripts/build-raap35.mjs <map met OCR-tekst t77.txt … t164.txt>
// De OCR-tekst maak je met Tesseract (nld, --psm 4, 300 dpi) van PDF-blz. 77–164
// van "RAAP RAPPORT 35.pdf"; blz. 91 en 92 staan op hun kop en moeten eerst
// 180° gedraaid worden. Gedrukt paginanummer = PDF-blz. − 6.
import {readFileSync, writeFileSync, existsSync} from 'node:fs'
import {join} from 'node:path'
import proj4 from 'proj4'

const dir = process.argv[2]
if (!dir) throw new Error('Geef de map met OCR-tekst op')
proj4.defs('EPSG:28992', '+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs')

const lines = []
for (let page = 77; page <= 164; page++) {
  const file = join(dir, `t${page}.txt`)
  if (!existsSync(file)) throw new Error(`Ontbreekt: ${file}`)
  for (const line of readFileSync(file, 'utf8').split('\n')) lines.push({text: line, page})
}

const LABELS = {
  1: 'raap', 2: 'coord', 3: 'plaats', 4: 'beschrijving', 5: 'vondsten', 6: 'conclusies',
  7: 'vondstenAai2', 8: 'ligging', 9: 'grondgebruik', 10: 'opmerkingen', 11: 'huidigeBestemming',
  12: 'waardering', 13: 'voorgesteldeBestemming', 14: 'aanvullendOnderzoek', 15: 'beheersadvies',
}
const startRe = /^\s*(?:[1liI]\s*)?[.,]?\s*R\S{0,3}AP-?\s*code/i
// Rubrieken herkennen aan hun naam; de nummers zijn in de scan vaak onleesbaar.
const RUBRICS = [
  [3, /^.{0,8}Gemeente\s*:/],
  [4, /^.{0,8}Algemene beschrijving/i],
  [5, /^.{0,8}Vondst\S*\s+uit de .{0,3}AI-1/i],
  [6, /^.{0,8}Conclusies uit/i],
  [7, /^.{0,8}Vondst\S*\s+uit de .{0,3}AI-2/i],
  [8, /^.{0,8}Geomorfologische/i],
  [9, /^.{0,8}Grond\S*gebruik/i],
  [10, /^.{0,8}Opmerkingen/i],
  [11, /^.{0,8}Huidige bestemming/i],
  [12, /^.{0,8}Waardering\s*:/i],
  [13, /^.{0,8}Voorgestelde bestemming/i],
  [14, /^.{0,8}Aanvullend onderzoek/i],
  [15, /^.{0,8}Beheersadvies/i],
]
const noiseRe = /^\s*(Catalogus\s*n\w*mer.*|Figuur.*|\d{1,3}|\d+\s*m|0\s+\d+\s*m|.{0,2})\s*$/i

function clean(text) {
  return text
    .replace(/\b(?:U|Ü|ü|I|Ij|IJ)zer(?:tijd)\b/g, 'IJzertijd')
    .replace(/\bMV\W{0,2}(?=\d)/g, 'MW')
    .replace(/\bMW([0-9OIlS]{3,9})\b/g, (_, code) => 'MW' + code.replace(/O/g, '0').replace(/[Il]/g, '1').replace(/S/g, '5').padStart(4, '0').slice(-4))
    .replace(/’|‘/g, "'")
    .replace(/(\d)°(?= eeuw)/g, '$1e')
}

/** Voegt afgebroken regels samen: woord-\nvervolg → woordvervolg. */
function joinLines(parts, keepBreaks = false) {
  let out = ''
  for (const raw of parts) {
    const line = raw.trim()
    if (!line) continue
    if (!out) { out = line; continue }
    if (/[a-zà-ÿ]-$/.test(out) && /^[a-zà-ÿ]/.test(line)) out = out.slice(0, -1) + line
    else out += (keepBreaks ? '\n' : ' ') + line
  }
  return clean(out.replace(/\s+([,;.])/g, '$1')).replace(/[\s:;,.]+$/, '')
}

// Elke vindplaats begint bij rubriek 1 (objectnummers), direct boven de coördinaten.
const coordRe = /Co.?rdinaten\W*\d{3}[.,]\d{2}\s*\/\s*\d{3}[.,]\d{2}/
const coordLines = lines.map((line, index) => coordRe.test(line.text) ? index : -1).filter(index => index >= 0)
const starts = coordLines.map(index => {
  let start = index
  let probe = index - 1
  while (probe > 0 && index - probe <= 6 && !/Catalogus/i.test(lines[probe].text) && !/Beheersadvies|bestemming:|Waardering|Figuur/i.test(lines[probe].text)) {
    if (/MW|RAAP|ROB|code/i.test(lines[probe].text)) start = probe
    probe--
  }
  return start
})
if (starts.length !== 76) throw new Error(`Verwacht 76 catalogusnummers, gevonden ${starts.length}`)

const sites = starts.map((start, index) => {
  const end = index + 1 < starts.length ? starts[index + 1] : lines.length
  const fields = {}
  let current = 1
  fields[1] = []
  for (const {text} of lines.slice(start, end)) {
    if (noiseRe.test(text)) continue
    if (coordRe.test(text)) { current = 2; fields[2] = [text]; continue }
    const rubric = RUBRICS.find(([, re]) => re.test(text))
    if (rubric && (rubric[0] > current || (rubric[0] === 7 && current === 5))) {
      current = rubric[0]
      fields[current] = [text.replace(/^[^:]*:\s*/, '')]
      continue
    }
    fields[current].push(text)
  }
  const get = number => fields[number] || []
  const coordinate = /(\d{3})[.,](\d{2})\s*\/\s*(\d{3})[.,](\d{2})/.exec(get(2).join(' '))
  if (!coordinate) throw new Error(`Geen coördinaten bij nr. ${index + 1}`)
  const rdX = Number(coordinate[1]) * 1000 + Number(coordinate[2]) * 10
  const rdY = Number(coordinate[3]) * 1000 + Number(coordinate[4]) * 10
  const [lon, lat] = proj4('EPSG:28992', 'EPSG:4326', [rdX, rdY])
  const raap = joinLines(get(1)).replace(/^.*?code\S*\s*:\s*/i, '')
  const place = joinLines(get(3)).replace(/;\s*/g, '; ').replace(/:\s*/g, ': ')
  const placeMatch = /^(.*?);\s*plaats:\s*(.*?);\s*toponiem:\s*(.*)$/.exec(place)
  const kaartblad = (/kaartbla\w*:\s*([0-9A-Z]{3})/.exec(get(2).join(' ').replace(/39[0O]\b/, '39G')) || [])[1] || ''
  return {
    nr: index + 1,
    lon: Math.round(lon * 1e6) / 1e6,
    lat: Math.round(lat * 1e6) / 1e6,
    rdX, rdY,
    objectnummers: [...new Set((clean(raap).split(/ROB/)[0].match(/MW\d{4}/g) || []))],
    robCodes: (/ROB-code\(s\):\s*(.*)$/.exec(raap) || [])[1] || '',
    kaartblad,
    gemeente: placeMatch ? placeMatch[1].trim() : place,
    plaats: placeMatch ? placeMatch[2].trim() : '',
    toponiem: placeMatch ? placeMatch[3].trim() : '',
    beschrijving: joinLines(get(4)),
    vondsten: joinLines(get(5), true),
    conclusies: joinLines(get(6)),
    vondstenAai2: joinLines(get(7)),
    ligging: joinLines(get(8)),
    grondgebruik: joinLines(get(9)),
    opmerkingen: joinLines(get(10)),
    huidigeBestemming: joinLines(get(11)),
    waardering: joinLines(get(12)),
    voorgesteldeBestemming: joinLines(get(13)),
    aanvullendOnderzoek: joinLines(get(14)),
    beheersadvies: joinLines(get(15)),
    bladzijde: lines[start].page - 6,
  }
})

// Nagekeken tegen een tweede leesronde (de tekstlaag in de DANS-pdf):
// objectnummers die Tesseract miste en ROB-codes waar een Z als 2 gelezen werd.
const CORRECTIONS = {
  9: {robCodes: '39G-18Z'},
  15: {objectnummers: ['MW0059', 'MW0154', 'MW0155', 'MW0156', 'MW0157', 'MW0158', 'MW0159', 'MW0161', 'MW0162', 'MW0338'], robCodes: '39G-16Z'},
  23: {robCodes: '39G-12Z'},
  25: {robCodes: '39G-41Z'},
  30: {objectnummers: ['MW0034', 'MW0063', 'MW0064', 'MW0117', 'MW0309']},
  56: {robCodes: '39H-25Z'},
  59: {robCodes: '39H-30Z'},
  63: {robCodes: '39D-2Z'},
  65: {robCodes: '39G-7Z'},
  70: {robCodes: '39H-50N'},
}
for (const site of sites) Object.assign(site, CORRECTIONS[site.nr] || {})

writeFileSync('src/data/raap35MaasEnWaal.json', JSON.stringify(sites, null, 1) + '\n')
console.log(`RAAP 35: ${sites.length} vindplaatsen geschreven`)
