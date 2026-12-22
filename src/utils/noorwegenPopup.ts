import { vertaalKnopHtml } from './vertaal'
/**
 * Pop-ups voor de Noorse lagen (22-12-2026). Pure functies, los te testen.
 * Riksantikvaren geeft GetFeatureInfo als text/plain (veld = 'waarde'), NGU als GML.
 */

function esc(v: unknown): string {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Leest text/plain-uitvoer van MapServer: één object per "Feature ...:"-blok. */
export function leesTekstFeatures(tekst: string): Record<string, string>[] {
  const uit: Record<string, string>[] = []
  let huidig: Record<string, string> | null = null
  for (const regel of tekst.split(/\r?\n/)) {
    if (/^\s*Feature\s+\S+:/.test(regel)) { huidig = {}; uit.push(huidig); continue }
    const m = regel.match(/^\s+(\w+) = '(.*)'\s*$/)
    if (m && huidig) huidig[m[1]] = m[2]
  }
  return uit
}

/** Korte Nederlandse uitleg bij de beschermingsstatus. */
const VERN: Record<string, string> = {
  'Automatisk fredet': 'automatisch beschermd (van vóór 1537)',
  'Vedtaksfredet': 'beschermd bij besluit',
  'Forskriftsfredet': 'beschermd bij voorschrift',
  'Listeført': 'op de lijst (waardevol)',
  'Uavklart': 'status onbekend',
  'Ikke fredet': 'niet beschermd',
  'Fjernet': 'verwijderd',
}

/** HTML voor kulturminner (Riksantikvaren). */
export function kulturminnerHtml(features: Record<string, string>[]): string | null {
  const gezien = new Set<string>()
  const delen: string[] = []
  for (const f of features) {
    const id = f.kulturminneid || f.lokalid
    if (!id || gezien.has(id)) continue
    gezien.add(id)
    const vern = f.vernetype ? `${f.vernetype}${VERN[f.vernetype] ? ` (${VERN[f.vernetype]})` : ''}` : ''
    const link = /^https:\/\//.test(f.linkkulturminnesok || '') ? f.linkkulturminnesok : ''
    let html = `<div class="mt-2 pt-2" style="border-top:1px solid #e5e7eb">`
    html += `<span class="text-sm font-semibold text-gray-800">${esc(f.navn || f.lokalitetsart || 'Kulturminne')}</span>`
    const sub = [f.lokalitetsart, f.lokaliteteskategori, f.kommune].filter(Boolean).map(esc).join(' · ')
    if (sub) html += `<br/><span class="text-xs text-gray-500">${sub}</span>`
    if (vern) html += `<br/><span class="text-xs text-gray-600">${esc(vern)}</span>`
    if (f.informasjon && f.informasjon !== 'Beskrivelse mangler') html += `<div class="text-sm text-gray-700 mt-1" data-vertaalbaar>${esc(f.informasjon.length > 400 ? f.informasjon.slice(0, 400) + '…' : f.informasjon)}</div>`
    if (link) html += `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer" class="text-sm text-blue-600 underline">Bekijk in Kulturminnesøk</a>`
    html += `</div>`
    delen.push(html)
    if (delen.length >= 5) break
  }
  if (!delen.length) return null
  const teksten = features.map(f => f.informasjon).filter(t => t && t !== 'Beskrivelse mangler').join(' ')
  const knop = teksten ? vertaalKnopHtml(teksten) : ''
  return `<div data-vertaal-blok><strong>Kulturminner (Noorwegen)</strong>${delen.join('')}${knop}<div class="mt-2 text-xs text-gray-500">Bron: Riksantikvaren (NLOD).</div></div>`
}

/** Grondsoorten van NGU, vertaald op het begin van de Noorse naam. */
const GROND: [RegExp, string][] = [
  [/^moreneb?materiale|^morene/i, 'Morene: zand, grind en stenen, door het landijs afgezet'],
  [/^hav- og fjordavsetning|^marin/i, 'Zee- en fjordafzetting: klei en slib uit de tijd dat het land lager lag'],
  [/^strandavsetning/i, 'Strandafzetting: zand en grind van oude kusten'],
  [/^breelvavsetning/i, 'Smeltwaterafzetting: zand en grind van rivieren uit het ijs'],
  [/^elve- og bekkeavsetning|^elveavsetning|^fluvial/i, 'Rivierafzetting: zand en grind langs rivieren en beken'],
  [/^innsjøavsetning|^bresjøavsetning/i, 'Meerafzetting: fijn materiaal uit (oude) meren'],
  [/^torv og myr|^myr|^torv/i, 'Veen en moeras'],
  [/^forvitringsmateriale/i, 'Verweerd gesteente: ter plaatse uit de rots ontstaan'],
  [/^skredmateriale|^steinsprang|^snøskred|^jord- og flomskred/i, 'Materiaal van lawines en hellingen'],
  [/^bart fjell|^fjell/i, 'Kale rots, hooguit een dun laagje grond'],
  [/^vindavsetning|^eolisk/i, 'Windafzetting: door de wind afgezet zand'],
  [/^fyllmasse|^antropogen/i, 'Door mensen opgebracht materiaal'],
]

export function grondsoortNL(noors: string): string | null {
  for (const [re, nl] of GROND) if (re.test(noors.trim())) return nl
  return null
}

/** Leest NGU-GML (losmassetype_tekst en _definisjon). */
export function leesLosmasser(gml: string): { tekst: string; definitie: string }[] {
  const uit: { tekst: string; definitie: string }[] = []
  const re = /<losmassetype_tekst>([^<]*)<\/losmassetype_tekst>(?:[\s\S]*?<losmassetype_definisjon>([^<]*)<\/losmassetype_definisjon>)?/g
  let m: RegExpExecArray | null
  while ((m = re.exec(gml))) uit.push({ tekst: m[1].trim(), definitie: (m[2] || '').trim() })
  return uit
}

export function losmasserHtml(items: { tekst: string; definitie: string }[]): string | null {
  const it = items.find(i => i.tekst)
  if (!it) return null
  const nl = grondsoortNL(it.tekst)
  let html = `<strong>Grondsoort (Noorwegen)</strong>`
  if (nl) html += `<br/><span class="text-sm font-semibold text-gray-800">${esc(nl)}</span>`
  html += `<br/><span class="text-xs text-gray-600">${esc(it.tekst)}</span>`
  html += `<div class="mt-2 text-xs text-gray-500">Bron: NGU, Løsmasser (NLOD).</div>`
  return html
}

/** Link naar Kulturminnesøk voor een Noors enkeltminne ("117916-1" → lokalitet 117916). */
export function kulturminnesokLink(nr: unknown): string {
  const lokalitet = String(nr ?? '').split('-')[0]
  if (!/^\d+$/.test(lokalitet)) return ''
  return `<div class="mt-2"><a href="https://kulturminnesok.no/ra/lokalitet/${lokalitet}" target="_blank" rel="noopener noreferrer" class="text-sm text-blue-600 underline">Bekijk in Kulturminnesøk</a></div>`
}
