/**
 * Meten zoals Google Maps (Bob, 22-12-2026): een vizier in het midden van de kaart. Schuif de kaart,
 * tik op + om een punt te zetten; de afstand loopt live mee tot het vizier. Tikken op de kaart zet
 * ook een punt. Terug haalt het laatste punt weg, sluiten wist de meting.
 */
import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Ruler, Plus, Undo2, Trash2, X } from 'lucide-react'
import { useMapStore, useUIStore, useSettingsStore } from '../../store'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Feature from 'ol/Feature'
import { LineString, Point, MultiPoint } from 'ol/geom'
import { Style, Stroke, Fill, Circle as CircleStyle } from 'ol/style'
import { unByKey } from 'ol/Observable'
import { useControlSlot } from '../../hooks/useControlSlot'
import { SAFE_BOTTOM } from '../../config/controlLayout'
import { formatAfstand, totaalTotVizier, type Punt } from '../../utils/meten'
import { Z } from '../../config/kaartVolgorde'

const BLAUW = '#2563eb'

export function MeasureTool() {
  const map = useMapStore(state => state.map)
  const setDrawingMode = useUIStore(state => state.setDrawingMode)
  const isActive = useUIStore(state => state.activeWindow === 'measure')
  const openWindow = useUIStore(state => state.openWindow)
  const closeWindow = useUIStore(state => state.closeWindow)
  const showMeasureTool = useSettingsStore(state => state.showMeasureTool)
  const [punten, setPunten] = useState<Punt[]>([])
  const [vizier, setVizier] = useState<Punt | null>(null)
  const sourceRef = useRef<VectorSource | null>(null)

  // Laag voor de meting (boven alle kaartlagen)
  useEffect(() => {
    if (!map) return
    const source = new VectorSource()
    sourceRef.current = source
    const layer = new VectorLayer({ source, zIndex: Z.meten, properties: { name: 'measure-layer' } })
    map.addLayer(layer)
    return () => { map.removeLayer(layer) }
  }, [map])

  // Geen pop-ups tijdens het meten
  useEffect(() => {
    setDrawingMode(isActive)
    return () => { if (isActive) setDrawingMode(false) }
  }, [isActive, setDrawingMode])

  // Vizier volgt het midden van de kaart; tikken op de kaart zet een punt
  useEffect(() => {
    if (!map || !isActive) return
    const view = map.getView()
    const midden = () => { const c = view.getCenter(); if (c) setVizier([c[0], c[1]]) }
    midden()
    const k1 = view.on('change:center', midden)
    const k2 = map.on('click', e => setPunten(p => [...p, [e.coordinate[0], e.coordinate[1]]]))
    return () => { unByKey(k1); unByKey(k2) }
  }, [map, isActive])

  // Tekenen: vaste lijn door de punten, stippellijn naar het vizier
  useEffect(() => {
    const source = sourceRef.current
    if (!source) return
    source.clear()
    if (!isActive || !punten.length) return
    if (punten.length > 1) {
      const lijn = new Feature(new LineString(punten))
      lijn.setStyle([new Style({ stroke: new Stroke({ color: 'white', width: 6 }) }), new Style({ stroke: new Stroke({ color: BLAUW, width: 3 }) })])
      source.addFeature(lijn)
    }
    if (vizier) {
      const stuk = new Feature(new LineString([punten[punten.length - 1], vizier]))
      stuk.setStyle(new Style({ stroke: new Stroke({ color: BLAUW, width: 3, lineDash: [8, 8] }) }))
      source.addFeature(stuk)
    }
    const stippen = new Feature(new MultiPoint(punten))
    stippen.setStyle(new Style({ image: new CircleStyle({ radius: 6, fill: new Fill({ color: 'white' }), stroke: new Stroke({ color: BLAUW, width: 3 }) }) }))
    source.addFeature(stippen)
    const start = new Feature(new Point(punten[0]))
    start.setStyle(new Style({ image: new CircleStyle({ radius: 6, fill: new Fill({ color: BLAUW }), stroke: new Stroke({ color: 'white', width: 2 }) }) }))
    source.addFeature(start)
  }, [punten, vizier, isActive])

  const sluit = () => { closeWindow(); setPunten([]) }
  const toggleMeasure = () => { if (isActive) sluit(); else { setPunten([]); openWindow('measure') } }
  const voegToe = () => { if (vizier) setPunten(p => [...p, vizier]) }

  const slotStyle = useControlSlot('measure', showMeasureTool)
  if (!showMeasureTool) return null
  const totaal = totaalTotVizier(punten, vizier)

  return (
    <>
      <motion.button
        onClick={toggleMeasure}
        className={`fixed z-[800] w-11 h-11 flex items-center justify-center rounded-xl shadow-sm border-0 outline-none transition-colors backdrop-blur-sm ${isActive ? 'bg-blue-500' : 'bg-white/80 hover:bg-white/90'}`}
        style={slotStyle}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        title="Afstanden meten"
        aria-label="Afstanden meten"
      >
        <Ruler size={20} className={isActive ? 'text-white' : 'text-blue-500 drop-shadow-[1px_1px_1px_rgba(0,0,0,0.15)]'} />
      </motion.button>

      {isActive && (
        <>
          {/* Vizier in het midden van het scherm (= midden van de kaart) */}
          <div aria-hidden className="fixed left-1/2 top-1/2 z-[900] pointer-events-none" style={{ transform: 'translate(-50%, -50%)' }}>
            <svg width="44" height="44" viewBox="0 0 44 44">
              <circle cx="22" cy="22" r="9" fill="none" stroke="white" strokeWidth="5" />
              <circle cx="22" cy="22" r="9" fill="none" stroke={BLAUW} strokeWidth="2.5" />
              <path d="M22 2v10M22 32v10M2 22h10M32 22h10" stroke="white" strokeWidth="5" strokeLinecap="round" />
              <path d="M22 2v10M22 32v10M2 22h10M32 22h10" stroke={BLAUW} strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>

          {/* Balk onderaan: afstand groot, knoppen eronder */}
          <div
            role="region"
            aria-label="Meten"
            className="detect-window fixed z-[1100] left-1/2 -translate-x-1/2 rounded-2xl shadow-lg"
            style={{ bottom: `calc(${SAFE_BOTTOM} + 60px)`, width: 'min(92vw, 360px)' }}
          >
            <div className="flex items-center justify-between pl-4 pr-1 pt-1">
              <span className="text-xs" style={{ color: 'var(--detect-window-muted)' }}>{punten.length ? 'Totale afstand' : 'Schuif de kaart naar het beginpunt en tik op Punt'}</span>
              <button type="button" onClick={sluit} aria-label="Meten sluiten" className="detect-window-icon-button" style={{ minWidth: 44, minHeight: 44 }}><X size={18} /></button>
            </div>
            <div className="px-4 -mt-1 text-3xl font-bold tabular-nums" aria-live="polite" data-meting>{formatAfstand(totaal)}</div>
            <div className="grid grid-cols-3 gap-2 p-3">
              <button type="button" onClick={() => setPunten(p => p.slice(0, -1))} disabled={!punten.length} className="detect-window-secondary-button flex items-center justify-center gap-1 disabled:opacity-40" style={{ minHeight: 48 }} aria-label="Laatste punt weghalen">
                <Undo2 size={18} /> Terug
              </button>
              <button type="button" onClick={voegToe} className="flex items-center justify-center gap-1 rounded-xl border-0 font-semibold text-white" style={{ minHeight: 48, background: BLAUW }} aria-label="Punt toevoegen">
                <Plus size={20} /> Punt
              </button>
              <button type="button" onClick={() => setPunten([])} disabled={!punten.length} className="detect-window-secondary-button flex items-center justify-center gap-1 disabled:opacity-40" style={{ minHeight: 48 }} aria-label="Meting wissen">
                <Trash2 size={18} /> Wis
              </button>
            </div>
          </div>
        </>
      )}
    </>
  )
}
