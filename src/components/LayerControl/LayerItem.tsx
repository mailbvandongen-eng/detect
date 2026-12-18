import { layerDisplayName } from '../../config/layerDisplayNames'
import { useState } from 'react'
import { Check, Loader2, AlertCircle, Tag, BookOpen, ExternalLink } from 'lucide-react'
import { useLayerStore } from '../../store'
import type { LoadingState } from '../../store/layerStore'
import { BASE_LAYER_NAMES as BASE_LAYER_LIST, IMAGERY_BASE_LAYERS } from '../../config/baseLayers'

interface Props {
  name: string
  type: 'overlay' | 'base'
  hasOverlay?: boolean
  displayName?: string
  /** Kleine extra regel, bijvoorbeeld de groep in zoekresultaten. */
  note?: string
  /** Kleur van de laag op de kaart, als bolletje voor de naam (werkt als legenda). */
  swatch?: string
}

const BASE_LAYER_NAMES: string[] = [...BASE_LAYER_LIST]

const AUTO_REFERENCE_BASE_LAYERS: string[] = [...IMAGERY_BASE_LAYERS]

export function LayerItem({ name, type, hasOverlay, displayName, note, swatch }: Props) {
  const [showGeologyLegend, setShowGeologyLegend] = useState(false)
  const isFrenchGeology = name === 'Bodem/geologie 1:50.000 FR' || name === 'Geologie + reliëf FR'
  const visible = useLayerStore(state => state.visible[name])
  const labelsVisible = useLayerStore(state => state.visible['Labels Overlay'])
  const hybridVisible = useLayerStore(state => state.visible['Hybride (wereld)'])
  const loadingState = useLayerStore(state => state.loadingState[name]) as LoadingState | undefined
  const toggleLayer = useLayerStore(state => state.toggleLayer)
  const setLayerVisibility = useLayerStore(state => state.setLayerVisibility)
  const isLoading = loadingState === 'loading'
  const hasError = loadingState === 'error'
  const showHybridCompanion = type === 'base' && name === 'Satelliet (wereld)'
  const showManualLabels = Boolean(hasOverlay) && !AUTO_REFERENCE_BASE_LAYERS.includes(name)

  const selectBaseLayer = (layerName: string) => {
    BASE_LAYER_NAMES.forEach(baseLayerName => {
      setLayerVisibility(baseLayerName, baseLayerName === layerName)
    })
  }

  const handleChange = (e: React.MouseEvent) => {
    e.stopPropagation()

    if (isLoading) return

    if (type === 'overlay') {
      toggleLayer(name)
    } else {
      selectBaseLayer(name)
    }
  }

  const handleHybridChange = (e: React.MouseEvent) => {
    e.stopPropagation()
    selectBaseLayer('Hybride (wereld)')
  }

  const handleLabelsToggle = (e: React.MouseEvent) => {
    e.stopPropagation()
    setLayerVisibility('Labels Overlay', !labelsVisible)
  }

  const isChecked = visible ?? false

  return (
    <div className={showHybridCompanion ? 'space-y-0' : undefined}>
      <div className="flex items-center gap-1">
        <button
          onClick={handleChange}
          disabled={isLoading}
          role={type === 'base' ? 'radio' : 'checkbox'}
          aria-checked={isChecked}
          className={`flex-1 flex items-center justify-between py-1 pl-3 pr-2 border-0 outline-none transition-colors text-left ${
            isLoading
                ? 'opacity-70 cursor-wait bg-transparent'
                : isChecked
                  ? 'bg-blue-50 hover:bg-blue-100'
                  : 'bg-transparent hover:bg-blue-50'
          }`}
          style={{ fontSize: 'inherit' }}
        >
          <span className={hasError ? 'text-red-500' : 'text-gray-600'}>
            <span className="flex items-center gap-1">
              {swatch && <span aria-hidden className="inline-block flex-shrink-0 rounded-full" style={{ width: 10, height: 10, background: swatch }} />}
              {displayName || layerDisplayName(name)}
              {hasError && <AlertCircle size={12} className="text-red-500" />}
            </span>
            {note && <small className="block text-gray-400">{note}</small>}
          </span>
          {type === 'base' ? (
            <RadioMark checked={isChecked} loading={isLoading} />
          ) : (
            <div
              className="w-4 h-4 rounded-sm flex items-center justify-center transition-all duration-100 flex-shrink-0"
              style={{
                backgroundColor: isLoading ? '#93c5fd' : isChecked ? '#3b82f6' : 'white',
                border: isLoading ? '2px solid #93c5fd' : isChecked ? '2px solid #3b82f6' : '2px solid #60a5fa',
                color: 'white'
              }}
            >
              {isLoading ? (
                <Loader2 size={10} strokeWidth={3} className="animate-spin" />
              ) : isChecked ? (
                <Check size={12} strokeWidth={3} />
              ) : null}
            </div>
          )}
        </button>

        {showManualLabels && isChecked && (
          <button
            onClick={handleLabelsToggle}
            className={`p-1 rounded transition-colors border-0 outline-none ${
              labelsVisible ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'
            }`}
            title={labelsVisible ? 'Labels verbergen' : 'Labels tonen'}
          >
            <Tag size={12} />
          </button>
        )}
      </div>

      {isFrenchGeology && (
        <div className="pl-3 pr-2 pb-1">
          <button type="button" onClick={() => setShowGeologyLegend(value => !value)}
            aria-expanded={showGeologyLegend}
            className="flex items-center gap-1 text-xs text-blue-700 underline min-h-[36px]">
            <BookOpen size={14} /> {showGeologyLegend ? 'Legenda sluiten' : 'Legenda geologische kaart'}
          </button>
          {showGeologyLegend && (
            <div className="rounded-lg border border-gray-200 bg-white p-2 text-xs text-gray-700 space-y-2">
              <p>BRGM geharmoniseerde geologische kaart 1:50.000. Tik rond Thédirac op de kaart: de popup toont de eenheid met kleur, omschrijving en de legenda van het gebied.</p>
              <a href="https://infoterre.brgm.fr/" target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 underline">
                Complete kaartbladlegenda in InfoTerre <ExternalLink size={12} />
              </a>
              <p>Klik op de kaart voor gegevens over de plek. Geologie alleen bewijst geen aanwezigheid van vuursteen of archeologische resten.</p>
            </div>
          )}
        </div>
      )}

      {showHybridCompanion && (
        <button
          onClick={handleHybridChange}
          role="radio"
          aria-checked={Boolean(hybridVisible)}
          className={`w-full flex items-center justify-between py-1 pl-3 pr-2 border-0 outline-none transition-colors text-left ${
            hybridVisible ? 'bg-blue-50 hover:bg-blue-100' : 'bg-transparent hover:bg-blue-50'
          }`}
          style={{ fontSize: 'inherit' }}
          title="Satelliet met dynamische straat-, water-, plaats- en gebiedsnamen"
        >
          <span className="flex items-center gap-1 text-gray-600">Hybride (wereld)</span>
          <RadioMark checked={Boolean(hybridVisible)} />
        </button>
      )}
    </div>
  )
}

/** Rond keuzerondje: van de basiskaarten staat er altijd precies één aan. */
function RadioMark({ checked, loading = false }: { checked: boolean, loading?: boolean }) {
  return (
    <span
      role="presentation"
      className="w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 bg-white"
      style={{ border: `2px solid ${checked || loading ? '#3b82f6' : '#60a5fa'}` }}
    >
      {loading ? <Loader2 size={10} strokeWidth={3} className="animate-spin text-blue-500" /> : checked && <span className="w-2 h-2 rounded-full bg-blue-500" />}
    </span>
  )
}
