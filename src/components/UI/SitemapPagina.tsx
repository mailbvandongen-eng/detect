/**
 * Sitemap (detectapp.nl/?sitemap): het kaartscherm met genummerde knoppen, en per knop
 * wat hij doet en wat er opent, met een plaatje van elk scherm. Voor de vormgever.
 * Inhoud: src/config/sitemap.ts; knopposities uit het echte knoppenschema (controlLayout);
 * themagroepen uit de echte lagenboom. Verandert niets aan instellingen of gegevens.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { version } from '../../../package.json'
import { SITEMAP_KAART, SITEMAP_KNOPPEN, type SitemapKnop, type SitemapNode } from '../../config/sitemap'
import { getControlPosition, type ControlId } from '../../config/controlLayout'
import { buildCatalog, themeLayerTree } from '../LayerControl/ThemesPanel'

type Schema = 'light' | 'dark'

/** Knoppen die op het kaartplaatje staan (gemaakt zonder lagen aan, zonder extra knoppen). */
export const KNOPPEN_OP_PLAATJE: ControlId[] = ['menu', 'layers', 'search', 'measure', 'draw', 'print', 'reset', 'periode', 'archis', 'ondergrond', 'gps']

const W = 390
const H = 844

function plaatjeUrl(naam: string, schema: Schema) {
  return `./sitemap/${naam}-${schema === 'dark' ? 'donker' : 'licht'}.jpg?v=${version}`
}

/** Positie zonder veilige zones: het plaatje is gemaakt zonder thuisbalk of statusbalk. */
function knopPlek(id: ControlId) {
  const pos = getControlPosition(id, new Set(KNOPPEN_OP_PLAATJE))
  const zonderEnv = (v?: string) => v?.replace(/env\([^)]*\)/g, '0px')
  return { top: zonderEnv(pos.top), bottom: zonderEnv(pos.bottom), left: zonderEnv(pos.left), right: zonderEnv(pos.right) }
}

function Duim({ naam, schema, label, onOpen }: { naam: string; schema: Schema; label: string; onOpen: (n: string) => void }) {
  return (
    <button type="button" onClick={() => onOpen(naam)} aria-label={`Plaatje van ${label} groot bekijken`}
      className="flex-shrink-0 rounded-lg overflow-hidden border-0 p-0 shadow" style={{ width: 96, height: 208, background: 'var(--detect-window-subtle)' }}>
      <img src={plaatjeUrl(naam, schema)} alt="" loading="lazy" width={96} height={208} className="block w-full h-full object-cover" />
    </button>
  )
}

function Knooppunt({ node, schema, onOpen, extra }: { node: SitemapNode; schema: Schema; onOpen: (n: string) => void; extra?: (node: SitemapNode) => ReactNode }) {
  return (
    <li className="list-none space-y-1" data-sitemap-node={node.id}>
      <div className="flex gap-3 items-start" style={node.verborgen ? { opacity: 0.5 } : undefined}>
        {node.plaatje && <Duim naam={node.plaatje} schema={schema} label={node.naam} onOpen={onOpen} />}
        <div className="min-w-0 pt-0.5">
          <div className="font-medium">{node.naam}{node.verborgen && <span className="ml-1 text-xs" style={{ color: 'var(--detect-window-muted)' }}>(uit beeld)</span>}</div>
          {node.wat && <div className="text-sm" style={{ color: 'var(--detect-window-muted)' }}>{node.wat}</div>}
          {node.voorwaarde && <div className="text-xs italic" style={{ color: 'var(--detect-window-muted)' }}>Alleen {node.voorwaarde}</div>}
          {extra?.(node)}
        </div>
      </div>
      {node.kinderen?.length ? (
        <ul className="list-none ml-3 pl-3 space-y-2 pt-1" style={{ borderLeft: '2px solid var(--detect-window-border)' }}>
          {node.kinderen.map(k => <Knooppunt key={k.id} node={k} schema={schema} onOpen={onOpen} extra={extra} />)}
        </ul>
      ) : null}
    </li>
  )
}

