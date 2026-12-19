import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { accountStorage } from '../utils/accountStorage'
import { fromLonLat, toLonLat } from 'ol/proj'
import { THEDIRAC_RESEARCH_LAYER_NAME } from '../data/thediracResearchSites'
import { NAPOLEON_LOT_LAYER } from '../data/lotCadastreArchives'
import { BASE_LAYER_NAMES as BASE_LAYER_LIST } from '../config/baseLayers'
import { FRANCE_RESEARCH_LAYER_ORDER } from '../config/franceResearchLayers'
import { useLayerStore } from './layerStore'
import { useMapStore } from './mapStore'
import { useCustomLayerStore } from './customLayerStore'
import { useCustomPointLayerStore } from './customPointLayerStore'
import { useDatasetStore } from './datasetStore'
import { CAROUSEL_VERSIE, normaliseerCarrousels, zetOudeEigenStandenOm, type CarouselConfig } from '../config/carouselDefaults'
import { runCarouselReset } from './carouselReset'

export interface PresetLayerState {
  visible: boolean
  opacity: number
}

export interface Preset {
  id: string
  name: string
  icon: string
  layers: string[]
  baseLayer?: string
  layerOpacities?: Record<string, number>
  layerStates?: Record<string, PresetLayerState>
  customLayerStates?: Record<string, PresetLayerState>
  mapView?: {
    center: [number, number]
    zoom: number
  } | null
  historicalMapsAdded?: boolean
  cassiniAdded?: boolean
  detectieRevision?: number
  /**
   * Vaste ARCHIS-lagen (heel Nederland) die bij deze preset aan staan, bijvoorbeeld
   * 'vast:archis-metaal'. Zonder deze lijst gaan alle vaste ARCHIS-lagen uit.
   */
  vasteLagen?: string[]
  /** Hoofdperioden per vaste laag (alleen eigen carrouselstanden). */
  vasteFilters?: Record<string, string[]>
  /**
   * Tijdelijk verborgen: staat niet in de presetlijst, maar de definitie blijft.
   * Zet de vlag in BUILT_IN_PRESETS weg (of op false) om de preset terug te brengen.
   */
  verborgen?: boolean
  isBuiltIn: boolean
}

/** Id van een eigen versie van een carrouselstand (verborgen preset, zo synct hij mee). */
export function eigenStandId(carrousel: string, stand: string): string {
  return `stand-${carrousel}-${stand}`
}

export const ARCHIS_METAAL_ID = 'vast:archis-metaal'
export const ARCHIS_STEENTIJD_ID = 'vast:archis-steentijd'

const FRANCE_RESEARCH_LAYER_NAMES = new Set(FRANCE_RESEARCH_LAYER_ORDER)
const THEDIRAC_ARCHAEOLOGY_LAYER = THEDIRAC_RESEARCH_LAYER_NAME

/** Verhoog om de ingebouwde Detectie-preset eenmalig opnieuw uit te rollen. */
const DETECTIE_REVISION = 4

