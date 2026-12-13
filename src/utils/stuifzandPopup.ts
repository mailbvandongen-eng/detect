/**
 * Stuifzandlagen uit de Steentijdatlas (https://bobvindt.nl/steentijdatlas/).
 * Pure hulpfuncties: categorieën, kleuren (gelijk aan de atlas) en de popuptekst.
 */
export const ATLAS_DATA_URL = 'https://mailbvandongen-eng.github.io/steentijdatlas/data/'
export const ATLAS_GEBIED_URL = 'https://bobvindt.nl/steentijdatlas/#gebied-'

export interface StuifzandCategorie {
  id: 'cat1' | 'cat2' | 'cat3'
  laag: string
  naam: string
  kleur: string
}

export const STUIFZAND_CATEGORIEEN: StuifzandCategorie[] = [
  { id: 'cat1', laag: 'Stuifzand actief', naam: 'Actief stuifzand', kleur: '#c99a3b' },
  { id: 'cat2', laag: 'Stuifzand gefixeerd', naam: 'Gefixeerd of beboste stuifzand', kleur: '#7f8a4a' },
  { id: 'cat3', laag: 'Stuifzandrelict', naam: 'Stuifzandrelict (verdwenen stuifzand)', kleur: '#a07a6a' },
]
export const STUIFZAND_1900_LAAG = 'Stuifzand rond 1900'
export const STUIFZAND_1900_KLEUR = '#d9822b'

export const BEWIJSSTATUS: Record<string, string> = {
  A: 'Bevestigde vondst',
  B: 'Archeologische verwachting',
  C: 'Landschappelijke context',
  O: 'Onvoldoende onderbouwd',
}

export const STUIFZAND_BRONNEN = 'Bron: Steentijdatlas · habitattypenkaart BIJ12, BRO GMK, TOP10NL, HGN 1900 (WUR, CC BY 4.0)'

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
const ha = (v: unknown) => Math.round(Number(v)).toLocaleString('nl-NL')

export function stuifzandCategorie(id: string): StuifzandCategorie | undefined {
  return STUIFZAND_CATEGORIEEN.find(c => c.id === id)
}

export function stuifzandGebiedUrl(id: string): string {
  return `${ATLAS_GEBIED_URL}${encodeURIComponent(id)}`
}

export function formatStuifzandPopup(p: Record<string, unknown>): string {
  const cat = stuifzandCategorie(String(p.szCat ?? ''))
  let html = `<strong>${esc(p.szNaam || 'Stuifzand')}</strong>`
  if (cat) html += `<br/><span class="text-sm font-semibold" style="color:${cat.kleur}">${esc(cat.naam)}</span>`
  const plaats = [p.szGemeente, p.szProvincie].filter(Boolean).map(esc).join(', ')
  if (plaats) html += `<br/><span class="text-sm text-gray-600">${plaats}</span>`
  if (Number(p.szHa) > 0) html += `<br/><span class="text-sm text-gray-700"><strong>Oppervlakte:</strong> ca. ${ha(p.szHa)} ha</span>`
  if (Number(p.sz1900Ha) > 0) html += `<br/><span class="text-sm text-gray-700"><strong>Rond 1900:</strong> ca. ${ha(p.sz1900Ha)} ha kaal stuifzand</span>`
  const status = String(p.szStatus ?? '')
  if (BEWIJSSTATUS[status]) html += `<br/><span class="text-sm text-gray-700"><strong>Bewijsstatus:</strong> ${esc(status)} · ${esc(BEWIJSSTATUS[status])}</span>`
  if (p.szId) html += `<br/><a href="${esc(stuifzandGebiedUrl(String(p.szId)))}" target="_blank" rel="noopener noreferrer" class="text-sm text-blue-600 underline">Open in Steentijdatlas</a>`
  html += `<div class="text-xs text-gray-500 mt-2">${esc(STUIFZAND_BRONNEN)}</div>`
  return html
}

export function formatStuifzand1900Popup(p: Record<string, unknown>): string {
  let html = `<strong>Stuifzand rond 1900</strong>`
  html += `<br/><span class="text-sm font-semibold" style="color:${STUIFZAND_1900_KLEUR}">Kaal stuifzand volgens HGN 1900</span>`
  if (Number(p.ha) > 0) html += `<br/><span class="text-sm text-gray-700"><strong>Oppervlakte:</strong> ca. ${ha(p.ha)} ha</span>`
  html += `<div class="text-xs text-gray-500 mt-2">Bron: Steentijdatlas · HGN 1900, Wageningen Environmental Research (CC BY 4.0, bewerkt)</div>`
  return html
}
