import { create } from 'zustand'
import type { PlaceListScope } from '../utils/placeList'
import type { UserLayerTarget } from '../utils/userLayerCatalog'

export type UIWindowId =
  | 'menu' | 'layers' | 'layerControl' | 'legend' | 'backgrounds' | 'settings'
  | 'info' | 'manual' | 'welcome' | 'presets' | 'changeLog' | 'monumentSearch'
  | 'monumentFilter' | 'datasetFilter' | 'vondstForm' | 'vondstDashboard' | 'createLayer' | 'addPoint'
  | 'layerManager' | 'layerDashboard' | 'routeDashboard' | 'importLayer' | 'print'
  | 'placeList' | 'opacity' | 'timeTravel' | 'measure' | 'draw'
  | 'permissionEditor' | 'permissionOwners' | 'carousel'

interface UIState {
  placeListScope: PlaceListScope
  placeListRequest: number
  /** Zoekwoord waarmee de lijst opent (bijv. vanuit AMK doorzoeken). */
  placeListQuery: string
  openPlaceList: (scope?: PlaceListScope, query?: string) => void
  activeWindow: UIWindowId | null
  returnWindow: UIWindowId | null
  vondstFormLocation: { lat: number; lng: number } | null
  addPointModalLayerTarget: UserLayerTarget | null
  addPointModalLocation: { lat: number; lng: number } | null
  layerDashboardLayerId: string | null
  isDrawingMode: boolean
  collapsedCategories: Set<string>
  openWindow: (window: UIWindowId, returnTo?: UIWindowId | null) => void
  toggleWindow: (window: UIWindowId) => void
  closeWindow: () => void
  backWindow: () => void
  closeAllPanels: () => void
  toggleLayerControl: () => void
  toggleLegend: () => void
  toggleBackgroundsPanel: () => void
  toggleThemesPanel: () => void
  toggleSettingsPanel: () => void
  toggleInfoPanel: () => void
  togglePresetsPanel: () => void
  openChangeLog: () => void
  closeChangeLog: () => void
  toggleCategory: (category: string) => void
  setLayerControlOpen: (open: boolean) => void
  setLegendOpen: (open: boolean) => void
  openVondstForm: (location?: { lat: number; lng: number }) => void
  closeVondstForm: () => void
  toggleVondstDashboard: () => void
  openCreateLayerModal: () => void
  closeCreateLayerModal: () => void
  openAddPointModal: (layer: UserLayerTarget, location: { lat: number; lng: number }) => void
  closeAddPointModal: () => void
  openLayerManagerModal: () => void
  closeLayerManagerModal: () => void
  openLayerDashboard: (layerId: string) => void
  closeLayerDashboard: () => void
  toggleRouteDashboard: () => void
  toggleMonumentSearch: () => void
  monumentSearchQuery: string
  openMonumentSearch: (query?: string) => void
  closeMonumentSearch: () => void
  toggleMonumentFilter: () => void
  closeMonumentFilter: () => void
  setDrawingMode: (active: boolean) => void
}

const closeWindowState = { activeWindow: null, returnWindow: null } as const

export const useUIStore = create<UIState>()((set, get) => ({
  placeListScope: 'visible', placeListRequest: 0, placeListQuery: '',
  openPlaceList: (placeListScope = 'visible', placeListQuery = '') => set(state => ({activeWindow: 'placeList', returnWindow: null, placeListScope, placeListQuery, placeListRequest: state.placeListRequest + 1})),
  activeWindow: null, returnWindow: null,
  vondstFormLocation: null,
  addPointModalLayerTarget: null, addPointModalLocation: null,
  layerDashboardLayerId: null, isDrawingMode: false,
  collapsedCategories: new Set<string>(),
  // Eén centrale schakelaar: een nieuw venster vervangt altijd het oude.
  openWindow: (activeWindow, returnWindow = null) => set({ activeWindow, returnWindow }),
  toggleWindow: (window) => set(state => state.activeWindow === window ? closeWindowState : { activeWindow: window, returnWindow: null }),
  closeWindow: () => set(closeWindowState),
  backWindow: () => { const returnWindow = get().returnWindow; set(returnWindow ? { activeWindow: returnWindow, returnWindow: null } : closeWindowState) },
  closeAllPanels: () => set(closeWindowState),
  toggleLayerControl: () => get().toggleWindow('layerControl'),
  toggleLegend: () => get().toggleWindow('legend'),
  toggleBackgroundsPanel: () => get().toggleWindow('backgrounds'),
  toggleThemesPanel: () => get().toggleWindow('layers'),
  toggleSettingsPanel: () => get().toggleWindow('settings'),
  toggleInfoPanel: () => get().toggleWindow('info'),
  togglePresetsPanel: () => get().toggleWindow('presets'),
  openChangeLog: () => get().openWindow('changeLog'),
  closeChangeLog: () => { if (get().activeWindow === 'changeLog') get().closeWindow() },
  toggleCategory: (category) => set(state => { const collapsedCategories = new Set(state.collapsedCategories); collapsedCategories.has(category) ? collapsedCategories.delete(category) : collapsedCategories.add(category); return { collapsedCategories } }),
  setLayerControlOpen: (open) => open ? get().openWindow('layerControl') : get().activeWindow === 'layerControl' ? get().closeWindow() : undefined,
  setLegendOpen: (open) => open ? get().openWindow('legend') : get().activeWindow === 'legend' ? get().closeWindow() : undefined,
  openVondstForm: (location) => set({ activeWindow: 'vondstForm', returnWindow: null, vondstFormLocation: location || null }),
  closeVondstForm: () => set(state => ({ ...(state.activeWindow === 'vondstForm' ? closeWindowState : {}), vondstFormLocation: null })),
  toggleVondstDashboard: () => get().toggleWindow('vondstDashboard'),
  openCreateLayerModal: () => get().openWindow('createLayer'),
  closeCreateLayerModal: () => { if (get().activeWindow === 'createLayer') get().closeWindow() },
  openAddPointModal: (layer, location) => set({ activeWindow: 'addPoint', returnWindow: null, addPointModalLayerTarget: layer, addPointModalLocation: location }),
  closeAddPointModal: () => set(state => ({ ...(state.activeWindow === 'addPoint' ? closeWindowState : {}), addPointModalLayerTarget: null, addPointModalLocation: null })),
  openLayerManagerModal: () => get().openWindow('layerManager'),
  closeLayerManagerModal: () => { if (get().activeWindow === 'layerManager') get().closeWindow() },
  openLayerDashboard: (layerId) => set({ activeWindow: 'layerDashboard', returnWindow: 'layerManager', layerDashboardLayerId: layerId }),
  closeLayerDashboard: () => set(state => ({ ...(state.activeWindow === 'layerDashboard' ? closeWindowState : {}), layerDashboardLayerId: null })),
  toggleRouteDashboard: () => get().toggleWindow('routeDashboard'),
  toggleMonumentSearch: () => get().toggleWindow('monumentSearch'),
  monumentSearchQuery: '',
  openMonumentSearch: (query = '') => { set({ monumentSearchQuery: query }); get().openWindow('monumentSearch') },
  closeMonumentSearch: () => { if (get().activeWindow === 'monumentSearch') get().closeWindow() },
  toggleMonumentFilter: () => get().toggleWindow('monumentFilter'),
  closeMonumentFilter: () => { if (get().activeWindow === 'monumentFilter') get().closeWindow() },
  setDrawingMode: (isDrawingMode) => set({ isDrawingMode })
}))
