/**
 * Kleur en dekking van de vlakken van een eigen laag (percelen van toestemmingen,
 * getekende vlakken). De rand van een vlak blijft altijd in de volle kleur.
 * Gebruikt in de laaginstellingen, bij Nieuwe laag en in het toestemmingsvenster.
 */
import { ColorPicker } from './ColorPicker'
import { metDekking, vlakDekking } from '../../utils/color'

interface Props {
  color: string
  fillOpacity: number | undefined
  onColor: (hex: string) => void
  onFillOpacity: (value: number) => void
  disabled?: boolean
}

const label = 'block font-medium mb-1'
const ruitjes = 'repeating-conic-gradient(#d1d5db 0% 25%, #ffffff 0% 50%) 0 0 / 14px 14px'

export function LayerColorSettings({ color, fillOpacity, onColor, onFillOpacity, disabled }: Props) {
  const dekking = vlakDekking(fillOpacity)
  const pct = Math.round(dekking * 100)
  const zet = (n: number) => { if (Number.isFinite(n)) onFillOpacity(Math.min(100, Math.max(0, Math.round(n))) / 100) }
  return (
    <div className="space-y-3" style={disabled ? { opacity: 0.5, pointerEvents: 'none' } : undefined} data-layer-color-settings>
      <div>
        <span className={label} style={{ fontSize: '0.9em' }}>Kleur</span>
        <ColorPicker value={color} onChange={onColor} label="Laagkleur" />
      </div>
      <div>
        <label className={label} style={{ fontSize: '0.9em' }} htmlFor="vlak-dekking">Vlakken</label>
        <div className="flex items-center gap-3">
          <input id="vlak-dekking" type="range" min={0} max={100} step={5} value={pct} className="flex-1"
            aria-label="Dekking van de vlakken" onChange={e => zet(Number(e.target.value))} />
          <div className="flex items-center gap-1">
            <input type="number" min={0} max={100} step={5} inputMode="numeric" value={pct}
              aria-label="Dekking van de vlakken in procent" className="detect-form-field text-right"
              style={{ width: 72, minHeight: 44 }} onChange={e => zet(Number(e.target.value))} />
            <span>%</span>
          </div>
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--detect-window-muted)' }}>0% = alleen de rand, 100% = vol gekleurd</p>
        <div aria-hidden className="mt-2 rounded-lg overflow-hidden" style={{ height: 36, background: ruitjes }} data-voorbeeld>
          <div className="w-full h-full rounded-lg" style={{ background: metDekking(color, dekking), border: `2px solid ${color}` }} />
        </div>
      </div>
    </div>
  )
}
