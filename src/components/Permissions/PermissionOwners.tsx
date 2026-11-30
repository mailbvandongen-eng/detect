import { useMemo, useState } from 'react'
import { FileCheck2, Pencil, Phone, Plus, Search } from 'lucide-react'
import GeoJSON from 'ol/format/GeoJSON'
import { useMapStore, useUIStore } from '../../store'
import { useCustomPointLayerStore } from '../../store/customPointLayerStore'
import { usePermissionStore } from '../../store/permissionStore'
import { AppWindow } from '../UI/AppWindow'
import { getPhoneHref } from '../Map/popup/popupHelpers'
import { formatArea, getParcelGeometry, type Parcel } from '../../utils/kadasterParcels'
import { getPermissionParcels, isPermissionLayer, totalArea } from '../../utils/permissions'

const format = new GeoJSON()

/**
 * Lijst van eigenaren met toestemming. Een tik op een eigenaar laat al zijn
 * percelen oplichten en zoomt de kaart erop in; het venster blijft klein
 * zodat de kaart zichtbaar blijft.
 */
export function PermissionOwners() {
  const isOpen = useUIStore(state => state.activeWindow === 'permissionOwners')
  const closeWindow = useUIStore(state => state.closeWindow)
  const openWindow = useUIStore(state => state.openWindow)
  const map = useMapStore(state => state.map)
  const layers = useCustomPointLayerStore(state => state.layers)
  const toggleVisibility = useCustomPointLayerStore(state => state.toggleVisibility)
  const highlight = usePermissionStore(state => state.highlight)
  const setHighlight = usePermissionStore(state => state.setHighlight)
  const setEditor = usePermissionStore(state => state.setEditor)
  const [query, setQuery] = useState('')

  const owners = useMemo(() => layers
    .filter(layer => !layer.archived && isPermissionLayer(layer))
    .flatMap(layer => layer.points.map(point => ({ layer, point, parcels: getPermissionParcels(point) || [] })))
    .filter(entry => entry.parcels.length > 0)
    .filter(entry => !query.trim() || `${entry.point.name} ${entry.point.notes} ${entry.parcels.map(p => p.label).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.point.name.localeCompare(b.point.name, 'nl')), [layers, query])

  const showOwner = async (layerId: string, pointId: string) => {
    const layer = layers.find(l => l.id === layerId)
    if (layer && !layer.visible) toggleVisibility(layerId)
    setHighlight({ layerId, pointId })
    const point = layer?.points.find(p => p.id === pointId)
    if (!point || !map) return
    const parcels = (await Promise.all((getPermissionParcels(point) || []).map(getParcelGeometry))).filter((p): p is Parcel => !!p)
    if (!parcels.length) return
    const extent = parcels
      .map(p => format.readGeometry(p.geometry, { featureProjection: 'EPSG:3857' }).getExtent())
      .reduce((acc, e) => [Math.min(acc[0], e[0]), Math.min(acc[1], e[1]), Math.max(acc[2], e[2]), Math.max(acc[3], e[3])], [Infinity, Infinity, -Infinity, -Infinity])
    map.getView().fit(extent, { padding: [60, 40, 380, 40], maxZoom: 17, duration: 400 })
  }

  const close = () => {
    setHighlight(null)
    closeWindow()
  }

  return (
    <AppWindow
      isOpen={isOpen}
      title="Toestemmingen"
      icon={<FileCheck2 size={18} />}
      placement="bottom"
      className="detect-window--half"
      allowMapInteraction
      onClose={close}
      footer={
        <button type="button" className="detect-window-secondary-button w-full" onClick={() => {
          setEditor({ layerId: null, pointId: null, location: null })
          openWindow('permissionEditor', 'permissionOwners')
        }}>
          <Plus size={16} /> Nieuwe toestemming (tik daarna de percelen aan)
        </button>
      }
    >
      <div className="p-2">
        <div className="relative mb-2">
          <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input type="text" value={query} onChange={e => setQuery(e.target.value)} placeholder="Zoek eigenaar of perceel" aria-label="Zoek eigenaar of perceel"
            className="w-full pl-8 pr-3 py-2 bg-gray-100 rounded-lg border-0 outline-none focus:ring-2 focus:ring-blue-500" style={{ fontSize: '1em' }} />
        </div>
        {owners.length === 0 && (
          <p className="p-2 text-sm text-gray-500">
            Nog geen toestemmingen. Houd een perceel op de kaart lang ingedrukt en kies Toestemming toevoegen.
          </p>
        )}
        <ul className="space-y-1">
          {owners.map(({ layer, point, parcels }) => {
            const lit = highlight?.layerId === layer.id && highlight.pointId === point.id
            const area = totalArea(parcels)
            return (
              <li key={`${layer.id}:${point.id}`} className={`flex items-center gap-2 rounded-lg px-2 py-1 ${lit ? 'bg-yellow-100' : ''}`}>
                <button type="button" onClick={() => void showOwner(layer.id, point.id)} className="flex-1 min-w-0 text-left border-0 bg-transparent p-1" aria-label={`Toon percelen van ${point.name}`}>
                  <span className="flex items-center gap-2">
                    <span className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: layer.color }} />
                    <strong className="truncate">{point.name}</strong>
                  </span>
                  <span className="block text-xs text-gray-500 truncate">
                    {parcels.length} {parcels.length === 1 ? 'perceel' : 'percelen'}{area ? ` · ${formatArea(area)}` : ''} · {layer.name}
                  </span>
                </button>
                {point.phone && (
                  <a href={`tel:${getPhoneHref(point.phone)}`} className="detect-window-icon-button" style={{ minWidth: 44, minHeight: 44 }} aria-label={`Bel ${point.name}`}>
                    <Phone size={18} />
                  </a>
                )}
                {layer.buddyRole !== 'read' && (
                  <button type="button" className="detect-window-icon-button" style={{ minWidth: 44, minHeight: 44 }} aria-label={`Percelen van ${point.name} aanpassen`}
                    onClick={() => { setEditor({ layerId: layer.id, pointId: point.id, location: null }); openWindow('permissionEditor', 'permissionOwners') }}>
                    <Pencil size={18} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </AppWindow>
  )
}
