/**
 * Beheervenster van een carrousel (lang drukken op Periode of Ondergrond).
 * Weergaven: lijst met standen -> één stand (lagen, transparantie, basiskaart) -> laag toevoegen.
 * Past de actieve stand bij elke wijziging meteen toe. Eén venster tegelijk (AppWindow).
 */
import { useEffect, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, Check, ChevronRight, Hourglass, Mountain, Pencil, Plus, Search, Trash2, Undo2, X } from 'lucide-react'
import { AppWindow } from './AppWindow'
import { useUIStore } from '../../store/uiStore'
import { CAROUSEL_NAMEN, useCarouselStore, useStanden, type CarouselId, type Stand, type StandLaag } from '../../store/carouselStore'
import { laagSleutel } from '../../config/carouselDefaults'
import { layerDisplayName } from '../../config/layerDisplayNames'
import { BASE_LAYER_NAMES } from '../../config/baseLayers'
import { usePresetStore } from '../../store/presetStore'
import { useDatasetStore } from '../../store/datasetStore'
import { useCustomLayerStore } from '../../store/customLayerStore'
import { useCustomPointLayerStore } from '../../store/customPointLayerStore'
import { vasteLaagInfo } from '../../datasets/vasteLagen'
import { HOOFDPERIODEN } from '../../datasets/detectDataset'
import { buildCatalog, normalize, themeLayerTree } from '../LayerControl/ThemesPanel'

const BASIS_NAMEN: Record<string, string> = {
  'Esri (licht)': 'Lichtgrijs (wereld)', 'OpenStreetMap': 'OpenStreetMap', 'Luchtfoto': 'Luchtfoto (NL)',
  'Luchtfoto (BE)': 'Luchtfoto (BE)', 'Satelliet (wereld)': 'Satelliet (wereld)', 'Hybride (wereld)': 'Hybride (wereld)',
}

const rij = 'w-full min-h-[44px] flex items-center gap-2 px-2 text-left border-0 outline-none bg-transparent rounded-lg'
const iconKnop = 'min-w-[44px] min-h-[44px] flex items-center justify-center border-0 outline-none bg-transparent rounded-lg'
const muted = { color: 'var(--detect-window-muted)' }
const rand = { borderTop: '1px solid var(--detect-window-border)' }

/** Naam van een laag in een stand, ook als de laag zelf niet meer bestaat. */
function useLaagNaam() {
  const datasets = useDatasetStore(s => s.datasets)
  const imports = useCustomLayerStore(s => s.layers)
  const punten = useCustomPointLayerStore(s => s.layers)
  return (l: StandLaag): { naam: string; weg: boolean } => {
    switch (l.soort) {
      case 'laag': return { naam: layerDisplayName(l.id), weg: false }
      case 'vast': { const i = vasteLaagInfo(l.id); return { naam: i?.naam ?? l.naam ?? l.id, weg: !i } }
      case 'dataset': { const d = datasets.find(x => x.id === l.id); return { naam: d?.naam ?? l.naam ?? 'Vondstenlaag', weg: !d } }
      case 'import': { const x = imports.find(y => y.id === l.id); return { naam: x?.name ?? l.naam ?? 'Import', weg: !x } }
      case 'punten': { const x = punten.find(y => y.id === l.id); return { naam: x?.name ?? l.naam ?? 'Eigen laag', weg: !x } }
    }
  }
}

