import { useEffect, useRef, useState } from 'react'
import { FileCheck2, Loader2, Phone, X } from 'lucide-react'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import Feature from 'ol/Feature'
import GeoJSON from 'ol/format/GeoJSON'
import { Fill, Stroke, Style, Text } from 'ol/style'
import { fromLonLat, toLonLat, transformExtent } from 'ol/proj'
import type { MapBrowserEvent } from 'ol'
import { useMapStore, useUIStore } from '../../store'
import { useCustomPointLayerStore, standaardLaagKleur } from '../../store/customPointLayerStore'
import { usePermissionStore } from '../../store/permissionStore'
import { AppWindow } from '../UI/AppWindow'
import { LayerColorSettings } from '../UI/LayerColorSettings'
import { STANDAARD_VLAK_DEKKING, metDekking, vlakDekking } from '../../utils/color'
import {
  centerOf, containsPoint, fetchParcelAt, fetchParcelsInBbox, formatArea, getParcelGeometry,
  type Parcel, type ParcelRef,
} from '../../utils/kadasterParcels'
import { DEFAULT_PERMISSION_LAYER_NAME, PERMISSION_CATEGORY, getPermissionParcels, isPermissionLayer, totalArea } from '../../utils/permissions'
import { Z } from '../../config/kaartVolgorde'

const MIN_PICK_ZOOM = 15
const format = new GeoJSON()
const outlineStyle = new Style({ stroke: new Stroke({ color: 'rgba(17,24,39,0.75)', width: 1.2 }), fill: new Fill({ color: 'rgba(255,255,255,0.01)' }) })

/** Gekozen percelen in de kleur en dekking van hun laag (rand altijd vol). */
function selectedStyle(label: string, color: string, fillOpacity: number | undefined) {
  return new Style({
    fill: new Fill({ color: metDekking(color, vlakDekking(fillOpacity)) }),
    stroke: new Stroke({ color, width: 3 }),
    text: new Text({ text: label, font: '600 12px system-ui, sans-serif', fill: new Fill({ color: '#1f2937' }), stroke: new Stroke({ color: '#ffffff', width: 3 }), overflow: true }),
  })
}

const toRef = (parcel: Parcel): ParcelRef => ({ id: parcel.id, label: parcel.label, ...(parcel.area ? { area: parcel.area } : {}) })

/**
 * Perceelkiezer voor een toestemming: percelen in beeld worden getoond, een
 * tik zet een perceel aan of uit. Onderin naam, telefoon en notitie van de
 * eigenaar. Werkt voor een nieuwe toestemming en voor het aanpassen.
 */
