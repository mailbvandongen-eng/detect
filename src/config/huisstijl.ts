/**
 * Detect-huisstijl: één plek voor de vaste kleuren die niet uit het thema komen,
 * en de lijst van themakleuren (CSS-variabelen in src/style.css) met uitleg.
 * De stijlpagina (detectapp.nl/?stijl) laat dit allemaal naast elkaar zien.
 */
export { BASIS_KLEUREN as LAAG_KLEUREN } from '../utils/color'

/** Carrouselknoppen: Tailwind-klassen (aan = gevuld, uit = alleen het icoon in kleur). */
export const CAROUSEL_KLEUREN = {
  amber: { naam: 'Periode', aan: 'bg-amber-700', uit: 'text-amber-700', hex: '#b45309' },
  emerald: { naam: 'Ondergrond', aan: 'bg-emerald-700', uit: 'text-emerald-700', hex: '#047857' },
  indigo: { naam: 'Archis', aan: 'bg-indigo-700', uit: 'text-indigo-700', hex: '#4338ca' },
} as const

/** Losse vaste kleuren in de app. */
export const VASTE_KLEUREN = [
  { naam: 'Nieuwe versie (bolletje en knop)', hex: '#f97316' },
  { naam: 'Geselecteerd perceel (oplichten)', hex: '#facc15' },
  { naam: 'Icoon: goud (gemeten in het icoon)', hex: '#d3a23f' },
  { naam: 'Icoon: donkere aarde (gemeten in het icoon)', hex: '#442d18' },
]

/** Themakleuren: CSS-variabele en waar hij voor dient. */
export const THEMA_TOKENS = [
  { naam: '--detect-accent', uitleg: 'Accent: kopbalk, hoofdknop, schakelaar' },
  { naam: '--detect-accent-hover', uitleg: 'Accent bij aanraken' },
  { naam: '--detect-accent-soft', uitleg: 'Licht vlak achter een gekozen regel' },
  { naam: '--detect-accent-text', uitleg: 'Tekst en iconen in accentkleur' },
  { naam: '--detect-window-surface', uitleg: 'Achtergrond van vensters' },
  { naam: '--detect-window-subtle', uitleg: 'Zacht vlak in vensters' },
  { naam: '--detect-window-text', uitleg: 'Gewone tekst' },
  { naam: '--detect-window-muted', uitleg: 'Bijtekst' },
  { naam: '--detect-window-border', uitleg: 'Randen en scheidingslijnen' },
]

export const THEMAS = [
  { id: 'blue', naam: 'Detect-blauw' },
  { id: 'forest', naam: 'Bosgroen' },
  { id: 'earth', naam: 'Aardetint' },
  { id: 'purple', naam: 'Paars' },
] as const
