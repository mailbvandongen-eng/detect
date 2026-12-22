/**
 * Reset (linksonder): lichtgrijze kaart, alle lagen uit, GPS uit, zoom naar Nederland,
 * met een paar seconden "Ongedaan maken". Tot 2.59.0 zat deze knop in PresetButtons;
 * de presetknop is weg (22-12-2026), Reset blijft precies zoals hij was.
 */
import { useEffect, useRef, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { motion } from 'framer-motion'
import { fromLonLat, toLonLat } from 'ol/proj'
import { useLayerStore, useGPSStore, useUIStore, useMapStore } from '../../store'
import { useMonumentFilterStore } from '../../store/monumentFilterStore'
import { applyPresetSnapshot, captureCurrentPresetSnapshot, type Preset } from '../../store/presetStore'
import { useDatasetStore } from '../../store/datasetStore'
import { runCarouselReset } from '../../store/carouselReset'
import { useCustomLayerStore } from '../../store/customLayerStore'
import { useCustomPointLayerStore } from '../../store/customPointLayerStore'
import { useControlSlot } from '../../hooks/useControlSlot'
import { BASE_LAYER_NAMES } from '../../config/baseLayers'

const BASE_LAYERS: string[] = [...BASE_LAYER_NAMES, 'TMK 1850', 'Bonnebladen 1900', 'Topotijdreis']
const NL_CENTER = [5.2913, 52.1326]
const NL_ZOOM = 8

export function ResetButton() {
  const setLayerVisibility = useLayerStore(state => state.setLayerVisibility)
  const stopTracking = useGPSStore(state => state.stopTracking)
  const clearMonumentFilter = useMonumentFilterStore(state => state.clearFilter)
  const map = useMapStore(state => state.map)
  const closeAllPanels = useUIStore(state => state.closeAllPanels)
  const visible = useLayerStore(state => state.visible)
  const [undoSnapshot, setUndoSnapshot] = useState<Preset | null>(null)
  const undoTimer = useRef<number | null>(null)
  useEffect(() => () => { if (undoTimer.current) window.clearTimeout(undoTimer.current) }, [])

  const resetAll = () => {
    closeAllPanels()

    // Bewaar de huidige kaart, zodat de reset een paar seconden terug te draaien is.
    const view = map?.getView()
    const center = view?.getCenter()
    const zoom = view?.getZoom()
    setUndoSnapshot({
      id: 'undo-reset',
      name: 'Kaart voor reset',
      icon: 'Layers',
      isBuiltIn: false,
      ...captureCurrentPresetSnapshot(),
      mapView: center && typeof zoom === 'number' ? { center: toLonLat(center) as [number, number], zoom } : null,
    })
    if (undoTimer.current) window.clearTimeout(undoTimer.current)
    undoTimer.current = window.setTimeout(() => setUndoSnapshot(null), 8000)

    // Alles behalve de bekende basislagen is een overlay.
    Object.keys(visible)
      .filter(layerName => !BASE_LAYERS.includes(layerName))
      .forEach(layerName => setLayerVisibility(layerName, false))
    BASE_LAYERS.forEach(layerName => setLayerVisibility(layerName, layerName === 'Esri (licht)'))
    for (const layerName of BASE_LAYER_NAMES) useLayerStore.getState().setLayerOpacity(layerName, 1)
    setLayerVisibility('Labels Overlay', true)

    runCarouselReset()
    // Ook de vaste ARCHIS-lagen gaan uit (en geven hun geheugen terug).
    const datasets = useDatasetStore.getState()
    datasets.datasets.filter(d => d.vast && d.zichtbaar).forEach(d => datasets.toggleVisibility(d.id))
    for (const store of [useCustomLayerStore, useCustomPointLayerStore]) {
      const state = store.getState()
      state.layers.filter(layer => layer.visible).forEach(layer => state.toggleVisibility(layer.id))
    }
    stopTracking()
    clearMonumentFilter()
    map?.getView().animate({ center: fromLonLat(NL_CENTER), zoom: NL_ZOOM, duration: 500 })
  }

  const undoReset = () => {
    if (!undoSnapshot) return
    applyPresetSnapshot(undoSnapshot)
    setUndoSnapshot(null)
    if (undoTimer.current) window.clearTimeout(undoTimer.current)
  }

  const resetSlot = useControlSlot('reset')

  return (
    <>
      <motion.button
        onClick={resetAll}
        style={resetSlot}
        className="fixed z-[800] w-11 h-11 flex items-center justify-center bg-white/80 hover:bg-white/90 rounded-xl shadow-sm border-0 outline-none transition-colors backdrop-blur-sm"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        title="Reset - lichtgrijze kaart, alle lagen uit, GPS uit"
      >
        <RotateCcw size={20} className="text-gray-600 drop-shadow-[1px_1px_1px_rgba(0,0,0,0.15)]" />
      </motion.button>

      {undoSnapshot && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 z-[1200] flex items-center gap-3 pl-4 pr-1 py-1 rounded-xl bg-gray-800/90 text-white shadow-lg backdrop-blur-sm"
          style={{ bottom: 'calc(max(8px, env(safe-area-inset-bottom, 0px)) + 48px)', height: '44px', fontSize: '0.9em' }}
        >
          <span className="whitespace-nowrap">Kaart gereset</span>
          <button type="button" onClick={undoReset} className="min-h-[36px] px-3 rounded-lg border-0 outline-none bg-transparent text-blue-300 font-medium hover:bg-white/10 whitespace-nowrap">
            Ongedaan maken
          </button>
        </div>
      )}
    </>
  )
}
