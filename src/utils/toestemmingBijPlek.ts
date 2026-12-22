/**
 * Vondst en toestemming (Bob, 22-12-2026): bij het vastleggen van een vondst kijkt Detect of de plek
 * op een perceel ligt waarvoor je al toestemming hebt. Zo niet, dan kun je dat perceel meteen aan een
 * (nieuwe of bestaande) eigenaar koppelen. Dit bestand bevat alleen de pure logica (los te testen).
 */
import type { CustomPointLayer, CustomPoint } from '../store/customPointLayerStore'
import type { ParcelRef } from './kadasterParcels'
import { getPermissionParcels, isPermissionLayer } from './permissions'

export interface ToestemmingTreffer {
  layerId: string
  point: CustomPoint
  perceel: ParcelRef
}

/** De toestemming waarin dit perceel staat, of null. */
export function vindToestemming(layers: CustomPointLayer[], perceelId: string): ToestemmingTreffer | null {
  for (const layer of layers) {
    for (const point of layer.points) {
      const percelen = getPermissionParcels(point)
      const perceel = percelen?.find(p => p.id === perceelId)
      if (perceel) return { layerId: layer.id, point, perceel }
    }
  }
  return null
}

/** Alle eigenaren met een toestemming, op naam (voor de keuze "bestaande eigenaar"). */
export function eigenaren(layers: CustomPointLayer[]): { layerId: string; point: CustomPoint }[] {
  return layers.flatMap(layer => layer.points.filter(p => getPermissionParcels(p) !== null).map(point => ({ layerId: layer.id, point })))
    .sort((a, b) => a.point.name.localeCompare(b.point.name, 'nl'))
}

/** Lagen waar een vondst in mag: geen toestemmingenlagen en geen alleen-lezen buddylagen. */
export function vondstLagen(layers: CustomPointLayer[]): CustomPointLayer[] {
  return layers.filter(layer => !isPermissionLayer(layer) && layer.buddyRole !== 'read')
}

/** Percelen van een bestaande toestemming plus één nieuw perceel (zonder dubbelen). */
export function metPerceel(bestaand: ParcelRef[], nieuw: ParcelRef): ParcelRef[] {
  return bestaand.some(p => p.id === nieuw.id) ? bestaand : [...bestaand, nieuw]
}

/** Korte regel voor bij de vondst. */
export function toestemmingRegel(eigenaar: string, perceel: ParcelRef): string {
  return `Op toestemming van ${eigenaar} (perceel ${perceel.label})`
}
