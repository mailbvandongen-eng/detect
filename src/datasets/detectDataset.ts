/**
 * Grote puntenlagen met filters ("detectDataset", bijv. ARCHIS-vondsten per provincie).
 *
 * Het bestand is kolomsgewijs opgebouwd met opzoeklijsten, zodat tienduizenden
 * vondsten klein blijven. Dit bestand bevat alleen pure logica (inlezen, filteren,
 * tellen, popuptekst) zodat het los te testen is.
 */

export interface DatasetPeriode {
  code: string
  naam: string
  van: number | null
  tot: number | null
  hoofd: string | null
}

export interface DetectDatasetFile {
  detectDataset: 1
  naam: string
  bron?: string
  bronUrl?: string
  licentie?: string
  gemaakt?: string
  lijsten: {
    periode: DatasetPeriode[]
    voorwerp: string[]
    subsoort: string[]
    materiaal: string[]
    materiaalGroep?: string[]
  }
  plekken: {
    lon: number[]
    lat: number[]
    nk?: number[]
    nr?: (number | string)[]
    plaats?: string[]
    toponiem?: string[]
    beschrijving?: string[]
    dmin?: (number | null)[]
    dmax?: (number | null)[]
  }
  vondsten: {
    p: number[]
    pb: number[]
    pe: number[]
    v: number[]
    s: number[]
    m: number[]
    n: number[]
    d: (number | null)[]
    t: string[]
  }
}

export interface DatasetFilter {
  perioden: string[]
  voorwerpen: number[]
  subsoorten: number[]
  materialen: number[]
  tekst: string
}

export const EMPTY_FILTER: DatasetFilter = { perioden: [], voorwerpen: [], subsoorten: [], materialen: [], tekst: '' }

/** Hoofdperioden in tijdsvolgorde. "Middeleeuwen" zonder vroeg/laat telt voor beide. */
export const HOOFDPERIODEN = [
  'Paleolithicum', 'Mesolithicum', 'Neolithicum', 'Bronstijd', 'IJzertijd', 'Romeinse tijd',
  'Vroege middeleeuwen', 'Late middeleeuwen', 'Nieuwe tijd', 'Recent',
] as const
export const ONBEKENDE_PERIODE = 'Onbekend'

export function isDetectDataset(value: unknown): value is DetectDatasetFile {
  const v = value as DetectDatasetFile
  return !!v && v.detectDataset === 1 && !!v.lijsten && !!v.plekken && !!v.vondsten &&
    Array.isArray(v.plekken.lon) && Array.isArray(v.plekken.lat) && Array.isArray(v.vondsten.p) &&
    v.plekken.lon.length === v.plekken.lat.length
}

