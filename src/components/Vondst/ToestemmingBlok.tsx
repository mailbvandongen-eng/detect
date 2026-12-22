/**
 * Toestemming bij een vondst (Bob, 22-12-2026). Detect zoekt het perceel op de plek van de vondst:
 * - staat dat perceel al in een toestemming: "Op toestemming van <eigenaar>";
 * - zo niet: "Heb je toestemming voor dit perceel?" Ja → kies een bestaande eigenaar of typ een nieuwe,
 *   en het perceel wordt meteen aan die toestemming toegevoegd. Nee → gewoon verder.
 */
import { useEffect, useMemo, useState } from 'react'
import { Check, FileCheck2, Loader2 } from 'lucide-react'
import { fetchParcelAt, formatArea, type ParcelRef } from '../../utils/kadasterParcels'
import { useCustomPointLayerStore, standaardLaagKleur } from '../../store/customPointLayerStore'
import { DEFAULT_PERMISSION_LAYER_NAME, PERMISSION_CATEGORY, getPermissionParcels } from '../../utils/permissions'
import { eigenaren, metPerceel, vindToestemming } from '../../utils/toestemmingBijPlek'

export interface Koppeling { eigenaar: string; perceel: ParcelRef; layerId: string; pointId: string }

type Stand = 'zoeken' | 'geen' | 'vraag' | 'kiezen' | 'nee' | 'gekoppeld'

