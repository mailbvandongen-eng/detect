/**
 * Carrousels: gegevensmodel en standaardstanden. Zuivere gegevens, zonder stores,
 * zodat presetStore (bewaren, cloud-sync, omzetten van oude eigen versies) en
 * carouselStore (toepassen) hem allebei kunnen gebruiken.
 *
 *  - Periode: Metaaldetectie en Steentijd (Bob, 14 dec 2026).
 *  - Ondergrond: Geomorfologie, Reliëf, LiDAR en Hoogte.
 *  - Archis: ARCHIS-vondsten (metaal, steentijd, oude scherven).
 */
export type CarouselId = 'periode' | 'ondergrond' | 'archis'

/** laag = kaartlaag uit het laagregister; vast = vaste ARCHIS-laag; import = geïmporteerde kaart;
 *  dataset = eigen vondstenlaag (import); punten = eigen puntenlaag. */
export type StandLaagSoort = 'laag' | 'vast' | 'import' | 'dataset' | 'punten'

export interface StandLaag {
  soort: StandLaagSoort
  /** Laagnaam (laag) of id van de laag. */
  id: string
  /** Transparantie: 1 = dekkend. Alleen voor laag en import. */
  dekking?: number
  /** Hoofdperioden voor het filter (alleen vast); leeg = alles. */
  perioden?: string[]
  /** Naam bij het toevoegen, voor als de laag later is verdwenen. */
  naam?: string
}

export interface Stand {
  id: string
  naam: string
  lagen: StandLaag[]
  /** Basiskaart voor deze stand; leeg = basiskaart blijft zoals hij is. */
  basis?: string
}

export const CAROUSEL_IDS: CarouselId[] = ['periode', 'ondergrond', 'archis']
export const CAROUSEL_NAMEN: Record<CarouselId, string> = { periode: 'Periode', ondergrond: 'Ondergrond', archis: 'Archis' }

export const laagSleutel = (l: Pick<StandLaag, 'soort' | 'id'>) => `${l.soort}:${l.id}`

const STEENTIJD = 'vast:archis-steentijd', METAAL = 'vast:archis-metaal', AW_OUD = 'vast:archis-aardewerk-vroeg'

const l = (id: string, dekking: number): StandLaag => ({ soort: 'laag', id, dekking })
const v = (id: string): StandLaag => ({ soort: 'vast', id, perioden: [] })

/** Bob, 14 dec 2026: twee hoofdstanden. */
export const PERIODE_STANDEN: Stand[] = [
  { id: 'metaaldetectie', naam: 'Metaaldetectie', basis: 'Esri (licht)', lagen: [l('AMK Monumenten', 0.6), l('Romeinse wegen (regio)', 1), l('Gewaspercelen', 0.6)] },
  { id: 'steentijd', naam: 'Steentijd', lagen: [l('Hunebedden', 1), l('Grafheuvels', 1), l('Terpen', 1), l('Stuifzand rond 1900', 0.7), l('Stuifzandrelict', 0.8), l('Stuifzand gefixeerd', 0.8), l('Stuifzand actief', 0.85)] },
]

const MULTI = 'AHN4 Multi-Hillshade NL', HOOGTE = 'AHN4 Hoogtekaart Kleur', HILL = 'AHN4 Hillshade NL'
export const ONDERGROND_STANDEN: Stand[] = [
  { id: 'geomorfologie', naam: 'Geomorfologie', lagen: [l(HILL, 0.6), l('Geomorfologie', 0.6)] },
  { id: 'relief', naam: 'Reliëf', lagen: [l(HOOGTE, 0.5), l(MULTI, 0.5), l('Geomorfologie', 0.5)] },
  { id: 'lidar', naam: 'LiDAR', lagen: [l(MULTI, 1)] },
  { id: 'hoogte', naam: 'Hoogte', lagen: [l(HOOGTE, 1)] },
]

