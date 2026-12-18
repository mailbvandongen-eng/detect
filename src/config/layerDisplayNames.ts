import { BESTEMMINGSPLAN_LAGEN } from '../utils/archeologieBestemming'
// Naam in beeld waar die afwijkt van de vaste laagsleutel. De sleutels blijven
// gelijk, zodat opgeslagen presets, instellingen en gedeelde lagen blijven werken.
const DISPLAY_NAMES: Record<string, string> = {
  ...Object.fromEntries(BESTEMMINGSPLAN_LAGEN.map(l => [l.laag, l.label])),
  // Deze lagen tonen de nieuwste AHN die er ligt (AHN6, AHN5 of AHN4).
  'AHN4 Hoogtekaart Kleur': 'AHN Hoogtekaart Kleur',
  'AHN4 Hillshade NL': 'AHN Hillshade',
  'AHN4 Multi-Hillshade NL': 'AHN Multi-Hillshade',
  'AHN4 Hillshade Kleur': 'AHN Hillshade Kleur',
  'Topotijdreis': 'Topotijdreis 1815–2015 (jaarschuif)',
}

export function layerDisplayName(key: string): string {
  return DISPLAY_NAMES[key] ?? key
}
