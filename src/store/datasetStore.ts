/**
 * Grote puntenlagen met filters (bijv. ARCHIS-vondsten per provincie).
 * Het overzicht en de filters staan in de accountopslag; de gegevens zelf in
 * IndexedDB (src/datasets/datasetDb.ts) en, eenmaal geladen, in het geheugen.
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { accountStorage, currentAccountScope } from '../utils/accountStorage'
import {
  applyFilter, buildIndex, EMPTY_FILTER, isFilterActive,
  type DatasetFilter, type DatasetIndex, type DetectDatasetFile, type FilterResult,
} from '../datasets/detectDataset'
import { deleteDatasetData, loadDatasetData, saveDatasetData } from '../datasets/datasetDb'

export interface DatasetMeta {
  id: string
  naam: string
  bron?: string
  bronUrl?: string
  licentie?: string
  kleur: string
  zichtbaar: boolean
  filter: DatasetFilter
  plekken: number
  vondsten: number
  bestandsnaam: string
  toegevoegd: string
  /** Delen: id in Firestore (sharedDatasets), rol en, voor de eigenaar, de adressen. */
  shareId?: string
  shareRol?: 'eigenaar' | 'ontvanger'
  shareEigenaar?: string
  shareLeden?: string[]
  shareSha?: string
  /** Vingerafdruk van de inhoud (zie datasetFingerprint). */
  rawSha?: string
}

export interface AddDatasetOptions {
  naam?: string
  shareId?: string
  shareRol?: 'eigenaar' | 'ontvanger'
  shareEigenaar?: string
  shareSha?: string
  rawSha?: string
  kleur?: string
}

export interface LoadedDataset {
  data: DetectDatasetFile
  index: DatasetIndex
  result: FilterResult
}

// Kleuren die goed zichtbaar zijn op luchtfoto én lichte kaart.
const KLEUREN = ['#d97706', '#be123c', '#7c3aed', '#0e7490', '#15803d', '#c2410c']

const loaded = new Map<string, LoadedDataset>()
const loading = new Map<string, Promise<LoadedDataset | null>>()

function dbKey(id: string): string {
  return `${currentAccountScope()}:${id}`
}

interface DatasetState {
  datasets: DatasetMeta[]
  /** Telt op bij elke wijziging in geladen gegevens of filterresultaat (voor kaart en vensters). */
  versie: number
  fout: string | null
  addDataset: (data: DetectDatasetFile, bestandsnaam: string, naamOfOpties?: string | AddDatasetOptions) => Promise<string>
  updateShare: (id: string, share: Partial<Pick<DatasetMeta, 'shareId' | 'shareRol' | 'shareLeden' | 'shareSha' | 'shareEigenaar' | 'rawSha'>>) => void
  removeDataset: (id: string) => Promise<void>
  toggleVisibility: (id: string) => void
  setFilter: (id: string, filter: Partial<DatasetFilter>) => void
  resetFilter: (id: string) => void
  ensureLoaded: (id: string) => Promise<LoadedDataset | null>
}

export function getLoadedDataset(id: string): LoadedDataset | undefined {
  return loaded.get(id)
}

export function datasetHasActiveFilter(meta: DatasetMeta): boolean {
  return isFilterActive(meta.filter)
}