/** ARCHIS-vondsten van heel Nederland, alle perioden (filter per laag aan te passen). */
export const ARCHIS_STANDEN: Stand[] = [
  { id: 'metaal', naam: 'Metaal', lagen: [v(METAAL)] },
  { id: 'steentijd', naam: 'Steentijd', lagen: [v(STEENTIJD)] },
  { id: 'metaal-scherven', naam: 'Metaal + scherven', lagen: [v(METAAL), v(AW_OUD)] },
  { id: 'alles', naam: 'Steentijd + scherven + metaal', lagen: [v(STEENTIJD), v(AW_OUD), v(METAAL)] },
]

export const STANDAARD_STANDEN: Record<CarouselId, Stand[]> = { periode: PERIODE_STANDEN, ondergrond: ONDERGROND_STANDEN, archis: ARCHIS_STANDEN }

export type CarouselConfig = Partial<Record<CarouselId, Stand[]>> & {
  /** 2 = indeling van 14 dec 2026 (Metaaldetectie/Steentijd, vier ondergronden, Archis). */
  versie?: number
  /** Eigen samenstelling van vóór de nieuwe indeling, bewaard voor als Bob iets terug wil. */
  archief?: Partial<Record<CarouselId, Stand[]>>
}

/** Huidige versie van de standaardindeling. */
export const CAROUSEL_VERSIE = 2

const kopie = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

/** De standen van een carrousel: de eigen samenstelling, anders de standaard. */
export function standenVan(cfg: CarouselConfig | undefined, c: CarouselId): Stand[] {
  return cfg?.[c] ?? STANDAARD_STANDEN[c]
}

/**
 * Standen die alleen in de oude indeling (vóór 14 dec 2026) voorkwamen. Een samenstelling met
 * twee of meer daarvan is de oude indeling, ook als er al een nieuw versienummer op staat
 * (dat kon tot 2.55.2: opslaan op een toestel met de oude lijst zette versie 2 erop).
 */
const ALLEEN_OUD: Partial<Record<CarouselId, string[]>> = {
  periode: ['bronstijd', 'ijzertijd', 'romeins', 'vroege me', 'vroege-me', 'late me', 'late-me', 'nieuwe tijd', 'nieuwe-tijd'],
  ondergrond: ['bodem', 'stuifzand', 'veen'],
}

/** Staat er in deze carrousel nog de oude indeling? */
export function isOudeIndeling(c: CarouselId, standen: Stand[] | undefined): boolean {
  const oud = ALLEEN_OUD[c]
  if (!oud || !standen) return false
  return standen.filter(s => oud.includes(s.id.toLowerCase()) || oud.includes(s.naam.toLowerCase())).length >= 2
}

/** Moet deze opgeslagen samenstelling nog worden omgezet naar de huidige indeling? */
export function moetOmzetten(waarde: unknown): boolean {
  if (!waarde || typeof waarde !== 'object') return false
  const w = waarde as CarouselConfig
  if ((typeof w.versie === 'number' ? w.versie : 1) < CAROUSEL_VERSIE) return true
  return (['periode', 'ondergrond'] as const).some(c => Array.isArray(w[c]) && isOudeIndeling(c, w[c]))
}

