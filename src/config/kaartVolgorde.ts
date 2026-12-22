/**
 * Volgorde van de eigen lagen op de kaart (Bob, 22-12-2026: "lagen in een logische z-volgorde").
 * Van onder naar boven: kaarten en themalagen (< 100), labels (100), vlakken, lijnen, punten,
 * dan je eigen plek en gereedschap. Vlakken liggen dus nooit over punten heen.
 */
export const Z = {
  /** Percelen van je toestemmingen (vlakken). */
  toestemmingPercelen: 880,
  /** Geïmporteerde lagen: vlakken 900, lijnen 901, punten 902 (CustomLayerMarkers). */
  imports: 900,
  /** ARCHIS- en andere vondstenlagen (punten en bollen). */
  vondstenlagen: 903,
  /** Opgeslagen routes (lijnen). */
  routes: 920,
  /** De route die je nu opneemt. */
  routeOpname: 925,
  /** Eigen puntlagen, ook de eigenaren van toestemmingen. */
  eigenPunten: 950,
  /** Parkeerplek. */
  parkeren: 955,
  /** Mijn vondsten (lokaal). */
  vondsten: 960,
  /** Jouw GPS-plek. */
  gps: 1000,
  /** Meten ligt boven alles, behalve de perceelkiezer. */
  meten: 1010,
  /** Perceelkiezer bij een toestemming. */
  perceelkiezer: 1200,
} as const