export function PermissionEditor() {
  const isOpen = useUIStore(state => state.activeWindow === 'permissionEditor')
  const backWindow = useUIStore(state => state.backWindow)
  const setDrawingMode = useUIStore(state => state.setDrawingMode)
  const map = useMapStore(state => state.map)
  const editor = usePermissionStore(state => state.editor)
  const setHighlight = usePermissionStore(state => state.setHighlight)
  const { layers, addLayer, updateLayer, addPoint, updatePoint } = useCustomPointLayerStore()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [notes, setNotes] = useState('')
  const [selected, setSelected] = useState<Parcel[]>([])
  const [inView, setInView] = useState<Parcel[]>([])
  const [loading, setLoading] = useState(false)
  const [zoomTooLow, setZoomTooLow] = useState(false)
  const [error, setError] = useState('')
  const [targetLayerId, setTargetLayerId] = useState<string>('')
  // Kleur en vlakken voor een nieuwe toestemmingenlaag (bij een bestaande laag direct op de laag).
  const [newColor, setNewColor] = useState<string | null>(null)
  const [newFill, setNewFill] = useState(STANDAARD_VLAK_DEKKING)
  const selectedRef = useRef<Parcel[]>([])
  selectedRef.current = selected
  const inViewRef = useRef<Parcel[]>([])
  const pickerLayerRef = useRef<VectorLayer<VectorSource> | null>(null)
  inViewRef.current = inView

  const permissionLayers = layers.filter(layer => !layer.archived && layer.buddyRole !== 'read' && isPermissionLayer(layer))
  const existingLayer = layers.find(layer => layer.id === editor.layerId)
  const existingPoint = existingLayer?.points.find(point => point.id === editor.pointId)
  const targetLayer = existingLayer ?? layers.find(layer => layer.id === targetLayerId && targetLayerId !== '__new__')
  const layerColor = targetLayer ? targetLayer.color : (newColor ?? standaardLaagKleur())
  const layerFill = targetLayer ? targetLayer.fillOpacity : newFill
  const kleurAanpasbaar = !targetLayer || !targetLayer.buddyLayerId || targetLayer.buddyRole === 'owner'
  const zetKleur = (color: string) => { if (targetLayer) updateLayer(targetLayer.id, { color }); else setNewColor(color) }
  const zetVlakken = (fillOpacity: number) => { if (targetLayer) updateLayer(targetLayer.id, { fillOpacity }); else setNewFill(fillOpacity) }

  // Formulier vullen bij openen.
  useEffect(() => {
    if (!isOpen) return
    setError('')
    setInView([])
    setName(existingPoint?.name || '')
    setPhone(existingPoint?.phone || '')
    setNotes(existingPoint?.notes || '')
    setTargetLayerId(editor.layerId || permissionLayers[0]?.id || '')
    setNewColor(null)
    setNewFill(STANDAARD_VLAK_DEKKING)
    setSelected([])
    const refs = existingPoint ? getPermissionParcels(existingPoint) || [] : []
    void Promise.all(refs.map(getParcelGeometry)).then(parcels => setSelected(parcels.filter((p): p is Parcel => !!p)))
    if (!existingPoint && editor.location && map) {
      const [lon, lat] = editor.location
      map.getView().animate({ center: fromLonLat([lon, lat]), zoom: Math.max(map.getView().getZoom() || 0, 17), duration: 300 })
      void fetchParcelAt(lon, lat).then(parcel => { if (parcel) setSelected(current => current.some(p => p.id === parcel.id) ? current : [...current, parcel]) }).catch(() => {})
    } else if (existingPoint && map) {
      void Promise.all(refs.map(getParcelGeometry)).then(parcels => {
        const geometries = parcels.filter((p): p is Parcel => !!p).map(p => format.readGeometry(p.geometry, { featureProjection: 'EPSG:3857' }))
        if (!geometries.length) return
        const extent = geometries.reduce((acc, g) => { const e = g.getExtent(); return [Math.min(acc[0], e[0]), Math.min(acc[1], e[1]), Math.max(acc[2], e[2]), Math.max(acc[3], e[3])] }, [Infinity, Infinity, -Infinity, -Infinity])
        map.getView().fit(extent, { padding: [60, 40, 340, 40], maxZoom: 17, duration: 300 })
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editor.layerId, editor.pointId])

  // Popups en lang drukken uit zolang de kiezer open is.
  useEffect(() => {
    if (!isOpen) return
    setDrawingMode(true)
    return () => setDrawingMode(false)
  }, [isOpen, setDrawingMode])

  // Percelen in beeld laden.
  useEffect(() => {
    if (!isOpen || !map) return
    let controller: AbortController | null = null
    const load = () => {
      const view = map.getView()
      const zoom = view.getZoom() || 0
      setZoomTooLow(zoom < MIN_PICK_ZOOM)
      if (zoom < MIN_PICK_ZOOM) { setInView([]); return }
      controller?.abort()
      controller = new AbortController()
      const bbox = transformExtent(view.calculateExtent(map.getSize()), 'EPSG:3857', 'EPSG:4326') as [number, number, number, number]
      setLoading(true)
      fetchParcelsInBbox(bbox, controller.signal)
        .then(parcels => { setInView(parcels); setError('') })
        .catch(err => { if ((err as Error).name !== 'AbortError') setError('Percelen konden niet bij het Kadaster worden opgehaald. Controleer de verbinding.') })
        .finally(() => setLoading(false))
    }
    load()
    map.on('moveend', load)
    return () => { map.un('moveend', load); controller?.abort() }
  }, [isOpen, map])

  // Kaartlaag met perceelgrenzen en gekozen percelen.
  useEffect(() => {
    if (!isOpen || !map) return
    const layer = new VectorLayer({ source: new VectorSource(), zIndex: Z.perceelkiezer, properties: { title: 'Perceelkiezer' } })
    map.addLayer(layer)
    pickerLayerRef.current = layer
    return () => { map.removeLayer(layer); pickerLayerRef.current = null }
  }, [isOpen, map])

  useEffect(() => {
    const source = pickerLayerRef.current?.getSource()
    if (!isOpen || !source) return
    source.clear()
    const chosen = new Set(selected.map(p => p.id))
    for (const parcel of inView) {
      if (chosen.has(parcel.id)) continue
      const feature = new Feature(format.readGeometry(parcel.geometry, { featureProjection: 'EPSG:3857' }))
      feature.setStyle(outlineStyle)
      source.addFeature(feature)
    }
    for (const parcel of selected) {
      const feature = new Feature(format.readGeometry(parcel.geometry, { featureProjection: 'EPSG:3857' }))
      feature.setStyle(selectedStyle(parcel.label, layerColor, layerFill))
      source.addFeature(feature)
    }
  }, [isOpen, map, selected, inView, layerColor, layerFill])

  // Tik op de kaart: perceel aan- of uitzetten.
  useEffect(() => {
    if (!isOpen || !map) return
    const onClick = (event: MapBrowserEvent<any>) => {
      const [lon, lat] = toLonLat(event.coordinate)
      const toggle = (parcel: Parcel) => setSelected(current =>
        current.some(p => p.id === parcel.id) ? current.filter(p => p.id !== parcel.id) : [...current, parcel])
      const hit = [...selectedRef.current, ...inViewRef.current].find(parcel => containsPoint(parcel.geometry, lon, lat))
      if (hit) { toggle(hit); return }
      if ((map.getView().getZoom() || 0) < MIN_PICK_ZOOM) return
      void fetchParcelAt(lon, lat).then(parcel => { if (parcel) toggle(parcel) }).catch(() => {})
    }
    map.on('singleclick', onClick)
    return () => map.un('singleclick', onClick)
  }, [isOpen, map])

  const close = () => {
    backWindow()
  }

  const save = () => {
    if (!name.trim() || !selected.length) return
    let layerId = targetLayerId
    if (!layerId || layerId === '__new__') {
      layerId = addLayer(DEFAULT_PERMISSION_LAYER_NAME, [PERMISSION_CATEGORY])
      updateLayer(layerId, { kind: 'permissions', color: newColor ?? standaardLaagKleur(), fillOpacity: newFill })
    }
    const refs = selected.map(toRef)
    const center = centerOf(selected) || editor.location || [0, 0]
    const fields = {
      name: name.trim(),
      phone: phone.trim() || undefined,
      notes: notes.trim(),
      category: PERMISSION_CATEGORY,
      coordinates: center as [number, number],
    }
    let ok: boolean
    let pointId = editor.pointId
    if (existingPoint && editor.layerId === layerId) {
      ok = updatePoint(layerId, existingPoint.id, { ...fields, sourceProperties: { ...(existingPoint.sourceProperties || {}), permissionParcels: refs } })
    } else {
      const before = new Set(useCustomPointLayerStore.getState().layers.find(l => l.id === layerId)?.points.map(p => p.id))
      ok = addPoint(layerId, { ...fields, sourceProperties: { permissionParcels: refs } })
      pointId = useCustomPointLayerStore.getState().layers.find(l => l.id === layerId)?.points.find(p => !before.has(p.id))?.id ?? null
    }
    if (!ok) { setError('Opslaan lukte niet. Bij een gedeelde laag: wacht tot je account geladen is.'); return }
    if (pointId) setHighlight({ layerId, pointId })
    close()
  }

  const area = totalArea(selected.map(toRef))

  return (
    <AppWindow
      isOpen={isOpen}
      title={existingPoint ? 'Toestemming aanpassen' : 'Nieuwe toestemming'}
      icon={<FileCheck2 size={18} />}
      placement="bottom"
      className="detect-window--half"
      allowMapInteraction
      onClose={close}
      footer={
        <div className="flex gap-2">
          <button type="button" onClick={close} className="detect-window-secondary-button flex-1">Annuleren</button>
          <button type="button" onClick={save} disabled={!name.trim() || !selected.length} className="detect-window-primary-button flex-1 disabled:opacity-50">Opslaan</button>
        </div>
      }
    >
      <div className="p-3 space-y-3">
        <p className="text-sm text-gray-600">
          Tik op de kaart de percelen van deze eigenaar aan of uit, of haal een perceel weg met het kruisje.
          {zoomTooLow && <strong className="block text-amber-700">Zoom verder in om de perceelgrenzen te zien.</strong>}
          {loading && <span className="inline-flex items-center gap-1 text-gray-400"> <Loader2 size={12} className="animate-spin" /> percelen laden…</span>}
        </p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div>
          <div className="text-sm font-medium text-gray-700">Percelen ({selected.length}{area ? ` · ${formatArea(area)}` : ''})</div>
          {selected.length === 0 && <p className="text-sm text-gray-500">Nog geen perceel gekozen.</p>}
          <ul className="mt-1 space-y-1">
            {selected.map(parcel => (
              <li key={parcel.id} className="flex items-center justify-between gap-2 rounded-lg bg-amber-50 px-2 py-1 text-sm">
                <span>{parcel.label}{parcel.area ? <span className="text-gray-500"> · {formatArea(parcel.area)}</span> : null}</span>
                <button type="button" aria-label={`${parcel.label} weghalen`} onClick={() => setSelected(current => current.filter(p => p.id !== parcel.id))} className="flex items-center justify-center border-0 bg-transparent text-gray-600 rounded-lg hover:bg-amber-100" style={{ minWidth: 44, minHeight: 44 }}><X size={18} /></button>
              </li>
            ))}
          </ul>
        </div>
        <label className="block text-sm">
          <span className="font-medium text-gray-700">Eigenaar</span>
          <input className="detect-form-field w-full mt-1" value={name} onChange={e => setName(e.target.value)} placeholder="bijv. Fam. Jansen" aria-label="Eigenaar" />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-gray-700 flex items-center gap-1"><Phone size={13} /> Telefoon</span>
          <input className="detect-form-field w-full mt-1" type="tel" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="06…" aria-label="Telefoon" />
        </label>
        <label className="block text-sm">
          <span className="font-medium text-gray-700">Notitie</span>
          <textarea className="detect-form-field w-full mt-1" rows={1} value={notes} onChange={e => setNotes(e.target.value)} placeholder="bijv. alleen na de oogst, niet in het grasland" aria-label="Notitie" />
        </label>
        {!existingPoint && (
          <label className="block text-sm">
            <span className="font-medium text-gray-700">Laag</span>
            <select className="detect-form-field w-full mt-1" value={targetLayerId || '__new__'} onChange={e => setTargetLayerId(e.target.value)} aria-label="Laag">
              {permissionLayers.map(layer => <option key={layer.id} value={layer.id}>{layer.name}</option>)}
              <option value="__new__">Nieuwe laag “{DEFAULT_PERMISSION_LAYER_NAME}”</option>
            </select>
          </label>
        )}
        <LayerColorSettings color={layerColor} fillOpacity={layerFill} onColor={zetKleur} onFillOpacity={zetVlakken} disabled={!kleurAanpasbaar} />
      </div>
    </AppWindow>
  )
}
