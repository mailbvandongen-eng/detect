/**
 * Kleurkiezer voor lagen (ontwerp vormgever, dec 2026): bolletje + veld voor een kleurcode.
 * Tik op het bolletje: de 8 vaste kleuren, per kleur lichte en donkere tinten,
 * en een kleurvlak met regenboogbalk voor elke andere kleur. Elke keuze werkt direct.
 */
import { useEffect, useRef, useState } from 'react'
import { BASIS_KLEUREN, hexNaarHsv, hsvNaarHex, normaliseerHex, tinten } from '../../utils/color'

interface Props {
  value: string
  onChange: (hex: string) => void
  /** Naam voor schermlezers, bv. "Laagkleur". */
  label?: string
}

export function ColorPicker({ value, onChange, label = 'Kleur' }: Props) {
  const kleur = normaliseerHex(value) ?? '#3b82f6'
  const [open, setOpen] = useState(false)
  const [tekst, setTekst] = useState(kleur.toUpperCase())
  const [hsv, setHsv] = useState(() => hexNaarHsv(kleur))
  const vlak = useRef<HTMLDivElement>(null)

  // Van buiten gewijzigd (andere keuze, buddy): veld en vlak volgen.
  useEffect(() => {
    setTekst(kleur.toUpperCase())
    setHsv(prev => (hsvNaarHex(prev.h, prev.s, prev.v) === kleur ? prev : hexNaarHsv(kleur)))
  }, [kleur])

  const kies = (hex: string) => {
    const h = normaliseerHex(hex)
    if (h && h !== kleur) onChange(h)
  }

  const bevestigTekst = () => {
    const h = normaliseerHex(tekst)
    if (h) kies(h); else setTekst(kleur.toUpperCase())
  }

  const vlakKeuze = (e: React.PointerEvent) => {
    const r = vlak.current?.getBoundingClientRect()
    if (!r) return
    const s = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))
    const v = Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height))
    const next = { h: hsv.h, s, v }
    setHsv(next)
    kies(hsvNaarHex(next.h, next.s, next.v))
  }

  return (
    <div className="space-y-2" data-colorpicker>
      <div className="flex items-center gap-3">
        <button
          type="button"
          aria-label={`${label} kiezen`}
          aria-expanded={open}
          onClick={() => setOpen(o => !o)}
          className="flex-shrink-0 rounded-full border-0 outline-none p-0"
          style={{ width: 44, height: 44, background: kleur, boxShadow: '0 0 0 3px var(--detect-window-surface, #fff), 0 0 0 4px var(--detect-window-border)' }}
        />
        <input
          type="text"
          inputMode="text"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={7}
          aria-label={`${label} als kleurcode`}
          className="detect-form-field flex-1 min-w-0 font-mono"
          style={{ minHeight: 44 }}
          value={tekst}
          onChange={e => {
            setTekst(e.target.value)
            const h = /^#?[0-9a-fA-F]{6}$/.test(e.target.value.trim()) ? normaliseerHex(e.target.value) : null
            if (h) kies(h)
          }}
          onBlur={bevestigTekst}
          onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
        />
      </div>

      {open && (
        <div className="rounded-xl p-3 space-y-3 shadow-lg" style={{ background: 'var(--detect-window-surface, #fff)', border: '1px solid var(--detect-window-border)' }} data-colorpicker-venster>
          {/* Vaste kleuren */}
          <div className="grid grid-cols-8 gap-1" aria-label="Vaste kleuren">
            {BASIS_KLEUREN.map(c => (
              <button key={c} type="button" aria-label={`Kleur ${c}`} aria-pressed={c === kleur} onClick={() => kies(c)}
                className="flex items-center justify-center border-0 outline-none bg-transparent p-0" style={{ minHeight: 44 }}>
                <span className="block rounded-full" style={{ width: 32, height: 32, background: c, boxShadow: c === kleur ? '0 0 0 2px var(--detect-window-surface, #fff), 0 0 0 4px var(--detect-window-text, #111)' : undefined }} />
              </button>
            ))}
          </div>

          {/* Lichte en donkere tinten per kleur */}
          <div className="grid grid-cols-8 gap-1 overflow-hidden" aria-label="Tinten">
            {[0, 1, 2, 4, 5, 6].map(rij => BASIS_KLEUREN.map(c => {
              const t = tinten(c)[rij]
              return (
                <button key={`${c}-${rij}`} type="button" aria-label={`Tint ${t}`} onClick={() => kies(t)}
                  className="border-0 outline-none p-0 rounded"
                  style={{ height: 26, background: t, boxShadow: t === kleur ? 'inset 0 0 0 2px var(--detect-window-text, #111)' : undefined }} />
              )
            }))}
          </div>

          {/* Kleurvlak en regenboog */}
          <div
            ref={vlak}
            role="slider"
            aria-label="Verzadiging en helderheid"
            aria-valuetext={kleur.toUpperCase()}
            tabIndex={0}
            className="relative w-full rounded-lg touch-none select-none"
            style={{ height: 150, background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hsvNaarHex(hsv.h, 1, 1)})` }}
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); vlakKeuze(e) }}
            onPointerMove={e => { if (e.buttons) vlakKeuze(e) }}
          >
            <span aria-hidden className="absolute rounded-full pointer-events-none"
              style={{ width: 22, height: 22, left: `calc(${hsv.s * 100}% - 11px)`, top: `calc(${(1 - hsv.v) * 100}% - 11px)`, border: '3px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,.4)', background: kleur }} />
          </div>
          <input
            type="range" min={0} max={359} step={1} value={Math.round(hsv.h)}
            aria-label="Kleurtoon"
            className="detect-hue-slider w-full"
            onChange={e => {
              const next = { ...hsv, h: Number(e.target.value), s: hsv.s || 1, v: hsv.v || 1 }
              setHsv(next)
              kies(hsvNaarHex(next.h, next.s, next.v))
            }}
          />
          <button type="button" className="detect-window-secondary-button w-full" style={{ minHeight: 44 }} onClick={() => setOpen(false)}>Klaar</button>
        </div>
      )}
    </div>
  )
}
