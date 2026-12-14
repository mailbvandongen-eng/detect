/**
 * Carrousels: één knop die per tik de volgende stand van een reeks kiest.
 *  - Periode: Metaaldetectie en Steentijd.
 *  - Ondergrond: Geomorfologie, Reliëf, LiDAR en Hoogte.
 *  - Archis: ARCHIS-vondsten (metaal, steentijd, oude scherven).
 * De standen zijn van de gebruiker (2.46.0): standaard staan ze in src/config/carouselDefaults.ts,
 * een eigen samenstelling staat in presetStore.carrousels (lokaal + cloud-sync mee met de presets).
 * Elke carrousel schakelt alleen de lagen die in zijn eigen standen staan; die van de andere blijven staan.
 * Bewerken in het beheervenster is een concept: pas Opslaan bewaart het, anders gaat alles terug.
 * De uit-stand zet terug wat er vóór de carrousel stond.
 */
import { create } from 'zustand'
import { useLayerStore } from './layerStore'
import { useDatasetStore } from './datasetStore'
import { useCustomLayerStore } from './customLayerStore'
import { useCustomPointLayerStore } from './customPointLayerStore'
import { usePresetStore } from './presetStore'
import { registerCarouselReset } from './carouselReset'
import { EMPTY_FILTER, type DatasetFilter } from '../datasets/detectDataset'
import { VASTE_LAGEN } from '../datasets/vasteLagen'
import { BASE_LAYER_NAMES } from '../config/baseLayers'
import {
  CAROUSEL_IDS, CAROUSEL_NAMEN, CAROUSEL_VERSIE, STANDAARD_STANDEN, laagSleutel, standenVan,
  type CarouselId, type Stand, type StandLaag,
} from '../config/carouselDefaults'

export type { CarouselId, Stand, StandLaag }
export { CAROUSEL_NAMEN }
export const VASTE_IDS = VASTE_LAGEN.map(l => l.id)

const kopie = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

/** De standen van een carrousel nu: eigen samenstelling of standaard. */
export function standenNu(c: CarouselId): Stand[] {
  return standenVan(usePresetStore.getState().carrousels, c)
}

/** Haakje voor schermen: ververst bij elke wijziging van de samenstelling. */
export function useStanden(c: CarouselId): Stand[] {
  return usePresetStore(s => standenVan(s.carrousels, c))
}

export const heeftEigenSamenstelling = (c: CarouselId) => !!usePresetStore.getState().carrousels[c]

interface SnapLaag { aan: boolean; dekking?: number; filter?: DatasetFilter }
interface Snapshot { lagen: Record<string, SnapLaag>; basis: string | null }

const beheerd = (c: CarouselId): Map<string, StandLaag> => {
  const m = new Map<string, StandLaag>()
  for (const s of standenNu(c)) for (const l of s.lagen) if (!m.has(laagSleutel(l))) m.set(laagSleutel(l), l)
  return m
}

const leeg = <T,>(waarde: T) => Object.fromEntries(CAROUSEL_IDS.map(c => [c, waarde])) as Record<CarouselId, T>

/** Lagen die een andere carrousel nu nodig heeft. */
function gedeeldDoorAndere(c: CarouselId, sleutel: string): boolean {
  return CAROUSEL_IDS.some(o => {
    if (o === c) return false
    const id = useCarouselStore.getState().actief[o]
    const def = standenNu(o).find(s => s.id === id)
    return !!def && def.lagen.some(l => laagSleutel(l) === sleutel)
  })
}

function huidigeBasis(): string | null {
  const v = useLayerStore.getState().visible
  return (BASE_LAYER_NAMES as readonly string[]).find(n => v[n]) ?? null
}

function zetBasis(naam: string) {
  const L = useLayerStore.getState()
  for (const n of BASE_LAYER_NAMES) if (n !== naam && L.visible[n]) L.setLayerVisibility(n, false)
  if (!L.visible[naam]) L.setLayerVisibility(naam, true)
}

