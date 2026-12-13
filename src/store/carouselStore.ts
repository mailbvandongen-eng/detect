/**
 * Carrousels: één knop die per tik de volgende stand van een reeks kiest.
 *  - Periode: vondsten, monumenten en periodekaarten (Steentijd tot Nieuwe tijd).
 *  - Ondergrond: reliëf, bodem, stuifzand en veen.
 * Elke carrousel schakelt alleen zijn eigen lagen; die van de ander blijven staan.
 * De uit-stand zet terug wat er vóór de carrousel stond. Een eigen versie van een stand
 * wordt opgeslagen als verborgen preset (id stand-<carrousel>-<stand>), zodat opslag
 * en cloud-sync van presets ongewijzigd werken.
 */
import { create } from 'zustand'
import { useLayerStore } from './layerStore'
import { useDatasetStore } from './datasetStore'
import { usePresetStore, eigenStandId, type Preset } from './presetStore'
import { registerCarouselReset } from './carouselReset'
import { EMPTY_FILTER, type DatasetFilter } from '../datasets/detectDataset'
import { VASTE_LAGEN } from '../datasets/vasteLagen'

export type CarouselId = 'periode' | 'ondergrond'

export interface StandDef {
  id: string
  /** Korte naam, op de knop. */
  naam: string
  /** Laag → dekking. */
  lagen: Record<string, number>
  /** Vaste ARCHIS-laag → hoofdperioden voor het filter (leeg = alles). */
  vaste?: Record<string, string[]>
}

const STEEN = ['Paleolithicum', 'Mesolithicum', 'Neolithicum']
const AMK = { 'AMK Monumenten': 0.6 }
const STEENTIJD = 'vast:archis-steentijd', METAAL = 'vast:archis-metaal', AW_OUD = 'vast:archis-aardewerk-vroeg', AW_NIEUW = 'vast:archis-aardewerk-laat', BOT = 'vast:archis-verbrand-bot'

/**
 * Per periode alleen lagen die in Detect echt bestaan. Metaal begint bij de bronstijd
 * (in de steentijd is er geen metaal). Paleokaarten: jaartal van de RCE-kaart bij de periode.
 */
export const PERIODE_STANDEN: StandDef[] = [
  { id: 'steentijd', naam: 'Steentijd', lagen: { ...AMK, 'Stuifzand actief': 0.85, 'Hunebedden': 1, 'Paleokaart 5500 v.Chr.': 0.5 },
    vaste: { [STEENTIJD]: STEEN, [AW_OUD]: STEEN, [BOT]: STEEN } },
  { id: 'bronstijd', naam: 'Bronstijd', lagen: { ...AMK, 'Grafheuvels': 1, 'Paleokaart 1500 v.Chr.': 0.5 },
    vaste: { [METAAL]: ['Bronstijd'], [AW_OUD]: ['Bronstijd'], [BOT]: ['Bronstijd'] } },
  { id: 'ijzertijd', naam: 'IJzertijd', lagen: { ...AMK, 'Paleokaart 500 v.Chr.': 0.5 },
    vaste: { [METAAL]: ['IJzertijd'], [AW_OUD]: ['IJzertijd'], [BOT]: ['IJzertijd'] } },
  { id: 'romeins', naam: 'Romeins', lagen: { ...AMK, 'Romeinse wegen (regio)': 1, 'Romeinse Forten': 1, 'Paleokaart 100 n.Chr.': 0.5 },
    vaste: { [METAAL]: ['Romeinse tijd'], [AW_OUD]: ['Romeinse tijd'] } },
  { id: 'vroege-me', naam: 'Vroege ME', lagen: { ...AMK, 'Paleokaart 800 n.Chr.': 0.5 },
    vaste: { [METAAL]: ['Vroege middeleeuwen'], [AW_NIEUW]: ['Vroege middeleeuwen'] } },
  { id: 'late-me', naam: 'Late ME', lagen: { ...AMK, 'Kastelen': 1 },
    vaste: { [METAAL]: ['Late middeleeuwen'], [AW_NIEUW]: ['Late middeleeuwen'] } },
  { id: 'nieuwe-tijd', naam: 'Nieuwe tijd', lagen: { ...AMK, 'TMK 1850': 0.55, 'Bonnebladen 1900': 0.5 },
    vaste: { [METAAL]: ['Nieuwe tijd'], [AW_NIEUW]: ['Nieuwe tijd'] } },
]

