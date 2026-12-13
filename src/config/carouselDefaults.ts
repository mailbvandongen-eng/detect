/**
 * Carrousels: gegevensmodel en standaardstanden. Zuivere gegevens, zonder stores,
 * zodat presetStore (bewaren, cloud-sync, omzetten van oude eigen versies) en
 * carouselStore (toepassen) hem allebei kunnen gebruiken.
 *
 *  - Periode: vondsten, monumenten en periodekaarten (Steentijd tot Nieuwe tijd).
 *  - Ondergrond: reliëf, bodem, stuifzand en veen.
 */
export type CarouselId = 'periode' | 'ondergrond'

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

export const CAROUSEL_IDS: CarouselId[] = ['periode', 'ondergrond']
export const CAROUSEL_NAMEN: Record<CarouselId, string> = { periode: 'Periode', ondergrond: 'Ondergrond' }

export const laagSleutel = (l: Pick<StandLaag, 'soort' | 'id'>) => `${l.soort}:${l.id}`

const STEEN = ['Paleolithicum', 'Mesolithicum', 'Neolithicum']
const STEENTIJD = 'vast:archis-steentijd', METAAL = 'vast:archis-metaal', AW_OUD = 'vast:archis-aardewerk-vroeg', AW_NIEUW = 'vast:archis-aardewerk-laat', BOT = 'vast:archis-verbrand-bot'

const l = (id: string, dekking: number): StandLaag => ({ soort: 'laag', id, dekking })
const v = (id: string, perioden: string[]): StandLaag => ({ soort: 'vast', id, perioden })
const AMK = l('AMK Monumenten', 0.6)

/**
 * Per periode alleen lagen die in Detect echt bestaan. Metaal begint bij de bronstijd
 * (in de steentijd is er geen metaal). Paleokaarten: jaartal van de RCE-kaart bij de periode.
 */
export const PERIODE_STANDEN: Stand[] = [
  { id: 'steentijd', naam: 'Steentijd', lagen: [AMK, l('Stuifzand actief', 0.85), l('Hunebedden', 1), l('Paleokaart 5500 v.Chr.', 0.5), v(STEENTIJD, STEEN), v(AW_OUD, STEEN), v(BOT, STEEN)] },
  { id: 'bronstijd', naam: 'Bronstijd', lagen: [AMK, l('Grafheuvels', 1), l('Paleokaart 1500 v.Chr.', 0.5), v(METAAL, ['Bronstijd']), v(AW_OUD, ['Bronstijd']), v(BOT, ['Bronstijd'])] },
  { id: 'ijzertijd', naam: 'IJzertijd', lagen: [AMK, l('Paleokaart 500 v.Chr.', 0.5), v(METAAL, ['IJzertijd']), v(AW_OUD, ['IJzertijd']), v(BOT, ['IJzertijd'])] },
  { id: 'romeins', naam: 'Romeins', lagen: [AMK, l('Romeinse wegen (regio)', 1), l('Romeinse Forten', 1), l('Paleokaart 100 n.Chr.', 0.5), v(METAAL, ['Romeinse tijd']), v(AW_OUD, ['Romeinse tijd'])] },
  { id: 'vroege-me', naam: 'Vroege ME', lagen: [AMK, l('Paleokaart 800 n.Chr.', 0.5), v(METAAL, ['Vroege middeleeuwen']), v(AW_NIEUW, ['Vroege middeleeuwen'])] },
  { id: 'late-me', naam: 'Late ME', lagen: [AMK, l('Kastelen', 1), v(METAAL, ['Late middeleeuwen']), v(AW_NIEUW, ['Late middeleeuwen'])] },
  { id: 'nieuwe-tijd', naam: 'Nieuwe tijd', lagen: [AMK, l('TMK 1850', 0.55), l('Bonnebladen 1900', 0.5), v(METAAL, ['Nieuwe tijd']), v(AW_NIEUW, ['Nieuwe tijd'])] },
]

const MULTI = 'AHN4 Multi-Hillshade NL', HOOGTE = 'AHN4 Hoogtekaart Kleur', HILL = 'AHN4 Hillshade NL'
export const ONDERGROND_STANDEN: Stand[] = [
  { id: 'relief', naam: 'Reliëf', lagen: [l(HOOGTE, 0.5), l(MULTI, 0.5), l('Geomorfologie', 0.5)] },
  { id: 'lidar', naam: 'LiDAR', lagen: [l(MULTI, 1)] },
  { id: 'hoogte', naam: 'Hoogte', lagen: [l(HOOGTE, 1)] },
  { id: 'geomorfologie', naam: 'Geomorf.', lagen: [l(HILL, 0.6), l('Geomorfologie', 0.6)] },
  { id: 'bodem', naam: 'Bodem', lagen: [l(HILL, 0.6), l('Bodemkaart', 0.6)] },
  { id: 'stuifzand', naam: 'Stuifzand', lagen: [l(HILL, 0.6), l('Stuifzand rond 1900', 0.7), l('Stuifzandrelict', 0.8), l('Stuifzand gefixeerd', 0.8), l('Stuifzand actief', 0.85)] },
  { id: 'veen', naam: 'Veen', lagen: [l('Bodemkaart', 0.6), l('Veengebieden', 0.7)] },
]

export const STANDAARD_STANDEN: Record<CarouselId, Stand[]> = { periode: PERIODE_STANDEN, ondergrond: ONDERGROND_STANDEN }

export type CarouselConfig = Partial<Record<CarouselId, Stand[]>>

const kopie = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

/** De standen van een carrousel: de eigen samenstelling, anders de standaard. */
export function standenVan(cfg: CarouselConfig | undefined, c: CarouselId): Stand[] {
  return cfg?.[c] ?? STANDAARD_STANDEN[c]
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
