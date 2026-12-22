/**
 * Meten zoals Google Maps (22-12-2026): een vizier in het midden, punten toevoegen, de afstand
 * loopt live mee tot het vizier. Hier alleen de rekenkant, zodat die los te testen is.
 * Coördinaten in de kaartprojectie (EPSG:3857); lengte langs het aardoppervlak (ol/sphere).
 */
import { getLength } from 'ol/sphere'
import { LineString } from 'ol/geom'

export type Punt = [number, number]

/** Lengte in meters langs een reeks punten; minder dan 2 punten is 0. */
export function lengteVan(punten: Punt[]): number {
  if (punten.length < 2) return 0
  return getLength(new LineString(punten), { projection: 'EPSG:3857' })
}

/** Totaal tot het vizier: alle vaste punten plus het stuk naar het vizier (als er al een punt is). */
export function totaalTotVizier(punten: Punt[], vizier: Punt | null): number {
  return lengteVan(vizier && punten.length ? [...punten, vizier] : punten)
}

/** Nederlandse notatie: onder 10 m één decimaal, tot 1 km hele meters, daarboven km met twee decimalen. */
export function formatAfstand(m: number): string {
  if (!Number.isFinite(m) || m <= 0) return '0 m'
  if (m < 10) return `${m.toFixed(1).replace('.', ',')} m`
  if (m < 1000) return `${Math.round(m)} m`
  return `${(m / 1000).toFixed(2).replace('.', ',')} km`
}