export const useDatasetStore = create<DatasetState>()(
  persist(
    (set, get) => ({
      datasets: [],
      versie: 0,
      fout: null,

      addDataset: async (data, bestandsnaam, naamOfOpties) => {
        const opties: AddDatasetOptions = typeof naamOfOpties === 'string' ? { naam: naamOfOpties } : (naamOfOpties || {})
        const naam = opties.naam
        // Zelfde bestand opnieuw importeren vervangt de oude versie; een gedeelde laag herken je aan zijn id.
        const bestaand = opties.shareId
          ? get().datasets.find(d => d.shareId === opties.shareId)
          : get().datasets.find(d => d.shareRol !== 'ontvanger' && (d.bestandsnaam === bestandsnaam || d.naam === (naam || data.naam)))
        const id = bestaand?.id || (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `ds-${Date.now()}`)
        await saveDatasetData(dbKey(id), data)
        const index = buildIndex(data)
        const filter = bestaand?.filter || EMPTY_FILTER
        loaded.set(id, { data, index, result: applyFilter(data, index, filter) })
        const meta: DatasetMeta = {
          id, naam: (naam || data.naam).trim(), bron: data.bron, bronUrl: data.bronUrl, licentie: data.licentie,
          kleur: opties.kleur || bestaand?.kleur || KLEUREN[get().datasets.length % KLEUREN.length],
          zichtbaar: bestaand ? bestaand.zichtbaar : true, filter, plekken: data.plekken.lon.length, vondsten: data.vondsten.p.length,
          bestandsnaam, toegevoegd: new Date().toISOString(),
          ...(bestaand?.shareId ? { shareId: bestaand.shareId, shareRol: bestaand.shareRol, shareLeden: bestaand.shareLeden, shareEigenaar: bestaand.shareEigenaar, shareSha: bestaand.shareSha } : {}),
          ...(opties.shareId ? { shareId: opties.shareId, shareRol: opties.shareRol, shareEigenaar: opties.shareEigenaar, shareSha: opties.shareSha } : {}),
          ...(opties.rawSha ? { rawSha: opties.rawSha } : {}),
        }
        set(state => ({
          datasets: bestaand ? state.datasets.map(d => d.id === id ? meta : d) : [...state.datasets, meta],
          versie: state.versie + 1, fout: null,
        }))
        return id
      },

      removeDataset: async (id) => {
        loaded.delete(id)
        set(state => ({ datasets: state.datasets.filter(d => d.id !== id), versie: state.versie + 1 }))
        try { await deleteDatasetData(dbKey(id)) } catch { /* al weg */ }
      },

      updateShare: (id, share) => {
        set(state => ({ datasets: state.datasets.map(d => d.id === id ? { ...d, ...share } : d) }))
      },

      toggleVisibility: (id) => {
        set(state => ({ datasets: state.datasets.map(d => d.id === id ? { ...d, zichtbaar: !d.zichtbaar } : d) }))
        void get().ensureLoaded(id)
      },

      setFilter: (id, partial) => {
        const meta = get().datasets.find(d => d.id === id)
        if (!meta) return
        const filter = { ...meta.filter, ...partial }
        const entry = loaded.get(id)
        if (entry) entry.result = applyFilter(entry.data, entry.index, filter)
        set(state => ({ datasets: state.datasets.map(d => d.id === id ? { ...d, filter } : d), versie: state.versie + 1 }))
      },

      resetFilter: (id) => get().setFilter(id, EMPTY_FILTER),

      ensureLoaded: (id) => {
        const ready = loaded.get(id)
        if (ready) return Promise.resolve(ready)
        const busy = loading.get(id)
        if (busy) return busy
        const scope = currentAccountScope()
        if (scope === 'locked') return Promise.resolve(null)
        const promise = (async () => {
          try {
            const data = await loadDatasetData(dbKey(id))
            const meta = get().datasets.find(d => d.id === id)
            if (!data || !meta) {
              if (meta) set({ fout: `${meta.naam} is niet meer op dit toestel bewaard. Importeer het bestand opnieuw.` })
              return null
            }
            const index = buildIndex(data)
            const entry = { data, index, result: applyFilter(data, index, meta.filter) }
            loaded.set(id, entry)
            set(state => ({ versie: state.versie + 1 }))
            return entry
          } catch (error) {
            set({ fout: error instanceof Error ? error.message : 'Laag laden mislukt' })
            return null
          } finally {
            loading.delete(id)
          }
        })()
        loading.set(id, promise)
        return promise
      },
    }),
    {
      name: 'detectorapp-datasets',
      storage: createJSONStorage(() => accountStorage),
      version: 1,
      partialize: state => ({ datasets: state.datasets }),
      onRehydrateStorage: () => () => { loaded.clear(); loading.clear() },
    }
  )
)
