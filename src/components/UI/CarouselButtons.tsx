/**
 * Drie carrouselknoppen: Periode (zandloper), Ondergrond (berg) en Archis (amfoor), alleen een icoon.
 * Tik = volgende stand, vegen = vorige of volgende, lang drukken = beheervenster
 * (standen en lagen zelf samenstellen, zie CarouselManager).
 * Staat de carrousel aan, dan is de knop gekleurd en heeft hij een wit stipje; tekst staat er niet op.
 */
import { useEffect, useRef } from 'react'
import { Amphora, Hourglass, Mountain, type LucideIcon } from 'lucide-react'
import { useControlSlot } from '../../hooks/useControlSlot'
import { CAROUSEL_NAMEN, useCarouselStore, useStanden, type CarouselId } from '../../store/carouselStore'
import { useUIStore } from '../../store/uiStore'

const LANG = 450
const VEEG = 28

const KLEUREN = {
  amber: { aan: 'bg-amber-700', uit: 'text-amber-700' },
  emerald: { aan: 'bg-emerald-700', uit: 'text-emerald-700' },
  indigo: { aan: 'bg-indigo-700', uit: 'text-indigo-700' },
} as const

function CarouselButton({ id, Icon, kleur }: { id: CarouselId; Icon: LucideIcon; kleur: keyof typeof KLEUREN }) {
  const slot = useControlSlot(id)
  const naam = CAROUSEL_NAMEN[id]
  const actief = useCarouselStore(s => s.actief[id])
  const standen = useStanden(id)
  const gest = useRef<{ x: number; timer: number; lang: boolean } | null>(null)
  useEffect(() => () => { if (gest.current) window.clearTimeout(gest.current.timer) }, [])

  const stand = standen.find(s => s.id === actief)
  const st = useCarouselStore.getState

  const openBeheer = () => {
    useCarouselStore.setState({ beheer: id, ongedaan: null })
    useUIStore.getState().openWindow('carousel')
  }

  const down = (e: React.PointerEvent) => {
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* niet overal mogelijk */ }
    const timer = window.setTimeout(() => { if (gest.current) { gest.current.lang = true; openBeheer(); window.getSelection()?.removeAllRanges(); window.setTimeout(() => window.getSelection()?.removeAllRanges(), 60) } }, LANG)
    gest.current = { x: e.clientX, timer, lang: false }
  }
  const move = (e: React.PointerEvent) => {
    const g = gest.current
    if (g && Math.abs(e.clientX - g.x) > 10) window.clearTimeout(g.timer)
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
    if (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey)) { e.preventDefault(); openBeheer() }
  }

  return (
    <button
      type="button"
      data-carousel={id}
      data-carousel-aan={stand ? 'ja' : 'nee'}
      style={{ ...slot, minWidth: 44, touchAction: 'none', WebkitTouchCallout: 'none', WebkitUserSelect: 'none', userSelect: 'none' }}
      className={`fixed z-[800] w-11 h-11 flex items-center justify-center rounded-xl shadow-sm border-0 outline-none transition-colors backdrop-blur-sm ${
        stand ? `${KLEUREN[kleur].aan} text-white` : `bg-white/80 hover:bg-white/90 ${KLEUREN[kleur].uit}`
      }`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
      onContextMenu={e => e.preventDefault()} onKeyDown={onKey}
      aria-label={`${naam}: ${stand ? stand.naam : 'uit'}`}
      title={stand ? `${naam}: ${stand.naam}` : naam}
    >
      <Icon size={20} />
      {stand && <span aria-hidden className="absolute rounded-full bg-white" style={{ width: 6, height: 6, top: 5, right: 5 }} />}
    </button>
  )
}

export function CarouselButtons() {
  return (
    <>
      <CarouselButton id="periode" Icon={Hourglass} kleur="amber" />
      <CarouselButton id="ondergrond" Icon={Mountain} kleur="emerald" />
      <CarouselButton id="archis" Icon={Amphora} kleur="indigo" />
    </>
  )
}