const MULTI = 'AHN4 Multi-Hillshade NL', HOOGTE = 'AHN4 Hoogtekaart Kleur', HILL = 'AHN4 Hillshade NL'
export const ONDERGROND_STANDEN: StandDef[] = [
  { id: 'relief', naam: 'Reliëf', lagen: { [HOOGTE]: 0.5, [MULTI]: 0.5, 'Geomorfologie': 0.5 } },
  { id: 'lidar', naam: 'LiDAR', lagen: { [MULTI]: 1 } },
  { id: 'hoogte', naam: 'Hoogte', lagen: { [HOOGTE]: 1 } },
  { id: 'geomorfologie', naam: 'Geomorf.', lagen: { [HILL]: 0.6, 'Geomorfologie': 0.6 } },
  { id: 'bodem', naam: 'Bodem', lagen: { [HILL]: 0.6, 'Bodemkaart': 0.6 } },
  { id: 'stuifzand', naam: 'Stuifzand', lagen: { [HILL]: 0.6, 'Stuifzand rond 1900': 0.7, 'Stuifzandrelict': 0.8, 'Stuifzand gefixeerd': 0.8, 'Stuifzand actief': 0.85 } },
  { id: 'veen', naam: 'Veen', lagen: { 'Bodemkaart': 0.6, 'Veengebieden': 0.7 } },
]

export const CAROUSELS: Record<CarouselId, { standen: StandDef[]; naam: string }> = {
  periode: { standen: PERIODE_STANDEN, naam: 'Periode' },
  ondergrond: { standen: ONDERGROND_STANDEN, naam: 'Ondergrond' },
}

const beheerd = (c: CarouselId) => new Set(CAROUSELS[c].standen.flatMap(s => Object.keys(s.lagen)))
export const VASTE_IDS = VASTE_LAGEN.map(l => l.id)

interface Snapshot {
  lagen: Record<string, { visible: boolean; opacity: number }>
  vaste: Record<string, { zichtbaar: boolean; filter: DatasetFilter }>
}

interface Effectief { lagen: Record<string, number>; vaste: Record<string, string[]> }

function eigenPreset(c: CarouselId, standId: string): Preset | undefined {
  const id = eigenStandId(c, standId)
  return usePresetStore.getState().presets.find(p => p.id === id)
}

/** De eigen versie van de gebruiker, anders de standaard. */
function effectief(c: CarouselId, def: StandDef): Effectief {
  const eigen = eigenPreset(c, def.id)
  if (!eigen) return { lagen: def.lagen, vaste: def.vaste ?? {} }
  const lagen: Record<string, number> = {}
  for (const naam of eigen.layers) if (beheerd(c).has(naam)) lagen[naam] = eigen.layerOpacities?.[naam] ?? def.lagen[naam] ?? 1
  const vaste: Record<string, string[]> = {}
  if (c === 'periode') for (const id of eigen.vasteLagen ?? []) vaste[id] = eigen.vasteFilters?.[id] ?? []
  return { lagen, vaste }
}

interface CarouselState {
  actief: Record<CarouselId, string | null>
  voor: Record<CarouselId, Snapshot | null>
  kies: (c: CarouselId, standId: string | null) => void
  volgende: (c: CarouselId) => void
  vorige: (c: CarouselId) => void
  opslaanAlsEigen: (c: CarouselId) => boolean
  terugNaarStandaard: (c: CarouselId) => void
  /** Beide carrousels uit zonder terug te zetten (na een preset, Reset of Ongedaan maken). */
  wis: () => void
}

function maakSnapshot(c: CarouselId): Snapshot {
  const L = useLayerStore.getState()
  const lagen = Object.fromEntries([...beheerd(c)].map(n => [n, { visible: !!L.visible[n], opacity: L.opacity[n] ?? 1 }]))
  const vaste = c === 'periode'
    ? Object.fromEntries(useDatasetStore.getState().datasets.filter(d => d.vast).map(d => [d.id, { zichtbaar: d.zichtbaar, filter: d.filter }]))
    : {}
  return { lagen, vaste }
}

function andere(c: CarouselId): CarouselId { return c === 'periode' ? 'ondergrond' : 'periode' }

/** Lagen die de andere carrousel nu nodig heeft (alleen Stuifzand actief wordt door beide gebruikt). */
function gedeeldDoorAndere(c: CarouselId, naam: string): boolean {
  const o = andere(c)
  const id = useCarouselStore.getState().actief[o]
  if (!id) return false
  const def = CAROUSELS[o].standen.find(s => s.id === id)
  return !!def && naam in effectief(o, def).lagen
}

