/**
 * Filter voor grote puntenlagen (bijv. ARCHIS-vondsten): periode, snelkeuzes,
 * materiaal, soort voorwerp en vrij zoeken. Eén filter geldt voor alle zichtbare
 * vondstenlagen; keuzes worden per laag op naam vertaald naar de eigen lijst.
 */
import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Gem, Search, X } from 'lucide-react'
import { AppWindow } from '../UI/AppWindow'
import { useControlSlot } from '../../hooks/useControlSlot'
import { useUIStore } from '../../store'
import { getLoadedDataset, isZichtbaar, useDatasetStore, type DatasetMeta } from '../../store/datasetStore'
import {
  buildPresets, EMPTY_FILTER, HOOFDPERIODEN, isFilterActive, ONBEKENDE_PERIODE, presetIsActive,
  type DatasetFilter as IndexFilter, type DetectDatasetFile,
} from '../../datasets/detectDataset'

interface LabelFilter {
  perioden: string[]
  voorwerpen: string[]
  subsoorten: string[]
  materialen: string[]
  tekst: string
}

const nl = (n: number) => n.toLocaleString('nl-NL')
// Een omschrijving kan bij meer dan één code horen: kies dan alle codes met die naam.
const toLabels = (list: string[], idx: number[]) => [...new Set(idx.map(i => list[i]).filter(Boolean))]
const toIdx = (list: string[], labels: string[]) => {
  const wanted = new Set(labels)
  return list.map((label, i) => wanted.has(label) ? i : -1).filter(i => i >= 0)
}

function labelsOf(data: DetectDatasetFile, f: IndexFilter): LabelFilter {
  return {
    perioden: f.perioden, tekst: f.tekst,
    voorwerpen: toLabels(data.lijsten.voorwerp, f.voorwerpen),
    subsoorten: toLabels(data.lijsten.subsoort, f.subsoorten),
    materialen: toLabels(data.lijsten.materiaal, f.materialen),
  }
}

function indexOf(data: DetectDatasetFile, f: LabelFilter): IndexFilter {
  return {
    perioden: f.perioden, tekst: f.tekst,
    voorwerpen: toIdx(data.lijsten.voorwerp, f.voorwerpen),
    subsoorten: toIdx(data.lijsten.subsoort, f.subsoorten),
    materialen: toIdx(data.lijsten.materiaal, f.materialen),
  }
}

function Chip({ active, label, count, onClick }: { active: boolean; label: string; count?: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="inline-flex items-center gap-1.5 rounded-full border px-3 text-sm min-h-[44px] outline-none transition-colors"
      style={active
        ? { background: '#b45309', borderColor: '#b45309', color: '#fff' }
        : { background: 'color-mix(in srgb, var(--detect-window-muted) 10%, transparent)', borderColor: 'color-mix(in srgb, var(--detect-window-muted) 55%, transparent)', color: 'var(--detect-window-text)' }}
    >
      <span>{label}</span>
      {count !== undefined && <span style={{ opacity: 0.7, fontSize: '0.8em' }}>{nl(count)}</span>}
    </button>
  )
}

function Section({ title, children, right }: { title: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide" style={{ color: 'var(--detect-window-muted)' }}>{title}</h3>
        {right}
      </div>
      {children}
    </section>
  )
}