/** Maakt van onbekende (cloud)gegevens een geldige samenstelling; onbruikbare delen vervallen. */
export function normaliseerCarrousels(waarde: unknown): CarouselConfig {
  const uit: CarouselConfig = {}
  if (!waarde || typeof waarde !== 'object') return uit
  for (const c of CAROUSEL_IDS) {
    const lijst = (waarde as Record<string, unknown>)[c]
    if (!Array.isArray(lijst)) continue
    const ids = new Set<string>()
    const standen: Stand[] = []
    for (const s of lijst as Partial<Stand>[]) {
      if (!s || typeof s.id !== 'string' || typeof s.naam !== 'string' || ids.has(s.id)) continue
      ids.add(s.id)
      const sleutels = new Set<string>()
      const lagen: StandLaag[] = []
      for (const x of Array.isArray(s.lagen) ? s.lagen : []) {
        if (!x || typeof x.id !== 'string' || !['laag', 'vast', 'import', 'dataset', 'punten'].includes(x.soort)) continue
        if (sleutels.has(laagSleutel(x))) continue
        sleutels.add(laagSleutel(x))
        lagen.push({
          soort: x.soort, id: x.id,
          ...(typeof x.dekking === 'number' ? { dekking: Math.min(1, Math.max(0, x.dekking)) } : {}),
          ...(Array.isArray(x.perioden) ? { perioden: x.perioden.filter(p => typeof p === 'string') } : {}),
          ...(typeof x.naam === 'string' ? { naam: x.naam } : {}),
        })
      }
      standen.push({ id: s.id, naam: s.naam, lagen, ...(typeof s.basis === 'string' && s.basis ? { basis: s.basis } : {}) })
    }
    // Een samenstelling zonder standen telt als bewust leeg; die blijft zo.
    uit[c] = standen
  }
  const w = waarde as { versie?: unknown; archief?: unknown }
  const versie = typeof w.versie === 'number' ? w.versie : 1
  if (w.archief && typeof w.archief === 'object') uit.archief = kopie(w.archief) as CarouselConfig['archief']
  if (versie < CAROUSEL_VERSIE) {
    // Nieuwe indeling (14 dec 2026): Periode en Ondergrond terug naar de nieuwe standaard.
    // De oude eigen samenstelling gaat het archief in, niets gaat verloren.
    const oud: Partial<Record<CarouselId, Stand[]>> = { ...(uit.archief ?? {}) }
    for (const c of ['periode', 'ondergrond'] as const) if (uit[c]) { oud[c] = uit[c]; delete uit[c] }
    if (Object.keys(oud).length) uit.archief = oud
  }
  // Oude indeling met een nieuw versienummer: ook naar het archief (een al bewaard archief blijft).
  for (const c of ['periode', 'ondergrond'] as const) {
    if (!isOudeIndeling(c, uit[c])) continue
    uit.archief = { ...(uit.archief ?? {}), [c]: uit.archief?.[c] ?? uit[c] }
    delete uit[c]
  }
  uit.versie = CAROUSEL_VERSIE
  return kopie(uit)
}

/** Eén stand uit een oude eigen versie (verborgen preset stand-<carrousel>-<stand>). */
interface OudeEigenStand {
  id: string
  layers?: string[]
  layerOpacities?: Record<string, number>
  vasteLagen?: string[]
  vasteFilters?: Record<string, string[]>
}

const OUD_ID = /^stand-(periode|ondergrond)-(.+)$/

/**
 * Zet oude eigen versies per stand (2.44/2.45) om in een carrouselsamenstelling.
 * De standaardstanden blijven staan; de aangepaste stand krijgt de eigen lagen.
 * Geeft de presets zonder die oude eigen versies terug. Niets gaat verloren: elke
 * laag, dekking en periodefilter van de eigen versie staat in de nieuwe stand.
 */
export function zetOudeEigenStandenOm<P extends OudeEigenStand>(presets: P[], cfg: CarouselConfig): { presets: P[]; carrousels: CarouselConfig; omgezet: number } {
  const oud = presets.filter(p => OUD_ID.test(p.id))
  if (oud.length === 0) return { presets, carrousels: cfg, omgezet: 0 }
  const carrousels: CarouselConfig = kopie(cfg)
  const klaar = new Set<string>()
  for (const p of oud) {
    const m = OUD_ID.exec(p.id)!
    const c = m[1] as CarouselId, standId = m[2]
    const standen = carrousels[c] ?? kopie(STANDAARD_STANDEN[c])
    const i = standen.findIndex(s => s.id === standId)
    if (i < 0) continue
    const lagen: StandLaag[] = [
      ...(p.layers ?? []).map(n => ({ soort: 'laag' as const, id: n, dekking: p.layerOpacities?.[n] ?? standen[i].lagen.find(x => x.soort === 'laag' && x.id === n)?.dekking ?? 1 })),
      ...(p.vasteLagen ?? []).map(id => ({ soort: 'vast' as const, id, perioden: p.vasteFilters?.[id] ?? [] })),
    ]
    standen[i] = { ...standen[i], lagen }
    carrousels[c] = standen
    klaar.add(p.id)
  }
  return { presets: presets.filter(p => !klaar.has(p.id)), carrousels, omgezet: klaar.size }
}