function zetLaag(c: CarouselId, naam: string, wil: { visible: boolean; opacity?: number }) {
  const L = useLayerStore.getState()
  if (typeof wil.opacity === 'number') L.setLayerOpacity(naam, wil.opacity)
  if (!wil.visible && gedeeldDoorAndere(c, naam)) return
  if (!!L.visible[naam] !== wil.visible) L.setLayerVisibility(naam, wil.visible)
}

function zetVast(id: string, zichtbaar: boolean, filter?: DatasetFilter) {
  const ds = useDatasetStore.getState()
  const meta = ds.datasets.find(d => d.id === id)
  if (!meta) return
  if (filter) ds.setFilter(id, filter)
  if (meta.zichtbaar !== zichtbaar) ds.toggleVisibility(id)
}

export const useCarouselStore = create<CarouselState>()((set, get) => ({
  actief: { periode: null, ondergrond: null },
  voor: { periode: null, ondergrond: null },

  kies: (c, standId) => {
    const { standen } = CAROUSELS[c]
    if (standId === null) {
      const snap = get().voor[c]
      set(s => ({ actief: { ...s.actief, [c]: null }, voor: { ...s.voor, [c]: null } }))
      if (!snap) return
      for (const [n, st] of Object.entries(snap.lagen)) zetLaag(c, n, st)
      // Eerst uit (geheugen vrij), dan aan.
      const vaste = Object.entries(snap.vaste)
      vaste.filter(([, v]) => !v.zichtbaar).forEach(([id, v]) => zetVast(id, false, v.filter))
      vaste.filter(([, v]) => v.zichtbaar).forEach(([id, v]) => zetVast(id, true, v.filter))
      return
    }
    const def = standen.find(s => s.id === standId)
    if (!def) return
    if (!get().voor[c]) set(s => ({ voor: { ...s.voor, [c]: maakSnapshot(c) } }))
    set(s => ({ actief: { ...s.actief, [c]: standId } }))
    const eff = effectief(c, def)
    // Lagen uit die deze stand niet nodig heeft, dan aan wat wel nodig is.
    for (const n of beheerd(c)) if (!(n in eff.lagen)) zetLaag(c, n, { visible: false })
    for (const [n, op] of Object.entries(eff.lagen)) zetLaag(c, n, { visible: true, opacity: op })
    if (c === 'periode') {
      for (const id of VASTE_IDS) if (!(id in eff.vaste)) zetVast(id, false)
      for (const [id, perioden] of Object.entries(eff.vaste)) zetVast(id, true, { ...EMPTY_FILTER, perioden })
    }
  },

  volgende: c => {
    const { standen } = CAROUSELS[c]
    const nu = standen.findIndex(s => s.id === get().actief[c])
    get().kies(c, standen[(nu + 1) % standen.length].id)
  },

  vorige: c => {
    const { standen } = CAROUSELS[c]
    const nu = standen.findIndex(s => s.id === get().actief[c])
    get().kies(c, standen[(nu <= 0 ? standen.length : nu) - 1].id)
  },

  opslaanAlsEigen: c => {
    const id = get().actief[c]
    const def = CAROUSELS[c].standen.find(s => s.id === id)
    if (!def) return false
    const L = useLayerStore.getState()
    const layers = [...beheerd(c)].filter(n => L.visible[n])
    const vastZichtbaar = c === 'periode' ? useDatasetStore.getState().datasets.filter(d => d.vast && d.zichtbaar) : []
    const preset: Preset = {
      id: eigenStandId(c, def.id), name: `Mijn ${def.naam}`, icon: 'Layers', isBuiltIn: false, verborgen: true,
      layers, layerOpacities: Object.fromEntries(layers.map(n => [n, L.opacity[n] ?? 1])),
      vasteLagen: vastZichtbaar.map(d => d.id),
      vasteFilters: Object.fromEntries(vastZichtbaar.map(d => [d.id, d.filter.perioden])),
    }
    usePresetStore.setState(state => ({
      presets: state.presets.some(p => p.id === preset.id) ? state.presets.map(p => p.id === preset.id ? preset : p) : [...state.presets, preset],
      updatedAt: Date.now(),
    }))
    return true
  },

  terugNaarStandaard: c => {
    const id = get().actief[c]
    if (!id) return
    usePresetStore.getState().deletePreset(eigenStandId(c, id))
    get().kies(c, id)
  },

  wis: () => set({ actief: { periode: null, ondergrond: null }, voor: { periode: null, ondergrond: null } }),
}))

registerCarouselReset(() => useCarouselStore.getState().wis())