function Lijst({ c, naarStand, sluit }: { c: CarouselId; naarStand: (id: string) => void; sluit: () => void }) {
  const standen = useStanden(c)
  const actief = useCarouselStore(s => s.actief[c])
  const st = useCarouselStore.getState
  const eigen = usePresetStore(s => !!s.carrousels[c])
  const [plus, setPlus] = useState(false)
  const [zeker, setZeker] = useState(false)
  return (
    <div className="p-2 space-y-1" data-carousel-beheer="lijst">
      <button type="button" className={rij} style={{ fontWeight: !actief ? 700 : 400 }} onClick={() => { st().kies(c, null); sluit() }}>
        {!actief ? <Check size={16} /> : <span style={{ width: 16 }} />}<span>Uit</span>
      </button>
      {standen.map((s, i) => (
        <div key={s.id} className="flex items-center" data-stand={s.id}>
          <button type="button" className={rij} style={{ fontWeight: actief === s.id ? 700 : 400 }} onClick={() => { st().kies(c, s.id); sluit() }}>
            {actief === s.id ? <Check size={16} /> : <span style={{ width: 16 }} />}<span className="truncate">{s.naam}</span>
          </button>
          <button type="button" className={iconKnop} aria-label={`${s.naam} omhoog`} disabled={i === 0} style={{ opacity: i === 0 ? 0.3 : 1 }} onClick={() => st().verplaats(c, s.id, -1)}><ArrowUp size={16} /></button>
          <button type="button" className={iconKnop} aria-label={`${s.naam} omlaag`} disabled={i === standen.length - 1} style={{ opacity: i === standen.length - 1 ? 0.3 : 1 }} onClick={() => st().verplaats(c, s.id, 1)}><ArrowDown size={16} /></button>
          <button type="button" className={iconKnop} aria-label={`${s.naam} bewerken`} onClick={() => naarStand(s.id)}><Pencil size={16} /></button>
        </div>
      ))}
      <div style={rand} className="pt-2 space-y-1">
        {!plus ? (
          <button type="button" className={`${rij} detect-window-secondary-button`} aria-label="Stand toevoegen" onClick={() => setPlus(true)}><Plus size={18} /><span>Stand</span></button>
        ) : (
          <div className="flex gap-2">
            <button type="button" className="detect-window-secondary-button min-h-[44px] flex-1" onClick={() => { const id = st().voegStandToe(c, 'leeg'); setPlus(false); naarStand(id) }}>Lege stand</button>
            <button type="button" className="detect-window-secondary-button min-h-[44px] flex-1" onClick={() => { const id = st().voegStandToe(c, 'huidige'); setPlus(false); naarStand(id) }}>Huidige kaart</button>
            <button type="button" className={iconKnop} aria-label="Annuleren" onClick={() => setPlus(false)}><X size={18} /></button>
          </div>
        )}
        {!zeker ? (
          <button type="button" className={rij} disabled={!eigen} style={{ opacity: eigen ? 1 : 0.4 }} onClick={() => setZeker(true)}>Terug naar standaard</button>
        ) : (
          <div className="flex items-center gap-2 px-2" role="alertdialog" aria-label="Terug naar standaard">
            <span className="flex-1">Alles terug naar standaard?</span>
            <button type="button" className="detect-window-primary-button min-h-[44px]" onClick={() => { st().terugNaarStandaard(c); setZeker(false) }}>Ja</button>
            <button type="button" className="detect-window-secondary-button min-h-[44px]" onClick={() => setZeker(false)}>Nee</button>
          </div>
        )}
      </div>
    </div>
  )
}

