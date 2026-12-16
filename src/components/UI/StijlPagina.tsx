/**
 * Stijlpagina (detectapp.nl/?stijl): alle onderdelen van Detect naast elkaar,
 * in licht en donker en in elk thema, zodat de vormgever de huisstijl in één
 * keer kan beoordelen. Gebruikt de echte klassen en onderdelen van de app;
 * een wijziging in src/style.css of src/config/huisstijl.ts is hier direct te zien.
 * Verandert niets aan instellingen of gegevens van de gebruiker.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  Amphora, ArrowLeft, Bookmark, ChevronRight, Hourglass, Layers, Locate, Menu, Mountain, Navigation,
  Pencil, Plus, RefreshCw, RotateCcw, Ruler, Search, Settings, Share2, Trash2, X,
} from 'lucide-react'
import { version } from '../../../package.json'
import { LayerColorSettings } from './LayerColorSettings'
import { CAROUSEL_KLEUREN, LAAG_KLEUREN, THEMA_TOKENS, THEMAS, VASTE_KLEUREN } from '../../config/huisstijl'

type Schema = 'light' | 'dark'

function Blok({ titel, children, id }: { titel: string; children: ReactNode; id: string }) {
  return (
    <section className="space-y-3" aria-labelledby={`stijl-${id}`} data-stijl-blok={id}>
      <h2 id={`stijl-${id}`} className="font-semibold" style={{ fontSize: '1.15em', color: 'var(--detect-window-text)' }}>{titel}</h2>
      {children}
    </section>
  )
}

function Staal({ hex, naam, uitleg }: { hex: string; naam: string; uitleg?: string }) {
  return (
    <div className="flex items-center gap-3 min-h-[44px]">
      <span className="flex-shrink-0 rounded-lg" style={{ width: 44, height: 44, background: hex, border: '1px solid var(--detect-window-border)' }} />
      <span className="min-w-0">
        <span className="block font-medium truncate">{naam}</span>
        <span className="block text-xs font-mono" style={{ color: 'var(--detect-window-muted)' }}>{hex}{uitleg ? ` · ${uitleg}` : ''}</span>
      </span>
    </div>
  )
}

/** 'rgb(1, 2, 3)' of 'color(srgb 0.1 0.2 0.3)' -> '#010203'. */
function naarHex(css: string): string {
  const rgb = css.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/)
  const srgb = css.match(/color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/)
  const v = rgb ? rgb.slice(1, 4).map(Number) : srgb ? srgb.slice(1, 4).map(x => Number(x) * 255) : null
  return v ? '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('') : css
}

/** Leest de echte waarde van een themakleur zoals de browser hem gebruikt. */
function useTokenWaarden(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null)
  const [waarden, setWaarden] = useState<Record<string, string>>({})
  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Via een proefvlak: zo komt ook een samengestelde kleur (color-mix) als gewone kleurcode terug.
    const proef = document.createElement('span')
    el.appendChild(proef)
    const uit: Record<string, string> = {}
    for (const t of THEMA_TOKENS) {
      proef.style.background = `var(${t.naam})`
      uit[t.naam] = naarHex(getComputedStyle(proef).backgroundColor)
    }
    proef.remove()
    setWaarden(uit)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return { ref, waarden }
}

function Schakelaar({ aan, label, onChange }: { aan: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between min-h-[44px]">
      <span>{label}</span>
      <button type="button" role="switch" aria-checked={aan} aria-label={label} onClick={() => onChange(!aan)}
        className={`w-10 h-5 rounded-full transition-all border-0 outline-none relative ${aan ? 'bg-[var(--detect-accent,#3b82f6)]' : 'bg-gray-300'}`}>
        <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all" style={{ left: aan ? 22 : 2 }} />
      </button>
    </div>
  )
}