export function DatasetFilter() {
  const datasets = useDatasetStore(state => state.datasets)
  const versie = useDatasetStore(state => state.versie)
  const setFilter = useDatasetStore(state => state.setFilter)
  const isOpen = useUIStore(state => state.activeWindow === 'datasetFilter')
  const toggleWindow = useUIStore(state => state.toggleWindow)
  const closeWindow = useUIStore(state => state.closeWindow)
  const [voorwerpZoek, setVoorwerpZoek] = useState('')
  const [meerMateriaal, setMeerMateriaal] = useState(false)

  const visible: DatasetMeta[] = datasets.filter(d => isZichtbaar(d, datasets))
  const loaded = visible.map(meta => ({ meta, entry: getLoadedDataset(meta.id) })).filter(x => x.entry) as Array<{ meta: DatasetMeta; entry: NonNullable<ReturnType<typeof getLoadedDataset>> }>
  const primary = loaded[0]
  const slotStyle = useControlSlot('datasetFilter', visible.length > 0)

  const current: LabelFilter = primary ? labelsOf(primary.entry.data, primary.meta.filter) : { ...EMPTY_FILTER, voorwerpen: [], subsoorten: [], materialen: [] }
  const active = loaded.some(x => isFilterActive(x.meta.filter))

  const apply = (next: LabelFilter) => {
    for (const { meta, entry } of loaded) setFilter(meta.id, indexOf(entry.data, next))
  }
  const toggle = (key: 'perioden' | 'voorwerpen' | 'subsoorten' | 'materialen', label: string) => {
    const list = current[key]
    apply({ ...current, [key]: list.includes(label) ? list.filter(x => x !== label) : [...list, label] })
  }

  // Tellingen over alle zichtbare lagen, op naam.
  const counts = useMemo(() => {
    const periode = new Map<string, number>(), voorwerp = new Map<string, number>()
    const subsoort = new Map<string, number>(), materiaal = new Map<string, number>()
    let match = 0, totaal = 0, plekken = 0
    const groep = new Map<string, string>()
    for (const { entry } of loaded) {
      const { data, result } = entry
      match += result.matchCount; totaal += data.vondsten.p.length; plekken += result.plekken.length
      const add = (map: Map<string, number>, key: string | undefined, n: number) => { if (key) map.set(key, (map.get(key) || 0) + n) }
      result.telPeriode.forEach((n, k) => add(periode, k, n))
      result.telVoorwerp.forEach((n, k) => add(voorwerp, data.lijsten.voorwerp[k], n))
      result.telSubsoort.forEach((n, k) => add(subsoort, data.lijsten.subsoort[k], n))
      result.telMateriaal.forEach((n, k) => {
        add(materiaal, data.lijsten.materiaal[k], n)
        const g = data.lijsten.materiaalGroep?.[k]; if (g) groep.set(data.lijsten.materiaal[k], g)
      })
    }
    return { periode, voorwerp, subsoort, materiaal, match, totaal, plekken, groep }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versie, visible.map(d => d.id).join('|')])

  const presets = primary ? buildPresets(primary.entry.data) : []

  const materiaalOpties = [...counts.materiaal.entries()].sort((a, b) => b[1] - a[1])
  const metaalEerst = [...materiaalOpties].sort((a, b) => Number(counts.groep.get(b[0]) === 'Metaal') - Number(counts.groep.get(a[0]) === 'Metaal'))
  const zichtbareMaterialen = meerMateriaal ? materiaalOpties : metaalEerst.slice(0, 10)

  const zoek = voorwerpZoek.trim().toLowerCase()
  const voorwerpOpties = useMemo(() => {
    const items: Array<{ key: 'voorwerpen' | 'subsoorten'; label: string; count: number }> = []
    counts.voorwerp.forEach((count, label) => items.push({ key: 'voorwerpen', label, count }))
    counts.subsoort.forEach((count, label) => items.push({ key: 'subsoorten', label, count }))
    const filtered = zoek.length >= 2 ? items.filter(x => x.label.toLowerCase().includes(zoek)) : items.filter(x => x.key === 'voorwerpen')
    return filtered.sort((a, b) => b.count - a.count).slice(0, zoek.length >= 2 ? 40 : 16)
  }, [counts, zoek])
  const gekozenVoorwerpen = [...current.voorwerpen.map(label => ({ key: 'voorwerpen' as const, label })), ...current.subsoorten.map(label => ({ key: 'subsoorten' as const, label }))]

  if (visible.length === 0) return null

  return (
    <div>
      <motion.button
        onClick={() => toggleWindow('datasetFilter')}
        style={slotStyle}
        className={`fixed z-[800] w-11 h-11 flex items-center justify-center rounded-xl shadow-sm border-0 outline-none transition-colors backdrop-blur-sm ${
          active ? 'bg-amber-700 text-white' : 'bg-white/80 hover:bg-white/90 text-amber-700'
        }`}
        whileTap={{ scale: 0.95 }}
        title="Vondsten filteren"
        aria-label="Vondsten filteren"
      >
        <Gem size={20} />
      </motion.button>

      <AppWindow
        isOpen={isOpen}
        title="Vondsten filteren"
        icon={<Gem size={18} />}
        placement="left"
        allowMapInteraction
        onClose={() => { if (useUIStore.getState().activeWindow === 'datasetFilter') closeWindow() }}
        subHeader={primary ? (
          <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm" style={{ color: 'var(--detect-window-text)' }}>
            <span aria-live="polite">
              <strong>{nl(counts.match)}</strong> {counts.match === 1 ? 'vondst' : 'vondsten'} op <strong>{nl(counts.plekken)}</strong> plekken
              {active && <span style={{ color: 'var(--detect-window-muted)' }}> · van {nl(counts.totaal)}</span>}
            </span>
            {active && (
              <button type="button" onClick={() => apply({ ...EMPTY_FILTER, voorwerpen: [], subsoorten: [], materialen: [] })}
                className="detect-window-secondary-button min-h-[44px] px-3 text-sm">Wissen</button>
            )}
          </div>
        ) : undefined}
      >
        {!primary ? (
          <p className="p-4 text-sm" style={{ color: 'var(--detect-window-muted)' }}>Vondsten laden…</p>
        ) : (
          <div className="p-3 space-y-5">
            {presets.length > 0 && (
              <Section title="Snel kiezen">
                <div className="flex flex-wrap gap-2">
                  {presets.map(preset => {
                    const on = presetIsActive(preset, primary.meta.filter) && isFilterActive(primary.meta.filter)
                    const asLabels = labelsOf(primary.entry.data, { ...primary.meta.filter, ...preset.filter } as IndexFilter)
                    return <Chip key={preset.id} label={preset.label} active={on}
                      onClick={() => apply(on ? { ...current, voorwerpen: [], subsoorten: [], materialen: [] } : { ...asLabels, perioden: current.perioden, tekst: current.tekst })} />
                  })}
                </div>
              </Section>
            )}

            <Section title="Periode">
              <div className="flex flex-wrap gap-2">
                {[...HOOFDPERIODEN, ONBEKENDE_PERIODE].map(naam => {
                  const count = counts.periode.get(naam) || 0
                  const on = current.perioden.includes(naam)
                  if (!count && !on) return null
                  return <Chip key={naam} label={naam} count={count} active={on} onClick={() => toggle('perioden', naam)} />
                })}
              </div>
            </Section>

            <Section title="Materiaal" right={materiaalOpties.length > 10 ? (
              <button type="button" onClick={() => setMeerMateriaal(v => !v)} className="text-sm min-h-[44px] px-2 bg-transparent border-0" style={{ color: '#b45309' }}>
                {meerMateriaal ? 'Minder' : `Alle ${materiaalOpties.length}`}
              </button>
            ) : undefined}>
              <div className="flex flex-wrap gap-2">
                {current.materialen.filter(l => !zichtbareMaterialen.some(([k]) => k === l)).map(label => (
                  <Chip key={label} label={label} active onClick={() => toggle('materialen', label)} />
                ))}
                {zichtbareMaterialen.map(([label, count]) => (
                  <Chip key={label} label={label} count={count} active={current.materialen.includes(label)} onClick={() => toggle('materialen', label)} />
                ))}
              </div>
            </Section>

            <Section title="Soort voorwerp">
              {gekozenVoorwerpen.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {gekozenVoorwerpen.map(x => <Chip key={x.key + x.label} label={x.label} active onClick={() => toggle(x.key, x.label)} />)}
                </div>
              )}
              <label className="flex items-center gap-2 rounded-lg px-3 min-h-[44px]" style={{ background: 'var(--detect-window-subtle)', border: '1px solid var(--detect-window-border)' }}>
                <Search size={16} style={{ color: 'var(--detect-window-muted)' }} />
                <input
                  type="search" value={voorwerpZoek} onChange={e => setVoorwerpZoek(e.target.value)}
                  placeholder="Zoek: fibula, tremissis, bijl…" autoComplete="off" enterKeyHint="search"
                  className="flex-1 bg-transparent border-0 outline-none text-base" style={{ color: 'var(--detect-window-text)' }}
                  aria-label="Zoek een soort voorwerp"
                />
                {voorwerpZoek && <button type="button" onClick={() => setVoorwerpZoek('')} aria-label="Zoekveld wissen" className="p-2 bg-transparent border-0"><X size={16} /></button>}
              </label>
              <ul className="rounded-lg overflow-hidden" style={{ border: '1px solid var(--detect-window-border)' }}>
                {voorwerpOpties.map(x => {
                  const on = current[x.key].includes(x.label)
                  return (
                    <li key={x.key + x.label} style={{ borderTop: '1px solid var(--detect-window-border)' }} className="first:border-t-0">
                      <button type="button" onClick={() => toggle(x.key, x.label)} aria-pressed={on}
                        className="w-full flex items-center justify-between gap-3 px-3 min-h-[44px] text-left text-sm bg-transparent border-0"
                        style={{ color: on ? '#b45309' : 'var(--detect-window-text)', fontWeight: on ? 600 : 400 }}>
                        <span>{x.label}</span>
                        <span style={{ color: 'var(--detect-window-muted)' }}>{nl(x.count)}</span>
                      </button>
                    </li>
                  )
                })}
                {voorwerpOpties.length === 0 && <li className="px-3 py-3 text-sm" style={{ color: 'var(--detect-window-muted)' }}>Niets gevonden</li>}
              </ul>
            </Section>

            <Section title="Zoeken in beschrijving">
              <label className="flex items-center gap-2 rounded-lg px-3 min-h-[44px]" style={{ background: 'var(--detect-window-subtle)', border: '1px solid var(--detect-window-border)' }}>
                <Search size={16} style={{ color: 'var(--detect-window-muted)' }} />
                <input
                  type="search" value={current.tekst} onChange={e => apply({ ...current, tekst: e.target.value })}
                  placeholder="bijv. Dorestad, Anastasius" autoComplete="off" enterKeyHint="search"
                  className="flex-1 bg-transparent border-0 outline-none text-base" style={{ color: 'var(--detect-window-text)' }}
                  aria-label="Zoek in de beschrijving van vondsten"
                />
              </label>
            </Section>

            <p className="text-xs" style={{ color: 'var(--detect-window-muted)' }}>
              {loaded.map(x => x.meta.naam).join(', ')}. {primary.meta.bron ? `Bron: ${primary.meta.bron}.` : ''}
            </p>
          </div>
        )}
      </AppWindow>
    </div>
  )
}