function StandWeergave({ c, stand, naarKies, terug }: { c: CarouselId; stand: Stand; naarKies: () => void; terug: () => void }) {
  const st = useCarouselStore.getState
  const laagNaam = useLaagNaam()
  const [naam, setNaam] = useState(stand.naam)
  const bewaarNaam = () => { const n = naam.trim(); if (n && n !== stand.naam) st().hernoem(c, stand.id, n); else setNaam(stand.naam) }
  return (
    <div className="p-2 space-y-2" data-carousel-beheer="stand">
      <input
        className="detect-form-field w-full" aria-label="Naam van de stand" value={naam} maxLength={24}
        onChange={e => setNaam(e.target.value)} onBlur={bewaarNaam}
        onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
      />
      <div>
        {stand.lagen.length === 0 && <p className="px-2 py-1" style={muted}>Nog geen lagen</p>}
        {stand.lagen.map(l => {
          const k = laagSleutel(l)
          const { naam: n, weg } = laagNaam(l)
          const heeftSchuif = l.soort === 'laag' || l.soort === 'import'
          return (
            <div key={k} className="py-1" style={rand} data-laag={k}>
              <div className="flex items-center">
                <span className="flex-1 min-w-0 px-2 truncate" style={weg ? { ...muted, fontStyle: 'italic' } : undefined}>{n}</span>
                <button type="button" className={iconKnop} aria-label={`${n} verwijderen`} onClick={() => st().verwijderLaag(c, stand.id, k)}><Trash2 size={17} /></button>
              </div>
              {heeftSchuif && (
                <label className="flex items-center gap-2 px-2 min-h-[44px]">
                  <span className="text-xs w-9" style={muted}>{Math.round((l.dekking ?? 1) * 100)}%</span>
                  <input type="range" min={5} max={100} step={5} className="flex-1" aria-label={`Transparantie ${n}`}
                    value={Math.round((l.dekking ?? 1) * 100)}
                    onChange={e => st().zetDekking(c, stand.id, k, Number(e.target.value) / 100)} />
                </label>
              )}
              {l.soort === 'vast' && (
                <div className="flex flex-wrap gap-1 px-2 pb-1" aria-label={`Periodes ${n}`}>
                  {HOOFDPERIODEN.map(p => {
                    const aan = (l.perioden ?? []).includes(p)
                    return (
                      <button key={p} type="button" aria-pressed={aan} data-periode={p}
                        className="rounded-full border px-3 min-h-[44px] text-sm outline-none"
                        style={aan ? { background: '#b45309', borderColor: '#b45309', color: '#fff' } : { background: 'transparent', borderColor: 'var(--detect-window-border)', color: 'var(--detect-window-text)' }}
                        onClick={() => st().zetPerioden(c, stand.id, k, aan ? (l.perioden ?? []).filter(x => x !== p) : [...(l.perioden ?? []), p])}>{p}</button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <button type="button" className={`${rij} detect-window-secondary-button`} aria-label="Laag toevoegen" onClick={naarKies}><Plus size={18} /><span>Laag</span></button>
      <div style={rand} className="pt-2">
        <label className="block px-2 pb-1 text-xs" style={muted} htmlFor="stand-basis">Basiskaart</label>
        <select id="stand-basis" className="detect-form-field w-full" value={stand.basis ?? ''} onChange={e => st().zetBasisVanStand(c, stand.id, e.target.value || null)}>
          <option value="">Zoals hij is</option>
          {BASE_LAYER_NAMES.map(n => <option key={n} value={n}>{BASIS_NAMEN[n] ?? n}</option>)}
        </select>
      </div>
      <button type="button" className={`${rij} detect-danger-button`} onClick={() => { st().verwijderStand(c, stand.id); terug() }}><Trash2 size={17} /><span>Stand verwijderen</span></button>
    </div>
  )
}

interface Keuze { key: string; laag: StandLaag; label: string; pad: string }

function Kies({ c, stand, klaar }: { c: CarouselId; stand: Stand; klaar: () => void }) {
  const st = useCarouselStore.getState
  const datasets = useDatasetStore(s => s.datasets)
  const imports = useCustomLayerStore(s => s.layers)
  const punten = useCustomPointLayerStore(s => s.layers)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const catalogus = useMemo<Keuze[]>(() => buildCatalog(themeLayerTree())
    .filter(e => e.kind !== 'base')
    .map(e => e.kind === 'vast'
      ? { key: `vast:${e.name}`, laag: { soort: 'vast' as const, id: e.name, perioden: [] }, label: e.label, pad: e.path }
      : { key: `laag:${e.name}`, laag: { soort: 'laag' as const, id: e.name }, label: e.label, pad: e.path }), [])
  const alles: Keuze[] = [
    ...catalogus,
    ...datasets.filter(d => !d.vast).map(d => ({ key: `dataset:${d.id}`, laag: { soort: 'dataset' as const, id: d.id, naam: d.naam }, label: d.naam, pad: 'Imports' })),
    ...imports.map(x => ({ key: `import:${x.id}`, laag: { soort: 'import' as const, id: x.id, naam: x.name }, label: x.name, pad: 'Imports' })),
    ...punten.filter(x => !x.archived).map(x => ({ key: `punten:${x.id}`, laag: { soort: 'punten' as const, id: x.id, naam: x.name }, label: x.name, pad: 'Eigen lagen' })),
  ]
  const erin = new Set(stand.lagen.map(laagSleutel))
  const zoek = normalize(q.trim())
  const treffers = zoek.length >= 2 ? alles.filter(e => normalize(`${e.label} ${e.pad}`).includes(zoek)) : null
  const groepen = useMemo(() => {
    const m = new Map<string, Keuze[]>()
    for (const e of alles) { const g = e.pad.split(' › ')[0] || 'Overig'; (m.get(g) ?? m.set(g, []).get(g)!).push(e) }
    return [...m.entries()]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datasets, imports, punten, catalogus])
  const Rij = ({ e }: { e: Keuze }) => {
    const al = erin.has(e.key)
    return (
      <button type="button" disabled={al} data-keuze={e.key} className={rij} style={{ opacity: al ? 0.45 : 1 }}
        onClick={() => { st().voegLaagToe(c, stand.id, e.laag); klaar() }}>
        <span className="flex-1 min-w-0"><span className="block truncate">{e.label}</span>{e.pad && <small className="block truncate" style={muted}>{e.pad}</small>}</span>
        {al ? <Check size={16} /> : <Plus size={16} />}
      </button>
    )
  }
  return (
    <div className="p-2 space-y-1" data-carousel-beheer="kies">
      <div className="relative">
        <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" style={muted} />
        <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Zoek een laag" aria-label="Zoek een laag" className="detect-form-field w-full" style={{ paddingLeft: 32 }} />
      </div>
      {treffers ? (
        treffers.length === 0 ? <p className="px-2 py-2" style={muted}>Geen lagen gevonden</p> : treffers.map(e => <Rij key={e.key} e={e} />)
      ) : groepen.map(([g, lijst]) => (
        <div key={g}>
          <button type="button" className={rij} aria-expanded={open === g} onClick={() => setOpen(open === g ? null : g)}>
            <ChevronRight size={16} className={open === g ? 'rotate-90' : ''} /><span className="flex-1">{g}</span><span style={muted}>{lijst.length}</span>
          </button>
          {open === g && lijst.map(e => <Rij key={e.key} e={e} />)}
        </div>
      ))}
    </div>
  )
}

export function CarouselManager() {
  const isOpen = useUIStore(s => s.activeWindow === 'carousel')
  const c = useCarouselStore(s => s.beheer)
  const ongedaan = useCarouselStore(s => s.ongedaan)
  const [weergave, setWeergave] = useState<{ type: 'lijst' } | { type: 'stand'; id: string } | { type: 'kies'; id: string }>({ type: 'lijst' })
  const standen = useStanden(c ?? 'periode')
  const sluit = () => { useUIStore.getState().closeWindow(); useCarouselStore.getState().sluitBeheer(); setWeergave({ type: 'lijst' }) }
  // Elke keer dat het venster opengaat begint het bij de lijst.
  useEffect(() => { if (isOpen) setWeergave({ type: 'lijst' }) }, [isOpen, c])

  if (!isOpen || !c) return null
  const stand = weergave.type !== 'lijst' ? standen.find(s => s.id === weergave.id) : undefined
  const Icon = c === 'periode' ? Hourglass : Mountain
  const lijst = () => setWeergave({ type: 'lijst' })
  const titel = weergave.type === 'lijst' || !stand ? CAROUSEL_NAMEN[c] : weergave.type === 'kies' ? 'Laag toevoegen' : stand.naam

  return (
    <AppWindow
      isOpen
      title={titel}
      ariaLabel={`${CAROUSEL_NAMEN[c]} beheren`}
      icon={<Icon size={18} />}
      placement="left"
      onClose={sluit}
      onBack={weergave.type === 'lijst' || !stand ? undefined : () => setWeergave(weergave.type === 'kies' ? { type: 'stand', id: weergave.id } : { type: 'lijst' })}
      footer={ongedaan && ongedaan.c === c ? (
        <button type="button" className="detect-window-secondary-button min-h-[44px] w-full" onClick={() => useCarouselStore.getState().maakOngedaan()}>
          <Undo2 size={16} /> {ongedaan.tekst}: Ongedaan maken
        </button>
      ) : undefined}
    >
      {weergave.type === 'lijst' || !stand
        ? <Lijst c={c} naarStand={id => setWeergave({ type: 'stand', id })} sluit={sluit} />
        : weergave.type === 'stand'
          ? <StandWeergave key={stand.id} c={c} stand={stand} naarKies={() => setWeergave({ type: 'kies', id: stand.id })} terug={lijst} />
          : <Kies c={c} stand={stand} klaar={() => setWeergave({ type: 'stand', id: stand.id })} />}
    </AppWindow>
  )
}
