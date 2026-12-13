import { useState } from 'react'
import { Check, Gem, Info, Loader2 } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { datasetHasActiveFilter, isOverschaduwd, useDatasetStore } from '../../store/datasetStore'
import { vasteLaagInfo } from '../../datasets/vasteLagen'

/** Regel in Kaartlagen voor een vaste ARCHIS-vondstenlaag (heel Nederland). */
export function VasteLaagItem({ id, note }: { id: string; note?: string }) {
  const datasets = useDatasetStore(state => state.datasets)
  const status = useDatasetStore(state => state.vastStatus[id])
  const toggleVisibility = useDatasetStore(state => state.toggleVisibility)
  const [expanded, setExpanded] = useState(false)
  const meta = datasets.find(d => d.id === id)
  const info = vasteLaagInfo(id)
  if (!meta || !info) return null
  const filtered = datasetHasActiveFilter(meta)
  const overschaduwd = meta.zichtbaar && isOverschaduwd(meta, datasets)
  const laden = meta.zichtbaar && status?.status === 'laden'
  const fout = meta.zichtbaar && status?.status === 'fout' ? status.fout : undefined

  return (
    <div className="border-b border-gray-100 py-0.5" data-vaste-laag={id}>
      <div className="detect-layer-row flex items-center gap-2 rounded px-1 py-1">
        <button
          onClick={() => toggleVisibility(id)}
          className="detect-layer-visibility rounded flex items-center justify-center flex-shrink-0"
          style={{
            backgroundColor: meta.zichtbaar ? 'var(--detect-accent)' : 'transparent',
            border: `2px solid ${meta.zichtbaar ? 'var(--detect-accent)' : 'var(--detect-window-muted)'}`,
          }}
          title={meta.zichtbaar ? 'Laag verbergen' : 'Laag tonen'}
          aria-pressed={meta.zichtbaar}
          aria-label={info.naam}
        >
          {meta.zichtbaar && <Check size={11} strokeWidth={3} color="white" />}
        </button>
        <span aria-hidden="true" className="inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: meta.kleur }} />
        <button
          onClick={() => toggleVisibility(id)}
          className="detect-layer-name min-w-0 flex-1 text-left text-gray-700"
          style={{ fontSize: '0.9em' }}
          title={info.naam}
        >
          <span className="block">{info.kort}</span>
          {note && <span className="block text-[10px]" style={{ color: 'var(--detect-window-muted)' }}>{note}</span>}
        </button>
        {laden && <Loader2 size={14} className="flex-shrink-0 animate-spin text-gray-400" aria-label="Laag wordt geladen" />}
        <span className="flex-shrink-0 text-[10px] text-gray-400">{meta.vondsten.toLocaleString('nl-NL')}</span>
        <button
          type="button"
          className="detect-window-icon-button shrink-0"
          style={{ minWidth: 44, minHeight: 44, color: filtered ? '#b45309' : undefined }}
          aria-label={`Vondsten filteren in ${info.naam}`}
          title="Vondsten filteren"
          onClick={() => {
            if (!meta.zichtbaar) toggleVisibility(id)
            useUIStore.getState().openWindow('datasetFilter')
          }}
        >
          <Gem size={18} />
        </button>
        <button onClick={() => setExpanded(v => !v)} className="detect-window-icon-button shrink-0" title="Over deze laag" aria-expanded={expanded}>
          <Info size={14} />
        </button>
      </div>
      {fout && <p role="alert" className="mx-1 mb-1 rounded bg-red-50 p-2 text-[11px] text-red-700">{fout}</p>}
      {overschaduwd && (
        <p className="mx-1 mb-1 rounded bg-amber-50 p-2 text-[11px] text-amber-800">
          Je eigen import van deze laag staat ook aan. Die wordt getoond; deze vaste laag wacht, zodat niets dubbel staat.
        </p>
      )}
      {expanded && (
        <div className="mx-1 mb-2 mt-1 space-y-1 rounded-lg border border-gray-200 bg-white p-2 shadow-sm text-[11px] text-gray-600">
          <p>{info.uitleg}</p>
          <p>{meta.vondsten.toLocaleString('nl-NL')} vondsten op {meta.plekken.toLocaleString('nl-NL')} plekken in heel Nederland.</p>
          <p>De gegevens (ongeveer {info.mb.toLocaleString('nl-NL')} MB) worden pas opgehaald als je de laag aanzet, en daarna op dit toestel bewaard.</p>
          <p>Bron: {meta.bron}. Licentie {meta.licentie}.</p>
        </div>
      )}
    </div>
  )
}