export function ToestemmingBlok({ location, onKoppeling }: { location: { lat: number; lng: number } | null; onKoppeling: (k: Koppeling | null) => void }) {
  const layers = useCustomPointLayerStore(state => state.layers)
  const [stand, setStand] = useState<Stand>('zoeken')
  const [perceel, setPerceel] = useState<ParcelRef | null>(null)
  const [koppeling, setKoppeling] = useState<Koppeling | null>(null)
  const [keuze, setKeuze] = useState('__nieuw__')
  const [naam, setNaam] = useState('')
  const [telefoon, setTelefoon] = useState('')
  const [fout, setFout] = useState('')
  const lijst = useMemo(() => eigenaren(layers), [layers])
  const lat = location ? Math.round(location.lat * 1e6) / 1e6 : null
  const lng = location ? Math.round(location.lng * 1e6) / 1e6 : null

  // Perceel opzoeken als de plek verandert
  useEffect(() => {
    if (lat === null || lng === null) { setStand('geen'); return }
    const ctrl = new AbortController()
    setStand('zoeken'); setKoppeling(null); onKoppeling(null)
    fetchParcelAt(lng, lat, ctrl.signal).then(p => {
      if (ctrl.signal.aborted) return
      if (!p) { setPerceel(null); setStand('geen'); return }
      const ref: ParcelRef = { id: p.id, label: p.label, area: p.area }
      setPerceel(ref)
      const t = vindToestemming(useCustomPointLayerStore.getState().layers, ref.id)
      if (t) {
        const k = { eigenaar: t.point.name, perceel: t.perceel, layerId: t.layerId, pointId: t.point.id }
        setKoppeling(k); onKoppeling(k); setStand('gekoppeld')
      } else setStand('vraag')
    }).catch(() => { if (!ctrl.signal.aborted) setStand('geen') })
    return () => ctrl.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng])

  const opslaan = () => {
    if (!perceel) return
    const st = useCustomPointLayerStore.getState()
    setFout('')
    if (keuze !== '__nieuw__') {
      const [layerId, pointId] = keuze.split('|')
      const point = st.layers.find(l => l.id === layerId)?.points.find(p => p.id === pointId)
      if (!point) return
      const ok = st.updatePoint(layerId, pointId, { sourceProperties: { ...(point.sourceProperties || {}), permissionParcels: metPerceel(getPermissionParcels(point) || [], perceel) } })
      if (!ok) { setFout('Opslaan lukte niet. Is dit een gedeelde laag die nog laadt?'); return }
      const k = { eigenaar: point.name, perceel, layerId, pointId }
      setKoppeling(k); onKoppeling(k); setStand('gekoppeld')
      return
    }
    if (!naam.trim()) { setFout('Vul de naam van de eigenaar in.'); return }
    let layerId = st.layers.find(l => l.kind === 'permissions')?.id
    if (!layerId) {
      layerId = st.addLayer(DEFAULT_PERMISSION_LAYER_NAME, [PERMISSION_CATEGORY])
      st.updateLayer(layerId, { kind: 'permissions', color: standaardLaagKleur() })
    }
    const voor = new Set(useCustomPointLayerStore.getState().layers.find(l => l.id === layerId)?.points.map(p => p.id))
    const ok = st.addPoint(layerId, {
      name: naam.trim(), phone: telefoon.trim() || undefined, notes: '', category: PERMISSION_CATEGORY,
      coordinates: [location!.lng, location!.lat], sourceProperties: { permissionParcels: [perceel] },
    })
    const pointId = useCustomPointLayerStore.getState().layers.find(l => l.id === layerId)?.points.find(p => !voor.has(p.id))?.id
    if (!ok || !pointId) { setFout('Opslaan lukte niet.'); return }
    const k = { eigenaar: naam.trim(), perceel, layerId, pointId }
    setKoppeling(k); onKoppeling(k); setStand('gekoppeld')
  }

  if (stand === 'geen' || stand === 'nee') return null
  const perceelTekst = perceel ? `${perceel.label}${perceel.area ? ` · ${formatArea(perceel.area)}` : ''}` : ''

  return (
    <div data-toestemming={stand}>
      <label className="block text-sm font-medium text-gray-700 mb-2">Toestemming</label>
      {stand === 'zoeken' && (
        <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-600"><Loader2 size={16} className="animate-spin" /> Perceel opzoeken…</div>
      )}
      {stand === 'gekoppeld' && koppeling && (
        <div className="flex items-start gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-800">
          <Check size={18} className="mt-0.5 shrink-0" />
          <div><div className="font-medium">Op toestemming van {koppeling.eigenaar}</div><div className="text-xs text-green-700">Perceel {perceelTekst}</div></div>
        </div>
      )}
      {stand === 'vraag' && (
        <div className="rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-800">
          <div className="font-medium">Heb je toestemming voor dit perceel?</div>
          <div className="text-xs text-orange-600 mb-2">Perceel {perceelTekst}</div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setStand('kiezen')} className="rounded-lg border-0 bg-green-600 font-medium text-white" style={{ minHeight: 44 }}>Ja</button>
            <button type="button" onClick={() => setStand('nee')} className="rounded-lg border border-orange-200 bg-white font-medium text-orange-800" style={{ minHeight: 44 }}>Nee</button>
          </div>
        </div>
      )}
      {stand === 'kiezen' && (
        <div className="space-y-2 rounded-xl bg-orange-50 px-4 py-3 text-sm text-orange-800">
          <div className="text-xs">Perceel {perceelTekst} komt bij de toestemming van:</div>
          <select aria-label="Eigenaar" value={keuze} onChange={e => setKeuze(e.target.value)} className="w-full rounded-lg border border-orange-200 bg-white px-3 text-gray-800" style={{ minHeight: 44 }}>
            <option value="__nieuw__">Nieuwe eigenaar…</option>
            {lijst.map(e => <option key={`${e.layerId}|${e.point.id}`} value={`${e.layerId}|${e.point.id}`}>{e.point.name}</option>)}
          </select>
          {keuze === '__nieuw__' && (
            <>
              <input aria-label="Naam eigenaar" placeholder="Naam eigenaar" value={naam} onChange={e => setNaam(e.target.value)} className="w-full rounded-lg border border-orange-200 bg-white px-3 text-gray-800" style={{ minHeight: 44 }} />
              <input aria-label="Telefoon eigenaar" placeholder="Telefoon (mag leeg)" inputMode="tel" value={telefoon} onChange={e => setTelefoon(e.target.value)} className="w-full rounded-lg border border-orange-200 bg-white px-3 text-gray-800" style={{ minHeight: 44 }} />
            </>
          )}
          {fout && <p role="alert" className="text-xs text-red-700">{fout}</p>}
          <button type="button" onClick={opslaan} className="flex w-full items-center justify-center gap-2 rounded-lg border-0 bg-green-600 font-medium text-white" style={{ minHeight: 44 }}><FileCheck2 size={16} /> Toestemming opslaan</button>
        </div>
      )}
    </div>
  )
}
