/**
 * Twee carrouselknoppen: Periode en Ondergrond. Tik = volgende stand, vegen = vorige of volgende,
 * lang drukken = lijst met Uit, alle standen, Opslaan als mijn ... en Terug naar standaard.
 */
import { useEffect, useRef, useState } from 'react'
import { Hourglass, Mountain, Check, type LucideIcon } from 'lucide-react'
import { useControlSlot } from '../../hooks/useControlSlot'
import { CAROUSELS, useCarouselStore, type CarouselId } from '../../store/carouselStore'
import { usePresetStore, eigenStandId } from '../../store/presetStore'

const LANG = 450
const VEEG = 28

function CarouselButton({ id, Icon, kleur, rechts }: { id: CarouselId; Icon: LucideIcon; kleur: string; rechts: boolean }) {
  const slot = useControlSlot(id)
  const { standen, naam } = CAROUSELS[id]
  const actief = useCarouselStore(s => s.actief[id])
  const heeftEigen = usePresetStore(s => !!actief && s.presets.some(p => p.id === eigenStandId(id, actief)))
  const [open, setOpen] = useState(false)
  const [bewaard, setBewaard] = useState(false)
  const knopRef = useRef<HTMLButtonElement>(null)
  const [menuPos, setMenuPos] = useState<{ left?: number; right?: number }>({})
  const gest = useRef<{ x: number; timer: number; lang: boolean; bewogen: boolean } | null>(null)
  useEffect(() => () => { if (gest.current) window.clearTimeout(gest.current.timer) }, [])
  useEffect(() => { if (!bewaard) return; const t = window.setTimeout(() => setBewaard(false), 1200); return () => window.clearTimeout(t) }, [bewaard])

  const stand = standen.find(s => s.id === actief)
  const st = useCarouselStore.getState

  const openMenu = () => {
    const r = knopRef.current?.getBoundingClientRect()
    if (r) setMenuPos(rechts ? { right: Math.round(window.innerWidth - r.left + 8) } : { left: Math.round(r.right + 8) })
    setOpen(true)
  }

  const down = (e: React.PointerEvent) => {
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* niet overal mogelijk */ }
    const timer = window.setTimeout(() => { if (gest.current) { gest.current.lang = true; openMenu() } }, LANG)
    gest.current = { x: e.clientX, timer, lang: false, bewogen: false }
  }
  const move = (e: React.PointerEvent) => {
    const g = gest.current
    if (g && Math.abs(e.clientX - g.x) > 10) { g.bewogen = true; window.clearTimeout(g.timer) }
  }
  const up = (e: React.PointerEvent) => {
    const g = gest.current
    gest.current = null
    if (!g) return
    window.clearTimeout(g.timer)
    if (g.lang) return
    const dx = e.clientX - g.x
    if (Math.abs(dx) >= VEEG) { if (dx < 0) st().volgende(id); else st().vorige(id) } else st().volgende(id)
  }
  const cancel = () => { if (gest.current) window.clearTimeout(gest.current.timer); gest.current = null }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); st().volgende(id) }
    if (e.key === 'ArrowLeft') st().vorige(id)
    if (e.key === 'ArrowRight') st().volgende(id)
  }

  const item = 'w-full min-h-[44px] px-3 text-left flex items-center gap-2 border-0 outline-none bg-transparent rounded-lg'

  return (
    <>
      <button
        type="button"
        ref={knopRef}
        data-carousel={id}
        style={{ ...slot, minWidth: 44, touchAction: 'none', WebkitTouchCallout: 'none', userSelect: 'none' }}
        className={`fixed z-[800] h-11 px-1 flex flex-col items-center justify-center gap-0.5 rounded-xl shadow-sm border-0 outline-none transition-colors backdrop-blur-sm ${bewaard ? 'ring-4 ring-green-500 ' : ''}${
          stand ? `${kleur === 'amber' ? 'bg-amber-700' : 'bg-emerald-700'} text-white` : `bg-white/80 hover:bg-white/90 ${kleur === 'amber' ? 'text-amber-700' : 'text-emerald-700'}`
        }`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
        onContextMenu={e => e.preventDefault()} onKeyDown={onKey}
        aria-label={`${naam}: ${stand ? stand.naam : 'uit'}`}
        aria-haspopup="menu" aria-expanded={open}
      >
        <Icon size={17} />
        <span className="leading-none whitespace-nowrap" style={{ fontSize: 10, fontWeight: 600 }}>{stand ? stand.naam : naam}</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-[890]" onPointerDown={() => setOpen(false)} aria-hidden />
          <div
            role="menu" aria-label={naam} data-carousel-menu={id}
            className="fixed z-[900] rounded-xl shadow-lg p-1 overflow-auto"
            style={{ ...menuPos, bottom: slot.bottom, minWidth: 180, maxHeight: 'calc(100dvh - 96px)', background: 'var(--detect-window-surface)', color: 'var(--detect-window-text)', border: '1px solid var(--detect-window-border)' }}
          >
            <button type="button" role="menuitem" className={item} onClick={() => { st().kies(id, null); setOpen(false) }} style={{ fontWeight: !actief ? 700 : 400 }}>
              {!actief ? <Check size={16} /> : <span style={{ width: 16 }} />}Uit
            </button>
            {standen.map(s => (
              <button key={s.id} type="button" role="menuitem" className={item} onClick={() => { st().kies(id, s.id); setOpen(false) }} style={{ fontWeight: actief === s.id ? 700 : 400 }}>
                {actief === s.id ? <Check size={16} /> : <span style={{ width: 16 }} />}{s.naam}
              </button>
            ))}
            {stand && (
              <div style={{ borderTop: '1px solid var(--detect-window-border)', marginTop: 4, paddingTop: 4 }}>
                <button type="button" role="menuitem" className={item} onClick={() => { if (st().opslaanAlsEigen(id)) { setBewaard(true); setOpen(false) } }}>
                  Opslaan als mijn {stand.naam}
                </button>
                {heeftEigen && (
                  <button type="button" role="menuitem" className={item} onClick={() => { st().terugNaarStandaard(id); setOpen(false) }}>
                    Terug naar standaard
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </>
  )
}

/** Ondergrond-knop: staat klaar sinds 2.44.0, zichtbaar vanaf 2.45.0. */
const ONDERGROND_ZICHTBAAR = false

export function CarouselButtons() {
  return (
    <>
      <CarouselButton id="periode" Icon={Hourglass} kleur="amber" rechts={false} />
      {ONDERGROND_ZICHTBAAR && <CarouselButton id="ondergrond" Icon={Mountain} kleur="emerald" rechts />}
    </>
  )
}