function leesLaag(l: Pick<StandLaag, 'soort' | 'id'>): SnapLaag {
  switch (l.soort) {
    case 'laag': { const L = useLayerStore.getState(); return { aan: !!L.visible[l.id], dekking: L.opacity[l.id] ?? 1 } }
    case 'vast': case 'dataset': { const d = useDatasetStore.getState().datasets.find(x => x.id === l.id); return { aan: !!d?.zichtbaar, filter: d?.filter } }
    case 'import': { const x = useCustomLayerStore.getState().layers.find(y => y.id === l.id); return { aan: !!x?.visible, dekking: x?.opacity ?? 1 } }
    case 'punten': { const x = useCustomPointLayerStore.getState().layers.find(y => y.id === l.id); return { aan: !!x?.visible } }
  }
}

function schrijfLaag(c: CarouselId, l: Pick<StandLaag, 'soort' | 'id'>, wil: { aan: boolean; dekking?: number; filter?: DatasetFilter }) {
  if (!wil.aan && gedeeldDoorAndere(c, laagSleutel(l))) return
  switch (l.soort) {
    case 'laag': {
      const L = useLayerStore.getState()
      if (typeof wil.dekking === 'number') L.setLayerOpacity(l.id, wil.dekking)
      if (!!L.visible[l.id] !== wil.aan) L.setLayerVisibility(l.id, wil.aan)
      return
    }
    case 'vast': case 'dataset': {
      const ds = useDatasetStore.getState()
      const meta = ds.datasets.find(d => d.id === l.id)
      if (!meta) return
      if (wil.filter) ds.setFilter(l.id, wil.filter)
      if (meta.zichtbaar !== wil.aan) ds.toggleVisibility(l.id)
      return
    }
    case 'import': {
      const s = useCustomLayerStore.getState()
      const x = s.layers.find(y => y.id === l.id)
      if (!x) return
      if (typeof wil.dekking === 'number') s.setOpacity(l.id, wil.dekking)
      if (x.visible !== wil.aan) s.toggleVisibility(l.id)
      return
    }
    case 'punten': {
      const s = useCustomPointLayerStore.getState()
      const x = s.layers.find(y => y.id === l.id)
      if (x && x.visible !== wil.aan) s.toggleVisibility(l.id)
    }
  }
}

/** Legt de stand van een laag vast vóórdat de carrousel hem aanraakt (alleen als dat nog niet gebeurd is). */
function zorgSnapshot(c: CarouselId, lagen: Iterable<StandLaag>) {
  const st = useCarouselStore.getState()
  const snap: Snapshot = st.voor[c] ?? { lagen: {}, basis: huidigeBasis() }
  let veranderd = !st.voor[c]
  for (const l of lagen) {
    const k = laagSleutel(l)
    if (!(k in snap.lagen)) { snap.lagen[k] = leesLaag(l); veranderd = true }
  }
  if (veranderd) useCarouselStore.setState(s => ({ voor: { ...s.voor, [c]: snap } }))
}

/** Laat staan wat de gebruiker zelf aan heeft: een laag die niet meer bestaat valt stil weg. */
function pasToe(c: CarouselId, stand: Stand) {
  const alles = beheerd(c)
  zorgSnapshot(c, alles.values())
  const inStand = new Set(stand.lagen.map(laagSleutel))
  // Eerst uit (geheugen vrij), dan aan.
  for (const [k, l] of alles) if (!inStand.has(k)) schrijfLaag(c, l, { aan: false })
  for (const l of stand.lagen) {
    schrijfLaag(c, l, {
      aan: true,
      dekking: l.soort === 'laag' || l.soort === 'import' ? (l.dekking ?? 1) : undefined,
      filter: l.soort === 'vast' ? { ...EMPTY_FILTER, perioden: l.perioden ?? [] } : undefined,
    })
  }
  const snap = useCarouselStore.getState().voor[c]
  if (stand.basis) { zetBasis(stand.basis); useCarouselStore.setState(s => ({ basisGezet: { ...s.basisGezet, [c]: true } })) }
  else if (useCarouselStore.getState().basisGezet[c] && snap?.basis) { zetBasis(snap.basis); useCarouselStore.setState(s => ({ basisGezet: { ...s.basisGezet, [c]: false } })) }
}