const BUILT_IN_PRESETS: Preset[] = [
  {
    id: 'detectie-uitgebreid',
    name: 'Detectie',
    icon: 'Compass',
    detectieRevision: DETECTIE_REVISION,
    // Meest gebruikte combinatie: geomorfologie als leidende laag met de
    // monumenten erboven, op de luchtfoto NL.
    layers: ['Geomorfologie', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    baseLayer: 'Luchtfoto',
    layerOpacities: {
      'Geomorfologie': 0.70,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'detectie-metaal',
    name: 'Metaal',
    icon: 'Target',
    // Metaaldetectie op data: alle ARCHIS-metaalvondsten van Nederland (bollen/punten),
    // met de geomorfologie lichter eronder (als bij Detectie), monumenten en Romeinse wegen.
    layers: ['Geomorfologie', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    vasteLagen: [ARCHIS_METAAL_ID],
    baseLayer: 'Luchtfoto',
    layerOpacities: {
      'Geomorfologie': 0.5,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'lidar-50cm',
    name: 'LiDAR',
    icon: 'Grid',
    // Scherpste LiDAR-weergave: AHN4 multidirectionele hillshade, 50 cm.
    layers: ['AHN4 Multi-Hillshade NL', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    baseLayer: 'Esri (licht)',
    layerOpacities: {
      'AHN4 Multi-Hillshade NL': 1,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'hoogtekaart-kleur',
    name: 'Hoogtekaart',
    icon: 'Mountain',
    layers: ['AHN4 Hoogtekaart Kleur', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    baseLayer: 'Esri (licht)',
    layerOpacities: {
      'AHN4 Hoogtekaart Kleur': 1,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'thuis-onderzoek',
    name: 'Thuisonderzoek',
    icon: 'Search',
    // Uitgebreide combinatie voor thuis: luchtfoto met hoogtekaart en LiDAR
    // (LiDAR ligt boven de hoogtekaart, zie layerOrder), elk apart regelbaar.
    layers: ['AHN4 Hoogtekaart Kleur', 'AHN4 Multi-Hillshade NL', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    baseLayer: 'Luchtfoto',
    layerOpacities: {
      'AHN4 Hoogtekaart Kleur': 0.6,
      'AHN4 Multi-Hillshade NL': 0.5,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'veld-geomorfologie',
    name: 'Geomorfologie',
    icon: 'Layers',
    layers: ['Geomorfologie', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    baseLayer: 'Esri (licht)',
    layerOpacities: {
      'Geomorfologie': 1,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'steentijd-stuifzand',
    name: 'Steentijd',
    icon: 'Mountain',
    // Steentijdzoeken: ARCHIS-steentijdvondsten op actief stuifzand (dekzandruggen en
    // -kopjes), met de geomorfologie als ondergrond en de monumenten erboven.
    layers: ['Geomorfologie', 'Stuifzand actief', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    vasteLagen: [ARCHIS_STEENTIJD_ID],
    baseLayer: 'Esri (licht)',
    layerOpacities: {
      'Geomorfologie': 0.45,
      'Stuifzand actief': 0.85,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'veld-tmk-1850',
    name: '1850',
    icon: 'Map',
    layers: ['TMK 1850', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    baseLayer: 'Luchtfoto',
    layerOpacities: {
      'TMK 1850': 0.8,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'veld-bonnebladen-1900',
    name: '1900',
    icon: 'Map',
    layers: ['Bonnebladen 1900', 'AMK Monumenten', 'Romeinse wegen (regio)'],
    baseLayer: 'Luchtfoto',
    layerOpacities: {
      'Bonnebladen 1900': 0.8,
      'AMK Monumenten': 0.60,
      'Romeinse wegen (regio)': 1
    },
    isBuiltIn: true
  },
  {
    id: 'frankrijk-historie',
    verborgen: true, // tijdelijk weg (13-12-2026); regel weghalen = terug
    name: 'Frankrijk historie',
    icon: 'Map',
    // Alle werkende historische kaarten gestapeld (luchtfoto 1950–1965 boven,
    // Cassini onder) met de BRGM-bodemkaart erover; regel per laag de dekking.
    layers: [
      'Bodem/geologie 1:50.000 FR',
      'Luchtfoto · 1950–1965',
      'IGN-kaart · 1950',
      'État-major · 1820–1866',
      'Carte de Cassini · 18e eeuw',
      NAPOLEON_LOT_LAYER
    ],
    baseLayer: 'Hybride (wereld)',
    layerOpacities: {
      'Bodem/geologie 1:50.000 FR': 0.35,
      'Luchtfoto · 1950–1965': 0.7,
      'IGN-kaart · 1950': 0.7,
      'État-major · 1820–1866': 0.7,
      'Carte de Cassini · 18e eeuw': 0.8,
      [NAPOLEON_LOT_LAYER]: 1
    },
    isBuiltIn: true
  },
  {
    id: 'vakantie-onderzoek-fr',
    verborgen: true, // tijdelijk weg (13-12-2026); regel weghalen = terug
    name: 'Vakantie-onderzoek FR',
    icon: 'Search',
    // Sjabloon om een bestemming in Frankrijk voor te bereiden: alleen lagen
    // die in heel Frankrijk werken. Ga naar de plek en sla via
    // Preset toevoegen een eigen kopie op met "Locatie & zoom onthouden".
    layers: [
      'Bodem/geologie 1:50.000 FR',
      'LiDAR HD terrein FR',
      'Waterlopen BD TOPAGE 2026',
      'Oude bossen · Forêts anciennes',
      'Hist. Gebouwen FR',
      'INRAP Sites FR',
      'Romeinse wegen (Wereld)'
    ],
    baseLayer: 'Hybride (wereld)',
    layerOpacities: {
      'Bodem/geologie 1:50.000 FR': 0.35,
      'LiDAR HD terrein FR': 0.5,
      'Waterlopen BD TOPAGE 2026': 0.9,
      'Oude bossen · Forêts anciennes': 0.35,
      'Hist. Gebouwen FR': 1,
      'INRAP Sites FR': 1,
      'Romeinse wegen (Wereld)': 1
    },
    isBuiltIn: true
  }
]

const ALWAYS_VISIBLE_PRESET_IDS = new Set(['detectie-uitgebreid', 'detectie-metaal', 'steentijd-stuifzand', 'lidar-50cm', 'hoogtekaart-kleur', 'thuis-onderzoek', 'veld-geomorfologie', 'veld-tmk-1850', 'veld-bonnebladen-1900'])

const LEGACY_STANDARD_PRESET_IDS = new Set([
  'veld-hoogte-lidar',
  'thedirac-2026',
  'veld-hoogtekaart',
  'veld-lidar',
  'detectie',
  'detectie-basis',
  'terreinanalyse',
  'lidar-hoogte',
  'bodem-landschap',
  'percelen-historie',
  'steentijd',
  'romeins-midvroeg',
  'midlaat-nieuwetijd',
  'woii-militair',
  'analyse',
  'frankrijk'
])

function customLayerSnapshotKey(layer: { id: string; contentHash?: string }): string {
  return layer.contentHash ? `hash:${layer.contentHash}` : `id:${layer.id}`
}

function pointLayerSnapshotKey(layer: { id: string; buddyLayerId?: string }): string {
  return layer.buddyLayerId ? `buddy:${layer.buddyLayerId}` : `point:${layer.id}`
}

interface PresetState {
  presets: Preset[]
  customDefaults: Preset[] | null
  updatedAt: number
  /** Eigen samenstelling van de carrousels (Periode, Ondergrond); ontbreekt = standaard. Gaat mee met de presets in de cloud-sync. */
  carrousels: CarouselConfig
  applyPreset: (id: string) => void
  createPreset: (name: string, icon: string, rememberMapView?: boolean) => void
  updatePreset: (id: string, changes: Partial<Pick<Preset, 'name' | 'icon' | 'layers' | 'baseLayer' | 'layerOpacities' | 'layerStates' | 'customLayerStates' | 'mapView'>>) => void
  deletePreset: (id: string) => void
  saveAsDefaults: () => void
  resetToDefaults: () => void
  resetToBuiltIn: () => void
}

const BASE_LAYER_NAMES: string[] = [...BASE_LAYER_LIST]

const BUILT_IN_PRESET_MAP = new Map(BUILT_IN_PRESETS.map((preset) => [preset.id, preset]))
const REMOVED_LAYERS = new Set([
  'Kringloopwinkels',
  'Ruiterpaden',
  'Laarzenpaden',
  'Musea',
  'Onderzoekszone Thédirac',
  'Hellingklassen Thédirac',
  'Onderzoekskaart Thédirac',
  'ArcheOcc · archeologie Occitanie',
  'ArcheOcc · Thédirac-regio'
])

function migrateLegacyBaseLayer(baseLayer: string | undefined): string | undefined {
  return baseLayer === 'CartoDB (licht)' ? 'Esri (licht)' : baseLayer
}

function migrateFranceLayerName(layerName: string): string {
  layerName = layerName.replace('Sites ClassÃ©s ', 'Sites Classés ').replace('ÃŽle-de-France', 'Île-de-France')
  if (layerName === 'Bekende plekken · Thédirac') return THEDIRAC_ARCHAEOLOGY_LAYER
  if (/^Archeologische plekken · (?:regio )?Thédirac \(\d+\)$/.test(layerName)) {
    return THEDIRAC_ARCHAEOLOGY_LAYER
  }
  return layerName
}

function normalizeLayerStates(states: Record<string, PresetLayerState> | undefined) {
  if (!states) return undefined
  // Als beide namen voorkomen, gaat de huidige naam boven de oude alias.
  return Object.fromEntries(Object.entries(states)
    .sort(([a], [b]) => Number(a === migrateFranceLayerName(a)) - Number(b === migrateFranceLayerName(b)))
    .map(([name, state]) => [migrateFranceLayerName(name), state] as const)
    .filter(([name]) => !REMOVED_LAYERS.has(name)))
}

function normalizeLayerOpacities(opacities: Record<string, number> | undefined): Record<string, number> | undefined {
  if (!opacities) return undefined
  return Object.fromEntries(
    Object.entries(opacities)
      .sort(([a], [b]) => Number(a === migrateFranceLayerName(a)) - Number(b === migrateFranceLayerName(b)))
      .map(([layerName, opacity]) => [migrateFranceLayerName(layerName), opacity] as const)
      .filter(([layerName]) => !REMOVED_LAYERS.has(layerName))
  )
}

function normalizePreset(preset: Preset): Preset {
  const builtInPreset = BUILT_IN_PRESET_MAP.get(preset.id)

  // Nieuwe basis voor Detectie (nov 2026): de opgeslagen versie wordt eenmalig
  // vervangen; een eventueel onthouden kaartbeeld blijft behouden.
  if (builtInPreset && preset.id === 'detectie-uitgebreid' && (preset.detectieRevision ?? 0) < DETECTIE_REVISION) {
    preset = { ...builtInPreset, mapView: preset.mapView ?? builtInPreset.mapView }
  }

  if (!builtInPreset) {
    return {
      ...preset,
      layers: preset.layers
        .map(migrateFranceLayerName)
        .filter((layer) => !REMOVED_LAYERS.has(layer)),
      baseLayer: migrateLegacyBaseLayer(preset.baseLayer),
      layerStates: normalizeLayerStates(preset.layerStates),
      layerOpacities: normalizeLayerOpacities(preset.layerOpacities)
    }
  }

  // Ingebouwde presets leveren alleen migratie-fallbacks. Een bestaande preset
  // blijft van de gebruiker: verwijderde lagen mogen bij herstart of cloud-sync
  // niet stilletjes uit de ingebouwde definitie worden teruggezet.
  const configuredLayers = (preset.layers ?? builtInPreset.layers).map(migrateFranceLayerName)

  let layerStates = normalizeLayerStates(preset.layerStates)
  const layerOpacities = normalizeLayerOpacities(preset.layerOpacities ?? builtInPreset.layerOpacities)

  // Monumenten en Romeinse wegen zijn in alle Nederlandse standaardpresets
  // altijd zichtbaar, ook in een eerder opgeslagen versie.
  if (ALWAYS_VISIBLE_PRESET_IDS.has(preset.id)) {
    for (const [name, fallbackOpacity] of [['AMK Monumenten', 0.6], ['Romeinse wegen (regio)', 1]] as const) {
      if (!configuredLayers.includes(name)) configuredLayers.push(name)
      const opacity = layerStates?.[name]?.opacity ?? layerOpacities?.[name] ?? fallbackOpacity
      if (layerStates) layerStates = { ...layerStates, [name]: { visible: true, opacity } }
      if (layerOpacities) layerOpacities[name] = opacity
    }
  }

  return {
    ...builtInPreset,
    ...preset,
    // De vlag 'verborgen' komt altijd uit de huidige definitie, niet uit een oude kopie.
    verborgen: builtInPreset.verborgen,
    layers: configuredLayers.filter((layer) => !REMOVED_LAYERS.has(layer)),
    baseLayer: migrateLegacyBaseLayer(preset.baseLayer ?? builtInPreset.baseLayer),
    layerStates,
    layerOpacities,
    mapView: preset.mapView === undefined ? builtInPreset.mapView : preset.mapView
  }
}

export function normalizePresetCollection(presets: Preset[]): Preset[] {
  const builtInIds = new Set(BUILT_IN_PRESETS.map(preset => preset.id))
  const custom = presets
    .filter(preset => !builtInIds.has(preset.id) && !LEGACY_STANDARD_PRESET_IDS.has(preset.id))
    .map(normalizePreset)

  const saved = new Map(presets.map(preset => [preset.id, preset]))
  return [...BUILT_IN_PRESETS.map(preset => normalizePreset(saved.get(preset.id) ?? preset)), ...custom]
}

/**
 * Cloud- of lokale gegevens naar een geldige toestand: presets genormaliseerd, carrouselsamenstelling
 * geldig, en oude eigen versies per stand (verborgen presets stand-...) omgezet in de samenstelling.
 */
export function normaliseerPresetGegevens(value: { presets: Preset[]; carrousels?: unknown }): { presets: Preset[]; carrousels: CarouselConfig } {
  const gewoon = normalizePresetCollection(value.presets)
  const { presets, carrousels } = zetOudeEigenStandenOm(gewoon, normaliseerCarrousels(value.carrousels))
  return { presets, carrousels }
}

/** Presets die in de lijst staan (verborgen presets blijven bewaard maar zijn niet te kiezen). */
export function zichtbarePresets(presets: Preset[]): Preset[] {
  return presets.filter(preset => !preset.verborgen)
}

/** Zet de vaste ARCHIS-lagen aan of uit; andere lagen in de datasetstore blijven ongemoeid. */
function applyVasteLagen(ids: string[] | undefined) {
  const want = new Set(ids ?? [])
  for (const meta of useDatasetStore.getState().datasets) {
    if (!meta.vast || meta.zichtbaar === want.has(meta.id)) continue
    useDatasetStore.getState().toggleVisibility(meta.id)
  }
}

function isOverlayLayer(layerName: string): boolean {
  return !BASE_LAYER_NAMES.includes(layerName)
}

export function applyPresetSnapshot(rawPreset: Preset) {
  // Een preset (of Ongedaan maken) zet de carrousels op uit; hun oude toestand hoort hier niet terug.
  runCarouselReset()
  const preset = normalizePreset(rawPreset)
  const layerStore = useLayerStore.getState()
  const currentBaseLayer = BASE_LAYER_NAMES.find((layerName) => layerStore.visible[layerName])
  const nextBaseLayer = BASE_LAYER_NAMES.includes(preset.baseLayer || '')
    ? preset.baseLayer!
    : currentBaseLayer || 'Esri (licht)'

  const overlayNames = [...new Set([...Object.keys(layerStore.visible), ...preset.layers, ...Object.keys(preset.layerStates ?? {})])]
  overlayNames.filter(isOverlayLayer)
    .forEach(layerName => {
      const snapshot = preset.layerStates?.[layerName]
      const shouldShow = snapshot ? snapshot.visible : preset.layers.includes(layerName)
      const opacity = snapshot?.opacity ?? preset.layerOpacities?.[layerName]

      if (typeof opacity === 'number') {
        layerStore.setLayerOpacity(layerName, opacity)
      }
      if (shouldShow && activateFranceResearchLayer(layerName)) {
        return
      }
      layerStore.setLayerVisibility(layerName, shouldShow)
    })

  applyVasteLagen(preset.vasteLagen)

  const customLayerStore = useCustomLayerStore.getState()
  customLayerStore.layers.forEach(layer => {
    const snapshot = preset.customLayerStates?.[customLayerSnapshotKey(layer)]
    if (!snapshot) return
    customLayerStore.updateLayer(layer.id, {
      visible: snapshot.visible,
      opacity: snapshot.opacity
    })
  })

  const pointLayerStore = useCustomPointLayerStore.getState()
  pointLayerStore.layers.forEach(layer => {
    const snapshot = preset.customLayerStates?.[pointLayerSnapshotKey(layer)]
    if (!snapshot) return
    pointLayerStore.updateLayer(layer.id, { visible: snapshot.visible })
  })

  BASE_LAYER_NAMES.forEach((layerName) => {
    layerStore.setLayerVisibility(layerName, layerName === nextBaseLayer)
  })
  // Basiskaarten zijn altijd volledig zichtbaar (niet in de regelaar).
  layerStore.setLayerOpacity(nextBaseLayer, 1)
  layerStore.setLayerVisibility(
    'Labels Overlay',
    nextBaseLayer === 'Esri (licht)' || preset.layers.includes('Labels Overlay')
  )

  if (preset.mapView) {
    const map = useMapStore.getState().map
    map?.getView().animate({
      center: fromLonLat(preset.mapView.center),
      zoom: preset.mapView.zoom,
      rotation: 0,
      duration: 500
    })
  }

  console.log(`🎨 Preset toegepast: ${preset.name} (${nextBaseLayer})`)
}

export function captureCurrentPresetSnapshot() {
  const layerStore = useLayerStore.getState()
  const customLayerStore = useCustomLayerStore.getState()
  const pointLayerStore = useCustomPointLayerStore.getState()
  const activeBaseLayer = BASE_LAYER_NAMES.find((layerName) => layerStore.visible[layerName])

  const layerStates = Object.fromEntries(
    Object.keys(layerStore.visible)
      .filter(isOverlayLayer)
      .map(layerName => [
        layerName,
        {
          visible: !!layerStore.visible[layerName],
          opacity: layerStore.opacity[layerName] ?? 1
        }
      ])
  )

  const customLayerStates = Object.fromEntries([
    ...customLayerStore.layers.map(layer => [
      customLayerSnapshotKey(layer),
      {
        visible: layer.visible,
        opacity: layer.opacity
      }
    ] as const),
    ...pointLayerStore.layers.map(layer => [
      pointLayerSnapshotKey(layer),
      {
        visible: layer.visible,
        opacity: 1
      }
    ] as const)
  ])

  const vasteLagen = useDatasetStore.getState().datasets.filter(d => d.vast && d.zichtbaar).map(d => d.id)

  return {
    vasteLagen,
    layers: Object.entries(layerStates)
      .filter(([, state]) => state.visible)
      .map(([layerName]) => layerName),
    baseLayer: activeBaseLayer || 'Esri (licht)',
    layerOpacities: Object.fromEntries(
      Object.entries(layerStates).map(([layerName, state]) => [layerName, state.opacity])
    ),
    layerStates,
    customLayerStates
  }
}



function activateFranceResearchLayer(layerName: string) {
  if (!FRANCE_RESEARCH_LAYER_NAMES.has(layerName)) return false

  const layerStore = useLayerStore.getState()
  // Deze lagen hebben een eigen factory. Leg de keuze vóór het laden vast,
  // zodat een latere preset of handmatig uitzetten de lopende aanvraag wint.
  layerStore.setLayerVisibility(layerName, true, false)
  const registeredLayer = layerStore.layers[layerName]
  if (registeredLayer) {
    layerStore.setLayerStatus(layerName, 'loaded')
    layerStore.setLayerVisibility(layerName, true)
    return true
  }

  const map = useMapStore.getState().map
  if (!map) return true

  void import('../layers/franceResearchOL').then(({ FRANCE_RESEARCH_FACTORIES }) => {
    const latestStore = useLayerStore.getState()
    if (!latestStore.visible[layerName]) return
    if (latestStore.layers[layerName]) {
      return
    }

    const factory = FRANCE_RESEARCH_FACTORIES[layerName]
    if (!factory) {
      latestStore.setLayerStatus(layerName, 'error')
      return
    }

    try {
      latestStore.setLayerStatus(layerName, 'loading')
      const layer = factory()
      map.addLayer(layer)
      latestStore.registerLayer(layerName, layer)
      latestStore.setLayerStatus(layerName, 'loaded')
    } catch (error) {
      latestStore.setLayerStatus(layerName, 'error')
      console.error(`Frankrijk-laag kon niet worden geladen: ${layerName}`, error)
    }
  }).catch(error => {
    useLayerStore.getState().setLayerStatus(layerName, 'error')
    console.error(`Frankrijk-laag kon niet worden geladen: ${layerName}`, error)
  })

  return true
}

export const usePresetStore = create<PresetState>()(
  persist(
    (set, get) => ({
      presets: [...BUILT_IN_PRESETS],
      customDefaults: null,
      updatedAt: 0,
      carrousels: {},

      applyPreset: (id: string) => {
        const rawPreset = get().presets.find(p => p.id === id)
        if (!rawPreset) return
        applyPresetSnapshot(rawPreset)
      },

      createPreset: (name: string, icon: string, rememberMapView = false) => {
        const snapshot = captureCurrentPresetSnapshot()
        const map = useMapStore.getState().map
        const view = map?.getView()
        const center = view?.getCenter()
        const zoom = view?.getZoom()
        const mapView = rememberMapView && center && typeof zoom === 'number'
          ? {
              center: toLonLat(center) as [number, number],
              zoom
            }
          : undefined

        const newPreset: Preset = {
          id: `custom-${Date.now()}`,
          name,
          icon,
          ...snapshot,
          ...(mapView ? { mapView } : {}),
          isBuiltIn: false
        }

        set(state => ({
          presets: [...state.presets, newPreset],
          updatedAt: Date.now()
        }))

        console.log(`✨ Preset aangemaakt: ${name} als volledige kaartsnapshot`)
      },

      updatePreset: (id: string, changes: Partial<Pick<Preset, 'name' | 'icon' | 'layers' | 'baseLayer' | 'layerOpacities' | 'layerStates' | 'customLayerStates' | 'mapView'>>) => {
        set(state => ({
          presets: state.presets.map(p =>
            p.id === id ? { ...p, ...changes } : p
          ),
          updatedAt: Date.now()
        }))
      },

      deletePreset: (id: string) => {
        set(state => ({
          presets: state.presets.filter(p => p.id !== id || p.isBuiltIn),
          updatedAt: Date.now()
        }))
      },

      saveAsDefaults: () => {
        const currentPresets = get().presets
        set({ customDefaults: [...currentPresets], updatedAt: Date.now() })
        console.log('💾 Presets opgeslagen als standaard')
      },

      resetToDefaults: () => {
        const { customDefaults, presets } = get()
        const defaults = normalizePresetCollection(customDefaults || BUILT_IN_PRESETS)
        set({ presets: [...defaults.filter(p => p.isBuiltIn), ...presets.filter(p => !p.isBuiltIn)], updatedAt: Date.now() })
      },

      resetToBuiltIn: () => {
        set({ presets: [...BUILT_IN_PRESETS, ...get().presets.filter(p => !p.isBuiltIn)], customDefaults: null, updatedAt: Date.now() })
      }
    }),
    {
      name: 'detectorapp-presets',
      storage: createJSONStorage(() => accountStorage),
      version: 35,
      migrate: (persistedState: unknown, version: number) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return {
            presets: [...BUILT_IN_PRESETS],
            customDefaults: null,
            updatedAt: 0,
            carrousels: {}
          }
        }

        const state = persistedState as Partial<PresetState>

        if (version < 13) {
          return {
            presets: [...BUILT_IN_PRESETS],
            customDefaults: null,
            carrousels: {}
          }
        }

        // Versie 35: eigen versies per carrouselstand worden onderdeel van de carrouselsamenstelling.
        const gegevens = normaliseerPresetGegevens({ presets: Array.isArray(state.presets) ? state.presets : [...BUILT_IN_PRESETS], carrousels: state.carrousels })

        return {
          ...state,
          presets: gegevens.presets,
          carrousels: gegevens.carrousels,
          customDefaults: Array.isArray(state.customDefaults)
            ? normalizePresetCollection(state.customDefaults)
            : null,
          updatedAt: typeof state.updatedAt === 'number' ? state.updatedAt : 0
        }
      },
      // Opgeslagen carrousels van een oudere indeling ook omzetten als de opslagversie al gelijk is.
      // Fout tot 2.55.1: de indeling van 14 dec (CAROUSEL_VERSIE 2) kwam na opslagversie 35, dus een
      // toestel zonder inlog (pc) hield de oude zeven perioden; via de cloud ging het wel goed.
      merge: (persisted: unknown, current: PresetState) => {
        const state = (persisted && typeof persisted === 'object' ? persisted : {}) as Partial<PresetState>
        const versie = (state.carrousels as CarouselConfig | undefined)?.versie ?? 1
        if (versie >= CAROUSEL_VERSIE) return { ...current, ...state }
        const gegevens = normaliseerPresetGegevens({ presets: Array.isArray(state.presets) ? state.presets : [...BUILT_IN_PRESETS], carrousels: state.carrousels })
        return { ...current, ...state, presets: gegevens.presets, carrousels: gegevens.carrousels }
      }
    }
  )
)
