import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Topotijdreis (jaarschuif) en TMK 1850 / Bonnebladen 1900 via Topotijdreis (dieper inzoomen dan map5).
const bron = readFileSync('src/layers/topotijdreis.ts', 'utf8')
const jaren = JSON.parse(bron.match(/TOPOTIJDREIS_JAREN = (\[[^\]]*\])/)[1].replace(/'/g, '"'))
assert.equal(jaren.length, 89, '89 jaren')
const getal = jaren.map(j => Number(j.slice(0, 4)))
assert.deepEqual([...getal].sort((a, b) => a - b), getal, 'oplopend, voor de schuif')
for (const j of ['1850', '1900', '1950', '2015']) assert.ok(jaren.includes(j), j)
assert.ok(bron.includes("TOPOTIJDREIS_STANDAARD = '1900'"))
assert.ok(/1\.5875031750063502 \* 2 \*\* \(11 - i\)/.test(bron), 'tegelschema tot 1,59 m per pixel')

const kaart = readFileSync('src/components/Map/MapContainer.tsx', 'utf8')
assert.ok(kaart.includes("topotijdreisSource('1850')") && kaart.includes("topotijdreisSource('1900')"), 'TMK en Bonnebladen via Topotijdreis')
assert.ok(!kaart.includes('s.map5.nl'), 'map5 (stopte bij zoom 14) niet meer gebruikt')
assert.ok(kaart.includes("const isTopo = !!visibleLayers['Topotijdreis']"), 'jaarschuif ook als Topotijdreis óver de basiskaart ligt (regressie 18-12-2026)')

// Dienst bereikbaar voor een paar jaren (netwerk)
if (!process.env.OFFLINE) {
  for (const j of ['1815', '1850', '1900', '1950', '2015']) {
    const r = await fetch(`https://tiles.arcgis.com/tiles/nSZVuSZjHpEZZbRo/arcgis/rest/services/Historische_tijdreis_${j}/MapServer?f=json`)
    const d = await r.json()
    assert.equal(d.tileInfo.lods.length, 12, `${j}: 12 zoomniveaus`)
    assert.equal(d.tileInfo.spatialReference.latestWkid, 28992, `${j}: RD`)
  }
}
console.log('topotijdreis: ok')