function zetCarrouselConfig(c: CarouselId, standen: Stand[] | null) {
  usePresetStore.setState(state => {
    const carrousels = { ...state.carrousels }
    if (standen) carrousels[c] = standen; else delete carrousels[c]
    // Altijd met versie: anders zou een nieuwe eigen samenstelling bij de volgende start het archief in gaan.
    carrousels.versie = CAROUSEL_VERSIE
    return { carrousels, updatedAt: Date.now() }
  })
}

let teller = 0
const nieuwId = () => `eigen-${Date.now().toString(36)}${(teller++).toString(36)}`

interface Ongedaan { c: CarouselId; standen: Stand[] | null; tekst: string }

interface CarouselState {
  actief: Record<CarouselId, string | null>
  voor: Record<CarouselId, Snapshot | null>
  basisGezet: Record<CarouselId, boolean>
  /** Welke carrousel in het beheervenster openstaat. */
  beheer: CarouselId | null
  /** Laatste weghaal-actie, voor Ongedaan maken in het beheervenster. */
  ongedaan: Ongedaan | null
  /** Samenstelling van vóór het bewerken; zolang dit er is, is er iets niet opgeslagen. */
  concept: { c: CarouselId; standen: Stand[] | null } | null
  /** Begin met bewerken (concept). */
  beginBewerking: (c: CarouselId) => void
  /** Wijzigingen bewaren. */
  bewaar: () => void
  /** Wijzigingen weggooien: alles terug zoals vóór het bewerken. */
  annuleer: () => void
  kies: (c: CarouselId, standId: string | null) => void
  volgende: (c: CarouselId) => void
  vorige: (c: CarouselId) => void
  /** Beheer. Elke wijziging past de actieve stand meteen toe. */
  hernoem: (c: CarouselId, standId: string, naam: string) => void
  verplaats: (c: CarouselId, standId: string, delta: -1 | 1) => void
  verwijderStand: (c: CarouselId, standId: string) => void
  voegStandToe: (c: CarouselId, bron: 'leeg' | 'huidige') => string
  voegLaagToe: (c: CarouselId, standId: string, laag: StandLaag) => void
  verwijderLaag: (c: CarouselId, standId: string, sleutel: string) => void
  zetDekking: (c: CarouselId, standId: string, sleutel: string, dekking: number) => void
  zetPerioden: (c: CarouselId, standId: string, sleutel: string, perioden: string[]) => void
  zetBasisVanStand: (c: CarouselId, standId: string, basis: string | null) => void
  terugNaarStandaard: (c: CarouselId) => void
  maakOngedaan: () => void
  sluitBeheer: () => void
  /** Beide carrousels uit zonder terug te zetten (na een preset, Reset of Ongedaan maken). */
  wis: () => void
}

/** Past een samenstelling aan en past de actieve stand opnieuw toe, zodat de kaart meeverandert. */
function wijzig(c: CarouselId, maak: (standen: Stand[]) => Stand[], ongedaanTekst?: string) {
  const voorheen = standenNu(c)
  const oudBeheerd = beheerd(c)
  const nieuw = maak(kopie(voorheen))
  if (ongedaanTekst) useCarouselStore.setState({ ongedaan: { c, standen: usePresetStore.getState().carrousels[c] ? kopie(voorheen) : null, tekst: ongedaanTekst } })
  zetCarrouselConfig(c, nieuw)
  herpas(c, oudBeheerd)
}

