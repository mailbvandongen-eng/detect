/**
 * Alle basiskaarten op één plek. Precies één ervan staat aan; ze staan niet
 * in de transparantieregelaar. Een nieuwe basiskaart hier toevoegen en in
 * MapContainer aanmaken en registreren.
 */
export const BASE_LAYER_NAMES = [
  'Esri (licht)',
  'OpenStreetMap',
  'Luchtfoto',
  'Luchtfoto (BE)',
  'Satelliet (wereld)',
  'Hybride (wereld)',
] as const

/** Luchtfoto-basiskaarten: krijgen automatisch straat- en plaatsnamen erover. */
export const IMAGERY_BASE_LAYERS = ['Luchtfoto', 'Luchtfoto (BE)', 'Satelliet (wereld)', 'Hybride (wereld)'] as const

export function isBaseLayerName(name: string): boolean {
  return (BASE_LAYER_NAMES as readonly string[]).includes(name)
}