/** Controleert of de kolommen kloppen; geeft een foutmelding in gewone taal of null. */
export function validateDataset(data: DetectDatasetFile): string | null {
  const plekken = data.plekken.lon.length
  const vondsten = data.vondsten.p.length
  for (const key of ['pb', 'pe', 'v', 's', 'm', 'n', 't'] as const) {
    if (!Array.isArray(data.vondsten[key]) || data.vondsten[key].length !== vondsten) return `Het bestand is beschadigd (kolom ${key}).`
  }
  for (let i = 0; i < vondsten; i++) {
    const p = data.vondsten.p[i]
    if (!Number.isInteger(p) || p < 0 || p >= plekken) return 'Het bestand is beschadigd (onbekende vindplek).'
  }
  for (let i = 0; i < plekken; i++) {
    const lon = data.plekken.lon[i], lat = data.plekken.lat[i]
    if (!Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return 'Het bestand bevat een ongeldige coördinaat.'
  }
  return null
}

/** Voorbereide index: per vondst de hoofdperioden als bitmasker en de zoektekst. */
export interface DatasetIndex {
  periodMask: Uint16Array
  /** Zoektekst per vondst; pas gemaakt bij de eerste zoekopdracht (spaart geheugen bij grote lagen). */
  searchText?: string[]
  plekVondsten: number[][]
}

function hoofdIndexen(periode: DatasetPeriode | undefined): number[] {
  if (!periode?.hoofd) return []
  if (periode.hoofd === 'Middeleeuwen') return [HOOFDPERIODEN.indexOf('Vroege middeleeuwen'), HOOFDPERIODEN.indexOf('Late middeleeuwen')]
  const i = HOOFDPERIODEN.indexOf(periode.hoofd as typeof HOOFDPERIODEN[number])
  return i >= 0 ? [i] : []
}

export const ONBEKEND_BIT = 1 << HOOFDPERIODEN.length

export function buildIndex(data: DetectDatasetFile): DatasetIndex {
  const { vondsten, lijsten, plekken } = data
  const n = vondsten.p.length
  const periodMask = new Uint16Array(n)
  const plekVondsten: number[][] = Array.from({ length: plekken.lon.length }, () => [])
  for (let i = 0; i < n; i++) {
    const begin = hoofdIndexen(lijsten.periode[vondsten.pb[i]])
    const eind = hoofdIndexen(lijsten.periode[vondsten.pe[i]])
    const all = [...begin, ...eind]
    if (all.length === 0) {
      periodMask[i] = ONBEKEND_BIT
    } else {
      const lo = Math.min(...all), hi = Math.max(...all)
      let mask = 0
      for (let k = lo; k <= hi; k++) mask |= 1 << k
      periodMask[i] = mask
    }
    const p = vondsten.p[i]
    plekVondsten[p].push(i)
  }
  return { periodMask, plekVondsten }
}

function ensureSearchText(data: DetectDatasetFile, index: DatasetIndex): string[] {
  if (index.searchText) return index.searchText
  const { vondsten, lijsten, plekken } = data
  const n = vondsten.p.length
  const searchText: string[] = new Array(n)
  for (let i = 0; i < n; i++) {
    const p = vondsten.p[i]
    searchText[i] = [
      lijsten.voorwerp[vondsten.v[i]] ?? '', lijsten.subsoort[vondsten.s[i]] ?? '',
      lijsten.materiaal[vondsten.m[i]] ?? '', vondsten.t[i] ?? '',
      plekken.plaats?.[p] ?? '', plekken.toponiem?.[p] ?? '',
    ].join(' ').toLowerCase()
  }
  index.searchText = searchText
  return searchText
}

function periodBits(perioden: string[]): number {
  let mask = 0
  for (const naam of perioden) {
    if (naam === ONBEKENDE_PERIODE) mask |= ONBEKEND_BIT
    const i = HOOFDPERIODEN.indexOf(naam as typeof HOOFDPERIODEN[number])
    if (i >= 0) mask |= 1 << i
  }
  return mask
}

export function isFilterActive(filter: DatasetFilter): boolean {
  return filter.perioden.length > 0 || filter.voorwerpen.length > 0 || filter.subsoorten.length > 0 ||
    filter.materialen.length > 0 || filter.tekst.trim().length >= 2
}

export interface FilterResult {
  /** Per vondst: voldoet aan het hele filter. */
  match: Uint8Array
  matchCount: number
  /** Plekken met minstens één passende vondst. */
  plekken: number[]
  /** Tellingen per keuze, rekening houdend met de andere filters (zoals in een webwinkel). */
  telPeriode: Map<string, number>
  telVoorwerp: Map<number, number>
  telSubsoort: Map<number, number>
  telMateriaal: Map<number, number>
}

export function applyFilter(data: DetectDatasetFile, index: DatasetIndex, filter: DatasetFilter): FilterResult {
  const { vondsten } = data
  const n = vondsten.p.length
  const pMask = periodBits(filter.perioden)
  const vSet = new Set(filter.voorwerpen), sSet = new Set(filter.subsoorten), mSet = new Set(filter.materialen)
  const woorden = filter.tekst.trim().length >= 2 ? filter.tekst.toLowerCase().split(/\s+/).filter(Boolean) : []
  const zoektekst = woorden.length > 0 ? ensureSearchText(data, index) : null
  const match = new Uint8Array(n)
  let matchCount = 0
  const telPeriode = new Map<string, number>(), telVoorwerp = new Map<number, number>()
  const telSubsoort = new Map<number, number>(), telMateriaal = new Map<number, number>()
  const plekSet = new Uint8Array(data.plekken.lon.length)
  const add = <K,>(map: Map<K, number>, key: K, count: number) => map.set(key, (map.get(key) || 0) + count)

  for (let i = 0; i < n; i++) {
    const mask = index.periodMask[i]
    const okP = pMask === 0 || (mask & pMask) !== 0
    const okV = (vSet.size === 0 && sSet.size === 0) || vSet.has(vondsten.v[i]) || sSet.has(vondsten.s[i])
    const okM = mSet.size === 0 || mSet.has(vondsten.m[i])
    const okT = woorden.length === 0 || woorden.every(w => zoektekst![i].includes(w))
    const aantal = 1
    if (okV && okM && okT) {
      for (let k = 0; k <= HOOFDPERIODEN.length; k++) {
        if (mask & (1 << k)) add(telPeriode, k === HOOFDPERIODEN.length ? ONBEKENDE_PERIODE : HOOFDPERIODEN[k], aantal)
      }
    }
    if (okP && okM && okT) {
      if (vondsten.v[i] >= 0) add(telVoorwerp, vondsten.v[i], aantal)
      if (vondsten.s[i] >= 0) add(telSubsoort, vondsten.s[i], aantal)
    }
    if (okP && okV && okT && vondsten.m[i] >= 0) add(telMateriaal, vondsten.m[i], aantal)
    if (okP && okV && okM && okT) {
      match[i] = 1
      matchCount++
      plekSet[vondsten.p[i]] = 1
    }
  }
  const plekken: number[] = []
  for (let p = 0; p < plekSet.length; p++) if (plekSet[p]) plekken.push(p)
  return { match, matchCount, plekken, telPeriode, telVoorwerp, telSubsoort, telMateriaal }
}

/** Snelkeuzes; alleen getoond als het bestand de bijbehorende waarden echt bevat. */
export interface DatasetPreset {
  id: string
  label: string
  filter: Partial<DatasetFilter>
}

export function buildPresets(data: DetectDatasetFile): DatasetPreset[] {
  const { voorwerp, subsoort, materiaal } = data.lijsten
  const idx = (list: string[], test: (label: string) => boolean) => list.map((label, i) => test(label) ? i : -1).filter(i => i >= 0)
  const munt = idx(voorwerp, l => /^munt$/i.test(l))
  const fibula = idx(voorwerp, l => /fibula/i.test(l))
  const goud = idx(materiaal, l => /^goud$/i.test(l))
  const zilver = idx(materiaal, l => /^zilver$/i.test(l))
  const tremissis = idx(subsoort, l => /tremissis/i.test(l))
  const metaalGroep = data.lijsten.materiaalGroep || []
  const metaal = materiaal.map((_, i) => metaalGroep[i] === 'Metaal' ? i : -1).filter(i => i >= 0)
  const presets: DatasetPreset[] = []
  if (munt.length) presets.push({ id: 'munten', label: 'Munten', filter: { voorwerpen: munt, subsoorten: [], materialen: [] } })
  if (munt.length && goud.length) presets.push({ id: 'gouden-munten', label: 'Gouden munten', filter: { voorwerpen: munt, subsoorten: [], materialen: goud } })
  if (tremissis.length) presets.push({ id: 'tremissen', label: 'Tremissen', filter: { voorwerpen: [], subsoorten: tremissis, materialen: [] } })
  if (fibula.length) presets.push({ id: 'fibulae', label: 'Fibulae', filter: { voorwerpen: fibula, subsoorten: [], materialen: [] } })
  if (goud.length) presets.push({ id: 'goud', label: 'Goud', filter: { voorwerpen: [], subsoorten: [], materialen: goud } })
  if (zilver.length) presets.push({ id: 'zilver', label: 'Zilver', filter: { voorwerpen: [], subsoorten: [], materialen: zilver } })
  if (metaal.length) presets.push({ id: 'metaal', label: 'Alle metaal', filter: { voorwerpen: [], subsoorten: [], materialen: metaal } })
  return presets
}

export function presetIsActive(preset: DatasetPreset, filter: DatasetFilter): boolean {
  const same = (a: number[] = [], b: number[]) => a.length === b.length && a.every(x => b.includes(x))
  return same(preset.filter.voorwerpen, filter.voorwerpen) && same(preset.filter.subsoorten, filter.subsoorten) &&
    same(preset.filter.materialen, filter.materialen)
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;')
}

function periodeTekst(data: DetectDatasetFile, i: number): string {
  const b = data.lijsten.periode[data.vondsten.pb[i]]
  const e = data.lijsten.periode[data.vondsten.pe[i]]
  if (!b && !e) return 'periode onbekend'
  if (!b || !e || b.code === e.code) return (b || e)!.naam
  return `${b.naam} – ${e.naam}`
}

/** Vanaf dit getal betekent een ARCHIS-aantal 'veel, aantal onbekend'. */
export const VEEL = 9999

export function vondstRegel(data: DetectDatasetFile, i: number): { titel: string; detail: string } {
  const { voorwerp, subsoort, materiaal } = data.lijsten
  const v = data.vondsten
  const delen = [voorwerp[v.v[i]], subsoort[v.s[i]]].filter(Boolean)
  // 9999 en 99999 zijn in ARCHIS geen aantallen maar 'veel, aantal onbekend' (het veld was verplicht).
  const naam = delen.join(' · ') || materiaal[v.m[i]] || 'Vondst'
  const titel = v.n[i] >= VEEL ? `${naam} · veel, aantal onbekend` : `${v.n[i] > 1 ? `${v.n[i]}× ` : ''}${naam}`
  const detail = [materiaal[v.m[i]] && delen.length ? materiaal[v.m[i]] : '', periodeTekst(data, i), v.d[i] ? `${v.d[i]} cm diep` : '']
    .filter(Boolean).join(' · ')
  return { titel, detail }
}

export function plekTitel(data: DetectDatasetFile, p: number): string {
  const { plaats, toponiem } = data.plekken
  const top = (toponiem?.[p] || '').trim()
  const pl = (plaats?.[p] || '').trim()
  const nice = (s: string) => s === s.toUpperCase() && /[A-Z]/.test(s) ? s.charAt(0) + s.slice(1).toLowerCase() : s
  return [nice(top), pl].filter(Boolean).join(', ') || 'Vindplek'
}

const MAX_REGELS = 40

/** HTML voor de popup van één vindplek. Passende vondsten eerst. */
export function plekPopupHtml(data: DetectDatasetFile, index: DatasetIndex, p: number, match: Uint8Array | null, color: string, opties: { vertaalbaar?: boolean } = {}): string {
  const alle = index.plekVondsten[p] || []
  const passend = match ? alle.filter(i => match[i]) : alle
  const overig = match ? alle.filter(i => !match[i]) : []
  const regel = (i: number) => {
    const r = vondstRegel(data, i)
    const t = (data.vondsten.t[i] || '').trim()
    return `<div class="text-sm mt-1"><strong>${esc(r.titel)}</strong><br/><span class="text-gray-600">${esc(r.detail)}</span>${t ? `<br/><span class="text-gray-500">${esc(t)}</span>` : ''}</div>`
  }
  const lijst = (items: number[]) => `<div>${items.slice(0, MAX_REGELS).map(regel).join('')}${items.length > MAX_REGELS ? `<div class="text-xs text-gray-500 mt-1">en nog ${items.length - MAX_REGELS}</div>` : ''}</div>`
  const nk = data.plekken.nk?.[p]
  const nr = data.plekken.nr?.[p]
  const dmin = data.plekken.dmin?.[p], dmax = data.plekken.dmax?.[p]
  const diepte = dmin || dmax ? `${dmin && dmax && dmin !== dmax ? `${dmin}–${dmax}` : (dmax || dmin)} cm diep` : ''
  const beschrijving = (data.plekken.beschrijving?.[p] || '').trim()
  const kort = beschrijving.length > 400 ? `${beschrijving.slice(0, 400)}…` : beschrijving
  return [
    `<strong>${esc(data.naam)}</strong>`,
    `<br/><strong style="color:${esc(color)}">${esc(plekTitel(data, p))}</strong>`,
    `<br/><span class="text-xs text-gray-500">${[nr !== undefined ? `Waarneming ${esc(nr)}` : '', nk ? (nk >= 1000 ? 'plek op ±1 km' : nk >= 100 ? 'plek op ±100 m' : 'plek op ±10 m') : '', diepte].filter(Boolean).join(' · ')}</span>`,
    passend.length ? `<div class="mt-2"><span class="text-xs text-gray-500">${match ? `${passend.length} passend bij je filter` : `${passend.length} ${passend.length === 1 ? 'vondst' : 'vondsten'}`}</span>${lijst(passend)}</div>` : '',
    overig.length ? `<div class="mt-1"><span class="text-xs text-gray-500">Verder op deze plek (${overig.length})</span>${lijst(overig)}</div>` : '',
    kort ? `<div class="mt-1 text-sm text-gray-600"${opties.vertaalbaar ? ' data-vertaalbaar' : ''}>${esc(kort)}</div>` : '',
    data.bron ? `<div class="mt-2 text-xs text-gray-400">Bron: ${data.bronUrl ? `<a href="${esc(data.bronUrl)}" target="_blank" rel="noopener noreferrer" class="text-blue-600">${esc(data.bron)}</a>` : esc(data.bron)}</div>` : '',
  ].join('')
}

/** Korte regel voor het kaartje bij een tik: het meest sprekende passende voorwerp. */
export function plekSamenvatting(data: DetectDatasetFile, index: DatasetIndex, p: number, match: Uint8Array | null): { name: string; detail: string } {
  const alle = index.plekVondsten[p] || []
  const passend = match ? alle.filter(i => match[i]) : alle
  const first = passend[0] ?? alle[0]
  const extra = passend.length > 1 ? ` en ${passend.length - 1} ${passend.length === 2 ? 'andere vondst' : 'andere vondsten'}` : ''
  if (first === undefined) return { name: plekTitel(data, p), detail: '' }
  const r = vondstRegel(data, first)
  return { name: `${r.titel}${extra}`, detail: `${plekTitel(data, p)} · ${r.detail}` }
}
