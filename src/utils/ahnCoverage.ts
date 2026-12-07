// Welke AHN-versie ligt waar (1 km-vakken, public/data/ahn-dekking.json),
// en welke versies een kaartbeeld nodig heeft. Zonder afhankelijkheden, zodat
// het ook los te testen is.

const SERVICE = 'https://ahn.arcgisonline.nl/arcgis/rest/services/Hoogtebestand'

export const AHN_VERSIONS = [
  { id: 'AHN6', url: `${SERVICE}/AHN6_DTM_50cm/ImageServer` },
  { id: 'AHN5', url: `${SERVICE}/AHN5_DTM_50cm/ImageServer` },
  { id: 'AHN4', url: `${SERVICE}/AHN4_DTM_50cm/ImageServer` },
] as const

export type AhnVersionId = typeof AHN_VERSIONS[number]['id']

export interface AhnCoverage {
  x0: number
  y0: number
  vak: number
  versies: Record<string, string[]>
  /** AHN6-dekking zoals die er in voorjaar 2025 lag (eerste deel). */
  ahn6Voorjaar2025?: string[]
}


/** Waarde van een vak: 0 geen data, 1 rand (deels), 2 helemaal. AHN4 ligt overal. */
export function coverageAt(coverage: AhnCoverage, version: string, rdX: number, rdY: number): number {
  if (version === 'AHN4') return 2
  const lines = coverage.versies[version]
  if (!lines) return 0
  const row = Math.floor((rdY - coverage.y0) / coverage.vak)
  const col = Math.floor((rdX - coverage.x0) / coverage.vak)
  return Number(lines[row]?.[col] ?? 0)
}

/** Welke versies aan moeten voor een kaartbeeld in RD [minX, minY, maxX, maxY], nieuwste eerst. */
export function pickAhnVersions(coverage: AhnCoverage, rdExtent: number[], maxCells = 4000): AhnVersionId[] {
  const { x0, y0, vak } = coverage
  const c0 = Math.floor((rdExtent[0] - x0) / vak)
  const c1 = Math.floor((rdExtent[2] - x0) / vak)
  const r0 = Math.floor((rdExtent[1] - y0) / vak)
  const r1 = Math.floor((rdExtent[3] - y0) / vak)
  // Heel ver uitgezoomd: niet elk vak nalopen, gewoon alles tonen.
  if ((c1 - c0 + 1) * (r1 - r0 + 1) > maxCells) return AHN_VERSIONS.map(v => v.id)
  const open: Array<[number, number]> = []
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) open.push([r, c])
  const chosen: AhnVersionId[] = []
  let remaining = open
  for (const { id } of AHN_VERSIONS) {
    if (!remaining.length) break
    const values = remaining.map(([r, c]) => (id === 'AHN4' ? 2 : Number(coverage.versies[id]?.[r]?.[c] ?? 0)))
    if (values.some(value => value > 0)) chosen.push(id)
    remaining = remaining.filter((_, i) => values[i] < 2)
  }
  return chosen
}

let coveragePromise: Promise<AhnCoverage | null> | null = null
export function loadAhnCoverage() {
  coveragePromise ??= fetch('./data/ahn-dekking.json')
    .then(response => (response.ok ? response.json() as Promise<AhnCoverage> : null))
    .catch(() => {
      coveragePromise = null
      return null
    })
  return coveragePromise
}

