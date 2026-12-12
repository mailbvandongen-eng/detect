import { useState } from 'react'
import { Check, Gem, Settings2, Trash2 } from 'lucide-react'
import { useUIStore } from '../../store/uiStore'
import { datasetHasActiveFilter, useDatasetStore, type DatasetMeta } from '../../store/datasetStore'

/** Regel in Kaartlagen → Imports voor een grote vondstenlaag. */
export function DatasetLayerItem({ meta }: { meta: DatasetMeta }) {
  const toggleVisibility = useDatasetStore(state => state.toggleVisibility)
  const removeDataset = useDatasetStore(state => state.removeDataset)
  const [expanded, setExpanded] = useState(false)
  const filtered = datasetHasActiveFilter(meta)

  const handleDelete = () => {
    if (!window.confirm(`Laag “${meta.naam}” met ${meta.vondsten.toLocaleString('nl-NL')} vondsten van dit toestel verwijderen?`)) return
    void removeDataset(meta.id)
    setExpanded(false)
  }

  return (
    <div className="border-b border-gray-100 py-0.5">
      <div className="detect-layer-row flex items-center gap-2 rounded px-1 py-1">
        <button
          onClick={() => toggleVisibility(meta.id)}
          className="detect-layer-visibility rounded flex items-center justify-center flex-shrink-0"
          style={{
            backgroundColor: meta.zichtbaar ? 'var(--detect-accent)' : 'transparent',
            border: `2px solid ${meta.zichtbaar ? 'var(--detect-accent)' : 'var(--detect-window-muted)'}`,
          }}
          title={meta.zichtbaar ? 'Laag verbergen' : 'Laag tonen'}
          aria-pressed={meta.zichtbaar}
        >
          {meta.zichtbaar && <Check size={11} strokeWidth={3} color="white" />}
        </button>
        <span aria-hidden="true" className="inline-block h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: meta.kleur }} />
        <button
          onClick={() => toggleVisibility(meta.id)}
          className="detect-layer-name min-w-0 flex-1 truncate text-left text-gray-700"
          style={{ fontSize: '0.9em' }}
          title={meta.naam}
        >
          {meta.naam}
        </button>
        <span className="flex-shrink-0 text-[10px] text-gray-400">{meta.vondsten.toLocaleString('nl-NL')}</span>
        <button
          type="button"
          className="detect-window-icon-button shrink-0"
          style={{ minWidth: 44, minHeight: 44, color: filtered ? '#b45309' : undefined }}
          aria-label={`Vondsten filteren in ${meta.naam}`}
          title="Vondsten filteren"
          onClick={() => {
            if (!meta.zichtbaar) toggleVisibility(meta.id)
            useUIStore.getState().openWindow('datasetFilter')
          }}
        >
          <Gem size={18} />
        </button>
        <button onClick={() => setExpanded(v => !v)} className="detect-window-icon-button shrink-0" title="Laaginstellingen" aria-expanded={expanded}>
          <Settings2 size={14} />
        </button>
      </div>
      {expanded && (
        <div className="mx-1 mb-2 mt-1 space-y-2 rounded-lg border border-gray-200 bg-white p-2 shadow-sm">
          <p className="text-[11px] text-gray-600">
            {meta.vondsten.toLocaleString('nl-NL')} vondsten op {meta.plekken.toLocaleString('nl-NL')} plekken. Staat alleen op dit toestel.
            {meta.bron ? ` Bron: ${meta.bron}.` : ''}
          </p>
          <button onClick={handleDelete} className="detect-danger-button flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium">
            <Trash2 size={15} /> Laag verwijderen
          </button>
        </div>
      )}
    </div>
  )
}