function herpas(c: CarouselId, oudBeheerd: Map<string, StandLaag>) {
  const st = useCarouselStore.getState()
  const id = st.actief[c]
  if (!id) return
  const standen = standenNu(c)
  const stand = standen.find(s => s.id === id)
  // Lagen die nergens meer in staan, gaan ook van de kaart.
  const nu = beheerd(c)
  for (const [k, l] of oudBeheerd) if (!nu.has(k)) schrijfLaag(c, l, { aan: false })
  if (!stand) {
    // De actieve stand is weg: naar de eerste die er is, of uit als er geen is.
    if (standen[0]) st.kies(c, standen[0].id); else st.kies(c, null)
    return
  }
  pasToe(c, stand)
}

export const useCarouselStore = create<CarouselState>()((set, get) => ({
  actief: leeg<string | null>(null),
  voor: leeg<Snapshot | null>(null),
  basisGezet: leeg(false),
  beheer: null,
  ongedaan: null,
  concept: null,

  beginBewerking: c => {
    if (get().concept) return
    set({ concept: { c, standen: usePresetStore.getState().carrousels[c] ? kopie(standenNu(c)) : null } })
  },

  bewaar: () => set({ concept: null, ongedaan: null }),

  annuleer: () => {
    const k = get().concept
    if (!k) return
    const oudBeheerd = beheerd(k.c)
    set({ concept: null, ongedaan: null })
    zetCarrouselConfig(k.c, k.standen)
    herpas(k.c, oudBeheerd)
  },

  kies: (c, standId) => {
    if (standId === null) {
      const snap = get().voor[c]
      const basisWasGezet = get().basisGezet[c]
      set(s => ({ actief: { ...s.actief, [c]: null }, voor: { ...s.voor, [c]: null }, basisGezet: { ...s.basisGezet, [c]: false } }))
      if (!snap) return
      const items = Object.entries(snap.lagen).map(([k, v]) => ({ k, v, l: { soort: k.slice(0, k.indexOf(':')) as StandLaag['soort'], id: k.slice(k.indexOf(':') + 1) } }))
      // Eerst uit (geheugen vrij), dan aan.
      items.filter(i => !i.v.aan).forEach(i => schrijfLaag(c, i.l, i.v))
      items.filter(i => i.v.aan).forEach(i => schrijfLaag(c, i.l, i.v))
      if (basisWasGezet && snap.basis) zetBasis(snap.basis)
      return
    }
    const def = standenNu(c).find(s => s.id === standId)
    if (!def) return
    set(s => ({ actief: { ...s.actief, [c]: standId } }))
    pasToe(c, def)
  },

  volgende: c => {
    const standen = standenNu(c)
    if (standen.length === 0) return
    const nu = standen.findIndex(s => s.id === get().actief[c])
    get().kies(c, standen[(nu + 1) % standen.length].id)
  },

  vorige: c => {
    const standen = standenNu(c)
    if (standen.length === 0) return
    const nu = standen.findIndex(s => s.id === get().actief[c])
    get().kies(c, standen[(nu <= 0 ? standen.length : nu) - 1].id)
  },

  hernoem: (c, standId, naam) => {
    const n = naam.trim().slice(0, 24)
    if (!n) return
    wijzig(c, standen => standen.map(s => s.id === standId ? { ...s, naam: n } : s))
  },

  verplaats: (c, standId, delta) => wijzig(c, standen => {
    const i = standen.findIndex(s => s.id === standId), j = i + delta
    if (i < 0 || j < 0 || j >= standen.length) return standen
    const [x] = standen.splice(i, 1); standen.splice(j, 0, x)
    return standen
  }),

  verwijderStand: (c, standId) => wijzig(c, standen => standen.filter(s => s.id !== standId), 'Stand verwijderd'),

  voegStandToe: (c, bron) => {
    const id = nieuwId()
    const standen = standenNu(c)
    let naam = `Stand ${standen.length + 1}`
    while (standen.some(s => s.naam === naam)) naam += '+'
    const stand: Stand = { id, naam, lagen: [] }
    if (bron === 'huidige') {
      const L = useLayerStore.getState()
      const basisNamen = new Set<string>(BASE_LAYER_NAMES)
      for (const [n, aan] of Object.entries(L.visible)) {
        if (aan && !basisNamen.has(n) && n !== 'Labels Overlay' && n !== 'Mijn Vondsten') stand.lagen.push({ soort: 'laag', id: n, dekking: L.opacity[n] ?? 1 })
      }
      for (const d of useDatasetStore.getState().datasets) if (d.zichtbaar) stand.lagen.push(d.vast ? { soort: 'vast', id: d.id, perioden: [...d.filter.perioden] } : { soort: 'dataset', id: d.id, naam: d.naam })
      for (const x of useCustomLayerStore.getState().layers) if (x.visible) stand.lagen.push({ soort: 'import', id: x.id, dekking: x.opacity, naam: x.name })
      for (const x of useCustomPointLayerStore.getState().layers) if (x.visible && !x.archived) stand.lagen.push({ soort: 'punten', id: x.id, naam: x.name })
      const b = huidigeBasis()
      if (b) stand.basis = b
    }
    wijzig(c, s => [...s, stand])
    return id
  },

  voegLaagToe: (c, standId, laag) => wijzig(c, standen => standen.map(s => {
    if (s.id !== standId || s.lagen.some(x => laagSleutel(x) === laagSleutel(laag))) return s
    const nieuw: StandLaag = { ...laag }
    if ((nieuw.soort === 'laag' || nieuw.soort === 'import') && typeof nieuw.dekking !== 'number') {
      nieuw.dekking = nieuw.soort === 'laag' ? (useLayerStore.getState().opacity[nieuw.id] ?? 1) : (useCustomLayerStore.getState().layers.find(y => y.id === nieuw.id)?.opacity ?? 1)
    }
    if (nieuw.soort === 'vast' && !nieuw.perioden) nieuw.perioden = []
    return { ...s, lagen: [...s.lagen, nieuw] }
  })),

  verwijderLaag: (c, standId, sleutel) => wijzig(c, standen => standen.map(s => s.id === standId ? { ...s, lagen: s.lagen.filter(l => laagSleutel(l) !== sleutel) } : s), 'Laag verwijderd'),

  zetDekking: (c, standId, sleutel, dekking) => wijzig(c, standen => standen.map(s => s.id === standId
    ? { ...s, lagen: s.lagen.map(l => laagSleutel(l) === sleutel ? { ...l, dekking: Math.min(1, Math.max(0, dekking)) } : l) } : s)),

  zetPerioden: (c, standId, sleutel, perioden) => wijzig(c, standen => standen.map(s => s.id === standId
    ? { ...s, lagen: s.lagen.map(l => laagSleutel(l) === sleutel ? { ...l, perioden } : l) } : s)),

  zetBasisVanStand: (c, standId, basis) => wijzig(c, standen => standen.map(s => {
    if (s.id !== standId) return s
    const { basis: _oud, ...rest } = s
    return basis ? { ...rest, basis } : rest
  })),

  terugNaarStandaard: c => {
    const oudBeheerd = beheerd(c)
    set({ ongedaan: { c, standen: usePresetStore.getState().carrousels[c] ? kopie(standenNu(c)) : null, tekst: 'Terug naar standaard' } })
    zetCarrouselConfig(c, null)
    // Is de actieve stand er niet meer, dan kiest herpas de eerste.
    herpas(c, oudBeheerd)
  },

  maakOngedaan: () => {
    const o = get().ongedaan
    if (!o) return
    const oudBeheerd = beheerd(o.c)
    set({ ongedaan: null })
    zetCarrouselConfig(o.c, o.standen)
    herpas(o.c, oudBeheerd)
  },

  sluitBeheer: () => { get().annuleer(); set({ beheer: null, ongedaan: null }) },

  wis: () => set({ actief: leeg<string | null>(null), voor: leeg<Snapshot | null>(null), basisGezet: leeg(false) }),
}))

registerCarouselReset(() => useCarouselStore.getState().wis())

// Voor tests en andere onderdelen: de standaardstanden en een samenstelling lezen.
export { STANDAARD_STANDEN }
