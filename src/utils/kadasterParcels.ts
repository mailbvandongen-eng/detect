/**
 * Kadastrale percelen (Nederland) via PDOK OGC API "BRK Kadastrale kaart".
 *
 * Een toestemming bewaart alleen het vaste kadastrale ID (identificatie_lokaal_id),
 * de aanduiding en de oppervlakte. De vorm wordt hier opgehaald en op het
 * apparaat bewaard: zo blijft de (gedeelde) laag klein en past hij in de
 * cloud, die geen geneste coördinatenlijsten accepteert.
 */

const ITEMS = 'https://api.pdok.nl/kadaster/brk-kadastrale-kaart/ogc/v1/collections/perceel/items'
const CACHE_PREFIX = 'detect-parcel:'
const CACHE_INDEX = 'detect-parcel-index'
const CACHE_MAX = 1500

export interface ParcelRef {
  /** Kadastraal ID (identificatie_lokaal_id), stabiel zolang het perceel niet wordt gesplitst. */
  id: string
  /** Bijvoorbeeld "Appeltern S 215". */
  label: string
  /** Oppervlakte in m². */
  area?: number
}

export interface Parcel extends ParcelRef {
  /** GeoJSON-geometrie in lon/lat (Polygon of MultiPolygon). */
  geometry: { type: 'Polygon' | 'MultiPolygon', coordinates: number[][][] | number[][][][] }
}

interface PdokFeature {
  geometry: Parcel['geometry'] | null
  properties: Record<string, unknown>
}

export function parcelFromFeature(feature: PdokFeature): Parcel | null {
  const p = feature.properties || {}
  const id = String(p.identificatie_lokaal_id ?? '')
  if (!id || !feature.geometry) return null
  const gemeente = String(p.kadastrale_gemeente_waarde ?? p.akr_kadastrale_gemeente_code_waarde ?? '').trim()
  const label = [gemeente, p.sectie, p.perceelnummer].filter(value => value !== undefined && value !== null && String(value).trim()).join(' ')
  const area = Number(p.kadastrale_grootte_waarde)
  return { id, label: label || id, area: Number.isFinite(area) ? area : undefined, geometry: feature.geometry }
}

// --- lokale opslag van vormen -------------------------------------------------

const memory = new Map<string, Parcel>()

function readCache(id: string): Parcel | null {
  const hit = memory.get(id)
  if (hit) return hit
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + id)
    if (!raw) return null
    const parcel = JSON.parse(raw) as Parcel
    memory.set(id, parcel)
    return parcel
  } catch {
    return null
  }
}

function writeCache(parcel: Parcel) {
  memory.set(parcel.id, parcel)
  try {
    const index: string[] = JSON.parse(window.localStorage.getItem(CACHE_INDEX) || '[]')
    const next = [...index.filter(id => id !== parcel.id), parcel.id]
    while (next.length > CACHE_MAX) {
      const old = next.shift()
      if (old) window.localStorage.removeItem(CACHE_PREFIX + old)
    }
    window.localStorage.setItem(CACHE_PREFIX + parcel.id, JSON.stringify(parcel))
    window.localStorage.setItem(CACHE_INDEX, JSON.stringify(next))
  } catch {
    // Volle opslag: de vorm blijft deze sessie in het geheugen.
  }
}

// --- ophalen ------------------------------------------------------------------

/** Alle percelen binnen een kader [minLon, minLat, maxLon, maxLat]. */
export async function fetchParcelsInBbox(bbox: [number, number, number, number], signal?: AbortSignal): Promise<Parcel[]> {
  const parcels: Parcel[] = []
  let url: string | null = `${ITEMS}?f=json&limit=1000&bbox=${bbox.map(v => v.toFixed(6)).join(',')}`
  for (let page = 0; url && page < 5; page++) {
    const response: Response = await fetch(url, { signal, headers: { Accept: 'application/geo+json' } })
    if (!response.ok) throw new Error(`Kadaster gaf ${response.status}`)
    const data = await response.json() as { features?: PdokFeature[], links?: { rel: string, href: string }[] }
    for (const feature of data.features || []) {
      const parcel = parcelFromFeature(feature)
      if (parcel) {
        parcels.push(parcel)
        writeCache(parcel)
      }
    }
    url = data.links?.find(link => link.rel === 'next')?.href ?? null
  }
  return parcels
}

/** Perceel op een punt (lon/lat), of null. */
export async function fetchParcelAt(lon: number, lat: number, signal?: AbortSignal): Promise<Parcel | null> {
  const d = 0.00002
  const candidates = await fetchParcelsInBbox([lon - d, lat - d, lon + d, lat + d], signal)
  return candidates.find(parcel => containsPoint(parcel.geometry, lon, lat)) ?? candidates[0] ?? null
}

const pending = new Map<string, Promise<Parcel | null>>()

/** Vorm van een opgeslagen perceel: eerst van het apparaat, anders van PDOK. */
export function getParcelGeometry(ref: ParcelRef): Promise<Parcel | null> {
  const cached = readCache(ref.id)
  if (cached) return Promise.resolve(cached)
  let promise = pending.get(ref.id)
  if (!promise) {
    promise = fetch(`${ITEMS}?f=json&identificatie_lokaal_id=${encodeURIComponent(ref.id)}`, { headers: { Accept: 'application/geo+json' } })
      .then(response => response.ok ? response.json() : null)
      .then((data: { features?: PdokFeature[] } | null) => {
        const parcel = data?.features?.[0] ? parcelFromFeature(data.features[0]) : null
        if (parcel) writeCache(parcel)
        return parcel
      })
      .catch(() => null)
      .finally(() => pending.delete(ref.id))
    pending.set(ref.id, promise)
  }
  return promise
}

// --- geometrie ----------------------------------------------------------------

function polygons(geometry: Parcel['geometry']): number[][][][] {
  return geometry.type === 'Polygon' ? [geometry.coordinates as number[][][]] : geometry.coordinates as number[][][][]
}

function inRing(x: number, y: number, ring: number[][]) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

export function containsPoint(geometry: Parcel['geometry'], lon: number, lat: number) {
  return polygons(geometry).some(rings => inRing(lon, lat, rings[0]) && !rings.slice(1).some(hole => inRing(lon, lat, hole)))
}

/** Gemiddelde van de buitenringen: genoeg voor een markeerpunt en afstand in de lijst. */
export function centerOf(parcels: Parcel[]): [number, number] | null {
  let x = 0, y = 0, n = 0
  for (const parcel of parcels) {
    for (const rings of polygons(parcel.geometry)) {
      for (const [lon, lat] of rings[0]) { x += lon; y += lat; n++ }
    }
  }
  return n ? [x / n, y / n] : null
}

export function formatArea(m2: number | undefined) {
  if (!m2) return ''
  return m2 >= 10000 ? `${(m2 / 10000).toLocaleString('nl-NL', { maximumFractionDigits: 2 })} ha` : `${Math.round(m2).toLocaleString('nl-NL')} m²`
}
