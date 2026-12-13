import './style.css'
import { PlaceList } from './components/Places/PlaceList'
import { MapContainer } from './components/Map/MapContainer'
import { GpsButton } from './components/GPS/GpsButton'
import { GpsMarker } from './components/GPS/GpsMarker'
import { LayerControlButton } from './components/LayerControl/LayerControlButton'
import { ThemesPanel } from './components/LayerControl/ThemesPanel'
import { Popup } from './components/Map/Popup'
import { LongPressMenu } from './components/Map/LongPressMenu'
import { PresetButtons } from './components/UI/PresetButtons'
import { CarouselButtons } from './components/UI/CarouselButtons'
import { CarouselManager } from './components/UI/CarouselManager'
import { CompassButton } from './components/UI/CompassButton'
import { OpacitySliders } from './components/UI/OpacitySliders'
import { SearchBox } from './components/UI/SearchBox'
import { SettingsPanel } from './components/UI/SettingsPanel'
import { HamburgerMenu } from './components/UI/HamburgerMenu'
import { InfoButton } from './components/UI/InfoButton'
// HillshadeControls uitgeschakeld - WebGL werkt niet in OL 10.7
import { AddVondstForm } from './components/Vondst/AddVondstForm'
import { AddVondstButton } from './components/Vondst/AddVondstButton'
import { RouteRecordButton, RouteRecordingLayer, SavedRoutesLayer, CoverageHeatmapLayer, GridOverlayLayer, RouteDashboard } from './components/Route'
import { WeatherWidget, RainRadarLayer } from './components/Weather'
import { LocalVondstMarkers } from './components/Vondst/LocalVondstMarkers'
import { CustomLayerMarkers } from './components/CustomLayers'
import { CustomPointMarkers, CreateLayerModal, AddPointModal } from './components/CustomPoints'
import { PermissionParcelsLayer } from './components/Permissions/PermissionParcelsLayer'
import { PermissionEditor } from './components/Permissions/PermissionEditor'
import { PermissionOwners } from './components/Permissions/PermissionOwners'
import { OfflineIndicator } from './components/UI/OfflineIndicator'
import { MonumentSearch } from './components/UI/MonumentSearch'
import { MonumentFilter } from './components/UI/MonumentFilter'
import { DatasetMarkers } from './components/Datasets/DatasetMarkers'
import { DatasetFilter } from './components/Datasets/DatasetFilter'
import { useSharedDatasets } from './hooks/useSharedDatasets'
import { WelcomeModal } from './components/UI/WelcomeModal'
import { ChangeLogModal } from './components/UI/ChangeLogModal'
import { HandleidingModal } from './components/UI/HandleidingModal'
import { MeasureTool } from './components/UI/MeasureTool'
import { DrawTool } from './components/UI/DrawTool'
import { PrintTool } from './components/UI/PrintTool'
import { useHeading } from './hooks/useHeading'
import { useBuddyWrites } from './hooks/useBuddyWrites'
import { useBuddyLayers } from './hooks/useBuddyLayers'
import { useSettingsStore, useUIStore, useWeatherStore, useGPSStore, useAuthStore } from './store'
import { useCustomLayerStore } from './store/customLayerStore'
import { seedFrance2026LayerIfPresent } from './utils/france2026Seed'
import { removeRetiredRaap35Points } from './utils/retiredRaap35Cleanup'
import { useCustomPointLayerStore } from './store/customPointLayerStore'
import { AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useStartupWindows } from './hooks/useStartupWindows'