function KaartKnop({ children, label, gekleurd, stip }: { children: ReactNode; label: string; gekleurd?: string; stip?: 'wit' | 'oranje' }) {
  return (
    <span className="flex flex-col items-center gap-1">
      {/* Echte knopklassen (ook 'fixed'), zodat licht/donker en thema precies als op de kaart werken; hier niet zwevend. */}
      <button type="button" tabIndex={-1} aria-label={label}
        className={`fixed w-11 h-11 flex items-center justify-center rounded-xl shadow-sm border-0 outline-none backdrop-blur-sm ${gekleurd ? `${gekleurd} text-white` : 'bg-white/90 text-gray-600'}`}
        style={{ position: 'relative', inset: 'auto' }}>
        {children}
        {stip === 'wit' && <span aria-hidden className="absolute rounded-full bg-white" style={{ width: 6, height: 6, top: 5, right: 5 }} />}
        {stip === 'oranje' && <span aria-hidden className="absolute top-1 right-1 w-3 h-3 rounded-full ring-2 ring-white bg-orange-500" />}
      </button>
      <span className="text-[10px]" style={{ color: 'var(--detect-window-muted)' }}>{label}</span>
    </span>
  )
}

export function StijlPagina() {
  const [schema, setSchema] = useState<Schema>(() => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  const [thema, setThema] = useState<string>('blue')
  const [schaal, setSchaal] = useState(100)
  const [schakelaar, setSchakelaar] = useState(true)
  const [kleur, setKleur] = useState('#2563eb')
  const [vlak, setVlak] = useState(0.25)
  const { ref, waarden } = useTokenWaarden([schema, thema])

  useEffect(() => {
    document.title = 'Detect · huisstijl'
    document.documentElement.dataset.detectColorScheme = schema
    document.documentElement.style.colorScheme = schema
    // De app zet html/body vast op schermhoogte (kaart); de stijlpagina moet gewoon scrollen.
    for (const el of [document.documentElement, document.body]) { el.style.overflow = 'auto'; el.style.height = 'auto' }
    const root = document.getElementById('root')
    if (root) { root.style.height = 'auto'; root.style.overflow = 'visible' }
  }, [schema])

  const venster = (inhoud: ReactNode, opties: { titel: string; icoon: ReactNode; terug?: boolean; voet?: ReactNode; onder?: boolean }) => (
    <section className={`detect-window detect-stijl-venster ${opties.onder ? 'detect-stijl-venster--onder' : ''}`} style={{ ['--detect-ui-scale' as string]: schaal / 100 }} aria-label={opties.titel}>
      <header className="detect-window__header">
        <div className="detect-window__title">
          {opties.terug && <span className="detect-window__icon-button" aria-hidden><ArrowLeft size={18} /></span>}
          <span className="detect-window__title-icon">{opties.icoon}</span>
          <span>{opties.titel}</span>
        </div>
        <div className="detect-window__actions">
          <span className="detect-window__icon-button" aria-hidden><X size={18} /></span>
        </div>
      </header>
      <div className="detect-window__body">{inhoud}</div>
      {opties.voet && <footer className="detect-window__footer">{opties.voet}</footer>}
    </section>
  )

  return (
    <div ref={ref} data-detect-theme={thema} data-detect-color-scheme={schema} className="detect-stijlpagina"
      style={{ fontSize: `${14 * schaal / 100}px`, background: schema === 'dark' ? '#0b0f17' : '#eef0f3', color: 'var(--detect-window-text)', minHeight: '100dvh' }}>
      <div className="mx-auto max-w-[430px] px-4 pb-16 space-y-8" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>

        <header className="space-y-3">
          <div className="flex items-center gap-3">
            <img src="./apple-touch-icon-24602.png" alt="Icoon van Detect" width={56} height={56} className="rounded-2xl shadow" />
            <div>
              <h1 className="font-bold" style={{ fontSize: '1.5em' }}>Detect · huisstijl</h1>
              <p className="text-sm" style={{ color: 'var(--detect-window-muted)' }}>Versie {version} · alle onderdelen naast elkaar</p>
            </div>
          </div>
          <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--detect-window-surface)', border: '1px solid var(--detect-window-border)' }} data-stijl-bediening>
            <div className="flex gap-2" role="group" aria-label="Licht of donker">
              {(['light', 'dark'] as const).map(s => (
                <button key={s} type="button" aria-pressed={schema === s} onClick={() => setSchema(s)}
                  className={schema === s ? 'detect-window-primary-button flex-1' : 'detect-window-secondary-button flex-1'} style={{ minHeight: 44 }}>
                  {s === 'light' ? 'Licht' : 'Donker'}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Thema">
              {THEMAS.map(t => (
                <button key={t.id} type="button" aria-pressed={thema === t.id} onClick={() => setThema(t.id)}
                  className={thema === t.id ? 'detect-window-primary-button' : 'detect-window-secondary-button'} style={{ minHeight: 44 }}>
                  {t.naam}
                </button>
              ))}
            </div>
            <a href="?sitemap" className="detect-window-secondary-button flex items-center justify-center no-underline" style={{ minHeight: 44 }}>Naar de sitemap</a>
            <label className="flex items-center gap-3">
              <span className="text-sm w-24">Tekst {schaal}%</span>
              <input type="range" min={80} max={130} step={10} value={schaal} onChange={e => setSchaal(Number(e.target.value))} className="flex-1" aria-label="Tekstgrootte" />
            </label>
          </div>
        </header>

        <Blok titel="Kleuren van het thema" id="thema">
          <div className="space-y-1">
            {THEMA_TOKENS.map(t => <Staal key={t.naam} hex={waarden[t.naam] || '—'} naam={t.uitleg} uitleg={t.naam} />)}
          </div>
        </Blok>

        <Blok titel="Vaste kleuren" id="vast">
          <div className="space-y-1">
            {Object.values(CAROUSEL_KLEUREN).map(k => <Staal key={k.naam} hex={k.hex} naam={`Carrousel ${k.naam}`} />)}
            {VASTE_KLEUREN.map(k => <Staal key={k.naam} hex={k.hex} naam={k.naam} />)}
          </div>
          <p className="text-sm" style={{ color: 'var(--detect-window-muted)' }}>Laagkleuren (vaste keuzes)</p>
          <div className="flex flex-wrap gap-2">
            {LAAG_KLEUREN.map(c => <span key={c} title={c} className="rounded-full" style={{ width: 32, height: 32, background: c }} />)}
          </div>
        </Blok>

        <Blok titel="Letters" id="letters">
          <div className="rounded-xl p-3 space-y-2" style={{ background: 'var(--detect-window-surface)', border: '1px solid var(--detect-window-border)' }}>
            <p className="font-bold" style={{ fontSize: '1.5em' }}>Paginatitel · 1,5×</p>
            <p className="font-semibold" style={{ fontSize: '1.15em' }}>Kopje · 1,15×</p>
            <p>Gewone tekst · 14 px bij 100%. Korte, gewone zinnen.</p>
            <p className="text-sm" style={{ color: 'var(--detect-window-muted)' }}>Bijtekst · klein en rustig</p>
            <p className="text-xs" style={{ color: 'var(--detect-window-muted)' }}>Bron of uitleg · het kleinst</p>
            <p className="text-xs font-mono" style={{ color: 'var(--detect-window-muted)' }}>Letter: system-ui (San Francisco op de iPhone)</p>
          </div>
        </Blok>

        <Blok titel="Venster" id="venster">
          {venster(
            <div className="p-3 space-y-3">
              <label className="block">
                <span className="block font-medium mb-1" style={{ fontSize: '0.9em' }}>Naam</span>
                <input className="detect-form-field w-full" defaultValue="Toestemmingen" aria-label="Voorbeeld tekstveld" />
              </label>
              <label className="block">
                <span className="block font-medium mb-1" style={{ fontSize: '0.9em' }}>Keuzelijst</span>
                <select className="detect-form-field w-full" aria-label="Voorbeeld keuzelijst"><option>Samen bewerken</option><option>Alleen bekijken</option></select>
              </label>
              <Schakelaar aan={schakelaar} label="Schakelaar" onChange={setSchakelaar} />
              <label className="flex items-center gap-3">
                <span className="text-sm w-24">Schuif</span>
                <input type="range" min={0} max={100} defaultValue={60} className="flex-1" aria-label="Voorbeeld schuif" />
              </label>
              <div className="rounded-lg p-3 space-y-1" style={{ background: 'var(--detect-window-subtle)', border: '1px solid var(--detect-window-border)' }}>
                <p className="font-medium flex items-center gap-2" style={{ color: 'var(--detect-accent-text)' }}><Share2 size={16} /> Vlak met accent</p>
                <p className="text-sm" style={{ color: 'var(--detect-window-muted)' }}>Uitleg in een zacht vlak, zoals bij delen met een buddy.</p>
              </div>
            </div>,
            { titel: 'Kaartlagen', icoon: <Layers size={18} />, terug: true, voet: (
              <div className="flex gap-2">
                <button type="button" className="detect-window-secondary-button flex-1">Annuleren</button>
                <button type="button" className="detect-window-primary-button flex-1">Opslaan</button>
              </div>
            ) },
          )}
        </Blok>

        <Blok titel="Knoppen" id="knoppen">
          {venster(<div className="p-3 space-y-2">
            <button type="button" className="detect-window-primary-button w-full">Hoofdknop</button>
            <button type="button" className="detect-window-secondary-button w-full">Gewone knop</button>
            <button type="button" className="detect-window-primary-button w-full" disabled style={{ opacity: 0.5 }}>Hoofdknop (niet beschikbaar)</button>
            <button type="button" className="detect-danger-button w-full min-h-[44px] flex items-center justify-center gap-2"><Trash2 size={17} /> Verwijderen</button>
            <button type="button" className="detect-window-secondary-button w-full flex items-center justify-center gap-2"><Plus size={18} /> Toevoegen</button>
            <div className="flex items-center gap-2">
              <button type="button" className="detect-window-icon-button" aria-label="Icoonknop bewerken"><Pencil size={16} /></button>
              <button type="button" className="detect-window-icon-button" aria-label="Icoonknop instellingen"><Settings size={16} /></button>
              <span className="text-sm" style={{ color: 'var(--detect-window-muted)' }}>Icoonknoppen</span>
            </div>
            <button type="button" className="w-full flex items-center justify-center gap-2 rounded-xl border-0 outline-none font-bold"
              style={{ minHeight: 48, background: '#f97316', color: '#111827' }}><RefreshCw size={18} /> Nieuwe versie · bijwerken</button>
          </div>, { titel: 'Menu', icoon: <Menu size={18} /> })}
        </Blok>

        <Blok titel="Kaartknoppen" id="kaartknoppen">
          <div className="rounded-xl p-3 grid grid-cols-4 gap-3 justify-items-center" style={{ background: '#d9dde3' }}>
            <KaartKnop label="Zoeken"><Search size={20} /></KaartKnop>
            <KaartKnop label="Menu" stip="oranje"><Menu size={22} /></KaartKnop>
            <KaartKnop label="Kaartlagen"><Layers size={20} /></KaartKnop>
            <KaartKnop label="Meten"><Ruler size={20} /></KaartKnop>
            <KaartKnop label="Reset"><RotateCcw size={20} /></KaartKnop>
            <KaartKnop label="GPS"><Locate size={20} /></KaartKnop>
            <KaartKnop label="Presets"><Bookmark size={20} /></KaartKnop>
            <KaartKnop label="Richting"><Navigation size={20} /></KaartKnop>
            {([['amber', Hourglass], ['emerald', Mountain], ['indigo', Amphora]] as const).map(([k, Icoon]) => (
              <span key={k} className="contents">
                <KaartKnop label={`${CAROUSEL_KLEUREN[k].naam} uit`}><span className={CAROUSEL_KLEUREN[k].uit}><Icoon size={20} /></span></KaartKnop>
                {k === 'amber' && <KaartKnop label={`${CAROUSEL_KLEUREN[k].naam} aan`} gekleurd={CAROUSEL_KLEUREN[k].aan} stip="wit"><Icoon size={20} /></KaartKnop>}
              </span>
            ))}
            <KaartKnop label="Ondergrond aan" gekleurd={CAROUSEL_KLEUREN.emerald.aan} stip="wit"><Mountain size={20} /></KaartKnop>
            <KaartKnop label="Archis aan" gekleurd={CAROUSEL_KLEUREN.indigo.aan} stip="wit"><Amphora size={20} /></KaartKnop>
          </div>
        </Blok>

        <Blok titel="Pop-up op de kaart" id="popup">
          <div className="rounded-2xl overflow-hidden shadow-xl bg-white" data-stijl-popup>
            <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
              <span className="font-medium truncate">Verwachtingskaart Ede</span>
              <X size={18} />
            </div>
            <div className="p-3 space-y-1 text-gray-800">
              <strong className="text-sm" style={{ color: '#dc2626' }}>Hoge verwachting</strong>
              <p className="text-sm text-gray-700">Hoge verwachting, waarschijnlijk goede conservering.</p>
              <p className="text-xs text-gray-500">Gemeente Ede · open (geen beperkingen)</p>
              <a className="text-xs text-blue-600 underline" href="#popup" onClick={e => e.preventDefault()}>Bron bekijken</a>
            </div>
          </div>
        </Blok>

        <Blok titel="Lijst in een venster" id="lijst">
          {venster(
            <div className="p-2 space-y-1">
              {['Uit', 'Metaaldetectie', 'Steentijd'].map((n, i) => (
                <div key={n} className="flex items-center min-h-[44px] px-2 rounded-lg" style={i === 1 ? { background: 'var(--detect-accent-soft)', fontWeight: 700 } : undefined}>
                  <span className="flex-1">{n}</span>
                  {i > 0 && <Pencil size={16} />}
                </div>
              ))}
              <div className="flex items-center min-h-[44px] px-2"><ChevronRight size={16} /><span className="flex-1 ml-2">Uitklapbare groep</span><span style={{ color: 'var(--detect-window-muted)' }}>12</span></div>
            </div>,
            { titel: 'Periode', icoon: <Hourglass size={18} /> },
          )}
        </Blok>

        <Blok titel="Kleurkiezer en vlakken" id="kleurkiezer">
          {venster(<div className="p-3">
            <LayerColorSettings color={kleur} fillOpacity={vlak} onColor={setKleur} onFillOpacity={setVlak} />
          </div>, { titel: 'Laaginstellingen', icoon: <Layers size={18} /> })}
        </Blok>

        <Blok titel="Melding" id="melding">
          <div className="flex justify-center">
            <div role="status" className="flex items-center gap-3 pl-4 pr-1 py-1 rounded-xl bg-gray-800/90 text-white shadow-lg" style={{ height: 44, fontSize: '0.9em' }}>
              <span>Kaart gereset</span>
              <button type="button" className="min-h-[36px] px-3 rounded-lg border-0 outline-none bg-transparent text-blue-300 font-medium">Ongedaan maken</button>
            </div>
          </div>
        </Blok>

        <p className="text-xs text-center" style={{ color: 'var(--detect-window-muted)' }}>
          Kleuren staan in src/style.css (thema) en src/config/huisstijl.ts (vast). Deze pagina verandert niets aan je instellingen.
        </p>
      </div>
    </div>
  )
}