export function SitemapPagina() {
  const [schema, setSchema] = useState<Schema>(() => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))
  const [groot, setGroot] = useState<string | null>(null)
  const [breedte, setBreedte] = useState(() => Math.min(window.innerWidth, 430) - 32)

  useEffect(() => {
    document.title = 'Detect · sitemap'
    document.documentElement.dataset.detectColorScheme = schema
    document.documentElement.style.colorScheme = schema
    for (const el of [document.documentElement, document.body]) { el.style.overflow = 'auto'; el.style.height = 'auto' }
    const root = document.getElementById('root')
    if (root) { root.style.height = 'auto'; root.style.overflow = 'visible' }
    // Hier mag je in- en uitzoomen (in de app staat dat uit).
    document.querySelector('meta[name="viewport"]')?.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover')
  }, [schema])

  useEffect(() => {
    const opnieuw = () => setBreedte(Math.min(window.innerWidth, 430) - 32)
    window.addEventListener('resize', opnieuw)
    return () => window.removeEventListener('resize', opnieuw)
  }, [])

  // Themagroepen uit de echte lagenboom, met het aantal lagen.
  const themas = useMemo(() => {
    const m = new Map<string, number>()
    for (const e of buildCatalog(themeLayerTree())) {
      if (e.kind === 'base') continue
      const groep = e.path.split(' › ')[0] || 'Overig'
      m.set(groep, (m.get(groep) ?? 0) + 1)
    }
    return [...m.entries()]
  }, [])

  const opPlaatje = SITEMAP_KNOPPEN.filter(k => KNOPPEN_OP_PLAATJE.includes(k.control))
  const soms = SITEMAP_KNOPPEN.filter(k => !KNOPPEN_OP_PLAATJE.includes(k.control) && !k.verborgen)
  const verborgen = SITEMAP_KNOPPEN.filter(k => k.verborgen)
  const nummer = (k: SitemapKnop) => opPlaatje.indexOf(k) + 1
  const schaal = breedte / W
  const extra = (node: SitemapNode) => node.id === 'themas' ? (
    <ul className="list-none p-0 mt-1 text-sm grid grid-cols-1 gap-0.5" data-themas>
      {themas.map(([g, n]) => <li key={g}>{g} <span style={{ color: 'var(--detect-window-muted)' }}>· {n}</span></li>)}
    </ul>
  ) : null

  const KnopBlok = ({ k, nr }: { k: SitemapKnop; nr?: number }) => (
    <section id={`knop-${k.control}`} className="rounded-xl p-3 space-y-2" style={{ background: 'var(--detect-window-surface)', border: '1px solid var(--detect-window-border)' }} data-sitemap-knop={k.control}>
      <h3 className="font-semibold flex items-center gap-2" style={{ fontSize: '1.05em' }}>
        {nr ? <span className="inline-flex items-center justify-center rounded-full text-white text-sm" style={{ width: 26, height: 26, background: 'var(--detect-accent)' }}>{nr}</span> : null}
        {k.naam}
      </h3>
      <div className="flex flex-wrap gap-1">
        {k.gebaren.map(g => <span key={g} className="rounded-full px-2 py-0.5 text-xs" style={{ background: 'var(--detect-accent-soft)', color: 'var(--detect-accent-text)' }}>{g}</span>)}
      </div>
      {k.voorwaarde && <p className="text-xs italic" style={{ color: 'var(--detect-window-muted)' }}>Alleen {k.voorwaarde}</p>}
      {k.opent && <ul className="list-none p-0 space-y-2 pt-1"><Knooppunt node={k.opent} schema={schema} onOpen={setGroot} extra={extra} /></ul>}
    </section>
  )

  return (
    <div data-detect-theme="blue" data-detect-color-scheme={schema} className="detect-sitemap"
      style={{ fontSize: '14px', background: schema === 'dark' ? '#0b0f17' : '#eef0f3', color: 'var(--detect-window-text)', minHeight: '100dvh' }}>
      <div className="mx-auto max-w-[430px] px-4 pb-16 space-y-6" style={{ paddingTop: 'max(1rem, env(safe-area-inset-top))' }}>
        <header className="space-y-3">
          <div className="flex items-center gap-3">
            <img src="./apple-touch-icon-24602.png" alt="Icoon van Detect" width={56} height={56} className="rounded-2xl shadow" />
            <div>
              <h1 className="font-bold" style={{ fontSize: '1.5em' }}>Detect · sitemap</h1>
              <p className="text-sm" style={{ color: 'var(--detect-window-muted)' }}>Versie {version} · alle schermen en knoppen</p>
            </div>
          </div>
          <div className="flex gap-2" role="group" aria-label="Licht of donker">
            {(['light', 'dark'] as const).map(s => (
              <button key={s} type="button" aria-pressed={schema === s} onClick={() => setSchema(s)}
                className={schema === s ? 'detect-window-primary-button flex-1' : 'detect-window-secondary-button flex-1'} style={{ minHeight: 44 }}>
                {s === 'light' ? 'Licht' : 'Donker'}
              </button>
            ))}
          </div>
          <a href="?stijl" className="detect-window-secondary-button flex items-center justify-center no-underline" style={{ minHeight: 44 }}>Naar de stijlpagina</a>
        </header>

        <section className="space-y-2" aria-labelledby="sm-kaart">
          <h2 id="sm-kaart" className="font-semibold" style={{ fontSize: '1.15em' }}>Het kaartscherm</h2>
          <p className="text-sm" style={{ color: 'var(--detect-window-muted)' }}>Tik op een nummer voor wat die knop doet.</p>
          <div className="relative rounded-2xl overflow-hidden shadow-lg" style={{ width: breedte, height: H * schaal }} data-sitemap-kaart>
            <div className="absolute top-0 left-0" style={{ width: W, height: H, transform: `scale(${schaal})`, transformOrigin: 'top left' }}>
              <img src={plaatjeUrl('kaart', schema)} alt="Kaartscherm van Detect" width={W} height={H} className="absolute inset-0" />
              {opPlaatje.map(k => (
                <a key={k.control} href={`#knop-${k.control}`} aria-label={`${nummer(k)}: ${k.naam}`} data-sitemap-nummer={k.control}
                  className="absolute no-underline" style={{ ...knopPlek(k.control), width: 44, height: 44, outline: '2px solid var(--detect-accent)', outlineOffset: 1, borderRadius: 12 }}>
                  {/* Nummer in de hoek, zodat de knop zelf zichtbaar blijft */}
                  <span className="absolute flex items-center justify-center rounded-full text-white font-bold shadow-md"
                    style={{ width: 24, height: 24, top: -10, [k.control === 'menu' || k.control === 'layers' || k.control === 'search' || k.control === 'gps' || k.control === 'ondergrond' ? 'left' : 'right']: -10, background: 'var(--detect-accent)', border: '2px solid #fff', fontSize: 13, transform: `scale(${Math.max(1, 0.9 / schaal)})` }}>{nummer(k)}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="space-y-3" aria-labelledby="sm-knoppen">
          <h2 id="sm-knoppen" className="font-semibold" style={{ fontSize: '1.15em' }}>Knoppen</h2>
          {opPlaatje.map(k => <KnopBlok key={k.control} k={k} nr={nummer(k)} />)}
        </section>

        <section className="space-y-3" aria-labelledby="sm-soms">
          <h2 id="sm-soms" className="font-semibold" style={{ fontSize: '1.15em' }}>Knoppen die alleen soms verschijnen</h2>
          {soms.map(k => <KnopBlok key={k.control} k={k} />)}
        </section>

        <section className="space-y-3" aria-labelledby="sm-opkaart">
          <h2 id="sm-opkaart" className="font-semibold" style={{ fontSize: '1.15em' }}>Op de kaart zelf</h2>
          <div className="rounded-xl p-3" style={{ background: 'var(--detect-window-surface)', border: '1px solid var(--detect-window-border)' }}>
            <ul className="list-none p-0 space-y-3">{SITEMAP_KAART.map(node => <Knooppunt key={node.id} node={node} schema={schema} onOpen={setGroot} />)}</ul>
          </div>
        </section>

        {verborgen.length > 0 && (
          <section className="space-y-3" aria-labelledby="sm-verborgen">
            <h2 id="sm-verborgen" className="font-semibold" style={{ fontSize: '1.15em' }}>Tijdelijk uit beeld</h2>
            {verborgen.map(k => <KnopBlok key={k.control} k={k} />)}
          </section>
        )}
      </div>

      {groot && (
        <div role="dialog" aria-label="Plaatje groot" className="fixed inset-0 z-[3000] flex items-center justify-center p-3" style={{ background: 'rgba(0,0,0,.85)' }} onClick={() => setGroot(null)}>
          <img src={plaatjeUrl(groot, schema)} alt="" className="max-h-full max-w-full rounded-xl" style={{ objectFit: 'contain' }} />
          <button type="button" aria-label="Sluiten" onClick={() => setGroot(null)}
            className="absolute flex items-center justify-center rounded-full bg-white/90 text-gray-800 border-0"
            style={{ width: 44, height: 44, top: 'max(12px, env(safe-area-inset-top))', right: 12 }}><X size={22} /></button>
        </div>
      )}
    </div>
  )
}