function App() {
  const accountUid = useAuthStore(state => state.user?.uid)
  // Initialize hooks
  useHeading()
  useBuddyLayers()
  useBuddyWrites()
  useSharedDatasets()

  const customLayers = useCustomLayerStore(state => state.layers)
  useEffect(() => {
    seedFrance2026LayerIfPresent()
  }, [customLayers])
  // 2.38.0 zette RAAP 35-punten in Vondsten en locaties; Bob wil ze als eigen laag. Opruimen.
  const pointLayers = useCustomPointLayerStore(state => state.layers)
  useEffect(() => {
    removeRetiredRaap35Points()
  }, [pointLayers, accountUid])
  // Keep a passive current position available for the blue startup dot.
  // iOS standalone PWAs can resume without remounting the React tree, so
  // refresh it on pageshow / when the app becomes visible again as well.
  const fetchPassivePosition = useGPSStore(state => state.fetchPassivePosition)
  useEffect(() => {
    const refreshPassivePosition = () => fetchPassivePosition()
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshPassivePosition()
    }

    refreshPassivePosition()
    window.addEventListener('pageshow', refreshPassivePosition)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      window.removeEventListener('pageshow', refreshPassivePosition)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [fetchPassivePosition])

  // Get font scale setting (80-150%)
  const fontScale = useSettingsStore(state => state.fontScale)
  const uiTheme = useSettingsStore(state => state.uiTheme)
  const colorScheme = useSettingsStore(state => state.colorScheme)
  const [systemDark, setSystemDark] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  )
  const resolvedColorScheme = colorScheme === 'system' ? (systemDark ? 'dark' : 'light') : colorScheme

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    setSystemDark(media.matches)
    media.addEventListener?.('change', handleChange)
    return () => media.removeEventListener?.('change', handleChange)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.detectColorScheme = resolvedColorScheme
    document.documentElement.style.colorScheme = resolvedColorScheme

    let metaTheme = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null
    if (!metaTheme) {
      metaTheme = document.createElement('meta')
      metaTheme.name = 'theme-color'
      document.head.appendChild(metaTheme)
    }
    metaTheme.content = resolvedColorScheme === 'dark' ? '#111827' : '#ffffff'
  }, [resolvedColorScheme])

  // Base size is 14px, scale it based on setting
  const baseFontSize = 14 * fontScale / 100

  // Vondst form state
  const vondstFormOpen = useUIStore(state => state.activeWindow === 'vondstForm')
  const vondstFormLocation = useUIStore(state => state.vondstFormLocation)
  const closeVondstForm = useUIStore(state => state.closeVondstForm)

  // Route dashboard state
  const routeDashboardOpen = useUIStore(state => state.activeWindow === 'routeDashboard')
  const toggleRouteDashboard = useUIStore(state => state.toggleRouteDashboard)

  // Monument search state
  const monumentSearchOpen = useUIStore(state => state.activeWindow === 'monumentSearch')
  const closeMonumentSearch = useUIStore(state => state.closeMonumentSearch)

  // Rain radar state
  const showBuienradar = useWeatherStore(state => state.showBuienradar)
  const setShowBuienradar = useWeatherStore(state => state.setShowBuienradar)

  // Central window state: exactly one app window can be active.
  const closeWindow = useUIStore(state => state.closeWindow)

  const { welcomeModalOpen, manualOpen, changeLogOpen, closeChangeLog, handleWelcomeClose, handleOpenManual } = useStartupWindows()

  return (
    <div data-detect-theme={uiTheme} data-detect-color-scheme={resolvedColorScheme} style={{ fontSize: `${baseFontSize}px` }}>
      <OfflineIndicator />
      <MapContainer />
      <GpsMarker />
      <LocalVondstMarkers />
      <CustomLayerMarkers />
      <DatasetMarkers />
      <CustomPointMarkers />
      <PermissionParcelsLayer />
      <RouteRecordingLayer />
      <SavedRoutesLayer />
      <CoverageHeatmapLayer />
      <GridOverlayLayer />
      <Popup key={`popup-${accountUid || 'signed-out'}`} />
      <LongPressMenu />
      <SearchBox />
      <GpsButton />
      <AddVondstButton />
      <RouteRecordButton />
      <LayerControlButton />
      <ThemesPanel />
      <OpacitySliders />
      <HamburgerMenu />
      <PresetButtons />
      <CarouselButtons />
      <CarouselManager />
      <MeasureTool />
      <DrawTool />
      <PrintTool />
      <InfoButton />
      <CompassButton />
      <WeatherWidget />
      <PlaceList key={`places-${accountUid || 'signed-out'}`} />
      <RainRadarLayer
        isVisible={showBuienradar}
        onClose={() => setShowBuienradar(false)}
      />
      <SettingsPanel />
      <CreateLayerModal />
      <AddPointModal />
      <PermissionEditor />
      <PermissionOwners />
      <RouteDashboard
        isOpen={routeDashboardOpen}
        onClose={toggleRouteDashboard}
      />
      <AnimatePresence>
        {vondstFormOpen && (
          <AddVondstForm
            onClose={closeVondstForm}
            initialLocation={vondstFormLocation || undefined}
          />
        )}
      </AnimatePresence>
      <MonumentSearch
        isOpen={monumentSearchOpen}
        onClose={closeMonumentSearch}
      />
      <MonumentFilter />
      <DatasetFilter />
      <WelcomeModal
        isOpen={welcomeModalOpen}
        onClose={handleWelcomeClose}
        onOpenManual={handleOpenManual}
      />
      <HandleidingModal
        isOpen={manualOpen}
        onClose={closeWindow}
      />
      <ChangeLogModal
        isOpen={changeLogOpen}
        onClose={closeChangeLog}
      />
    </div>
  )
}

export default App
