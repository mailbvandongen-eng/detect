/**
 * Proef Hulshorst (Bob, 21-12-2026): bij steentijdvindplaatsen van ARCHIS de literatuur, documentatie
 * en open rapporten (DANS) in de buurt. Gemaakt met /root/server/tools/hulshorst-*.py.
 * In de 21 rapporten rond Hulshorst staan geen foto's van steentijdvondsten; daarom alleen verwijzingen.
 */
import data from './rapportenHulshorst.json'

interface Rapport { t: string; j: string; doi: string; l: string; pdf: string }
interface Plek { lit: string[]; doc: string[]; r: [number, number][] }
const RAPPORTEN = data.rapporten as Rapport[]
const PLEKKEN = data.plekken as unknown as Record<string, Plek>

function esc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;')
}

const afstand = (m: number) => (m < 50 ? 'op deze plek' : m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`)

/** Extra blok voor de pop-up van een ARCHIS-vindplaats, of '' als er niets bekend is. */
export function rapportenBijPlekHtml(waarneming: number | string | undefined): string {
  if (waarneming === undefined) return ''
  const p = PLEKKEN[String(waarneming)]
  if (!p) return ''
  const kop = (t: string) => `<div class="mt-2 text-xs text-gray-500">${t}</div>`
  const delen: string[] = []
  if (p.lit.length) delen.push(kop('Literatuur') + p.lit.map(l => `<div class="text-sm text-gray-700">${esc(l)}</div>`).join(''))
  if (p.doc.length) delen.push(kop('Documentatie') + p.doc.map(d => `<div class="text-sm text-gray-700">${esc(d)}</div>`).join(''))
  if (p.r.length) {
    delen.push(kop(`Rapporten in de buurt (${p.r.length})`) + p.r.map(([i, m]) => {
      const r = RAPPORTEN[i]
      if (!r) return ''
      const pdf = r.pdf ? ` · <a href="${esc(r.pdf)}" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline">pdf</a>` : ''
      return `<div class="text-sm mt-1"><a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline">${esc(r.t)}</a><br/><span class="text-xs text-gray-500">${esc([r.j, afstand(m)].filter(Boolean).join(' · '))}</span>${pdf}</div>`
    }).join(''))
  }
  return delen.join('')
}
