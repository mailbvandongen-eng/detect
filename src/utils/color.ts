// Kleuren voor lagen: kleurcodes lezen en schrijven, tinten en het kleurvlak (HSV).

/** De 8 vaste laagkleuren (gelijk aan de eerdere keuze). */
export const BASIS_KLEUREN = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899']

/** Standaard dekking van vlakken: zoals het altijd was (25%). */
export const STANDAARD_VLAK_DEKKING = 0.25

/** '#abc', 'abc', '#AABBCC' -> '#aabbcc'; ongeldig -> null. */
export function normaliseerHex(invoer: string): string | null {
  const t = invoer.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{3}$/.test(t)) return '#' + [...t].map(c => c + c).join('')
  if (/^[0-9a-f]{6}$/.test(t)) return '#' + t
  return null
}

export function hexNaarRgb(hex: string): [number, number, number] {
  const h = normaliseerHex(hex) ?? '#000000'
  return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
}

export function rgbNaarHex(r: number, g: number, b: number): string {
  return '#' + [r, g, b].map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')
}

/** HSV (h 0-360, s en v 0-1) naar kleurcode. */
export function hsvNaarHex(h: number, s: number, v: number): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1))
  }
  return rgbNaarHex(f(5) * 255, f(3) * 255, f(1) * 255)
}

export function hexNaarHsv(hex: string): { h: number; s: number; v: number } {
  const [r, g, b] = hexNaarRgb(hex).map(x => x / 255)
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  let h = 0
  if (d) {
    if (max === r) h = 60 * (((g - b) / d) % 6)
    else if (max === g) h = 60 * ((b - r) / d + 2)
    else h = 60 * ((r - g) / d + 4)
  }
  if (h < 0) h += 360
  return { h, s: max ? d / max : 0, v: max }
}

/** Tinten van licht naar donker: mengen met wit, de kleur zelf, mengen met zwart. */
export function tinten(hex: string): string[] {
  const [r, g, b] = hexNaarRgb(hex)
  const meng = (t: number, doel: number) => rgbNaarHex(r + (doel - r) * t, g + (doel - g) * t, b + (doel - b) * t)
  return [meng(0.75, 255), meng(0.5, 255), meng(0.25, 255), normaliseerHex(hex)!, meng(0.25, 0), meng(0.45, 0), meng(0.65, 0)]
}

/** Kleur met dekking voor OpenLayers: '#rrggbb' + alfa (0-1) -> '#rrggbbaa'. */
export function metDekking(hex: string, dekking: number): string {
  const h = normaliseerHex(hex) ?? '#000000'
  const a = Math.round(Math.min(1, Math.max(0, dekking)) * 255).toString(16).padStart(2, '0')
  return h + a
}

/** Dekking van de vlakken van een laag (ontbreekt = zoals het altijd was). */
export function vlakDekking(waarde: unknown): number {
  return typeof waarde === 'number' && Number.isFinite(waarde) ? Math.min(1, Math.max(0, waarde)) : STANDAARD_VLAK_DEKKING
}
