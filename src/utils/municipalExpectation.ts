// Gemeentelijke archeologische verwachtingskaarten: elke gemeente gebruikt
// eigen woorden ("gematigde verwachting", "Zeer groot", "WA3"...). Hier gaat
// dat naar één vaste schaal, zodat alle gemeenten dezelfde kleuren krijgen.
// De oorspronkelijke omschrijving blijft altijd zichtbaar in de popup.

export type ExpectationClass = 'waarde' | 'hoog' | 'middelhoog' | 'laag' | 'geen' | 'overig'

export const EXPECTATION_CLASSES: Array<{ key: ExpectationClass; label: string; color: string }> = [
  { key: 'waarde', label: 'Bekende archeologische waarde', color: '#7c3aed' },
  { key: 'hoog', label: 'Hoge verwachting', color: '#dc2626' },
  { key: 'middelhoog', label: 'Middelhoge verwachting', color: '#f97316' },
  { key: 'laag', label: 'Lage verwachting', color: '#eab308' },
  { key: 'geen', label: 'Geen verwachting of verstoord', color: '#9ca3af' },
  { key: 'overig', label: 'Overig (zie omschrijving)', color: '#0ea5e9' },
]

export function classifyExpectation(raw: unknown): ExpectationClass {
  const t = String(raw ?? '').toLowerCase().trim()
  if (!t) return 'overig'

  if (/zonder (archeologische )?waarde|geen (archeologische )?verwachting|^geen$|geen vervolgonderzoek|geen onderzoeksgebied|verstoord/.test(t)) {
    return 'geen'
  }

  const levelOnly = /^(zeer )?(hoog|laag)$|^middelhoog$/.test(t)
  if (levelOnly || /verwachting/.test(t)) {
    if (/middel|gematigd/.test(t)) return 'middelhoog'
    if (/hoog|hoge/.test(t)) return 'hoog'
    if (/laag|lage/.test(t)) return 'laag'
  }

  if (/monument|waarde|vindplaats|kern|zeer groot/.test(t)) return 'waarde'
  return 'overig'
}

export function expectationClassInfo(key: string) {
  return EXPECTATION_CLASSES.find(item => item.key === key) ?? EXPECTATION_CLASSES[EXPECTATION_CLASSES.length - 1]
}

export interface MunicipalSourceInfo {
  id: string
  gemeente: string
  titel: string
  bron: string
  licentie: string
  url: string
  opgehaald: string
  bbox: [number, number, number, number]
  features: number
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/** Popup-tekst voor één vlak uit een gemeentelijke verwachtingskaart. */
export function formatMunicipalExpectationPopup(props: Record<string, unknown>, source?: MunicipalSourceInfo): string {
  const info = expectationClassInfo(String(props.k ?? ''))
  const gemeente = source?.gemeente ?? String(props.g ?? '')
  let html = `<strong>Verwachtingskaart ${escapeHtml(gemeente)}</strong>`
  html += `<br/><span class="text-sm font-semibold" style="color:${info.color}">${escapeHtml(info.label)}</span>`
  // "Hoog" of "lage verwachting" zegt hetzelfde als het kopje; alleen tonen als het meer zegt.
  const plainLevel = /^(hoog|hoge|middelhoog|middelhoge|middelmatige|gematigde|laag|lage|geen)( archeologische)?( verwachting)?$/i
  if (props.t && !plainLevel.test(String(props.t).trim())) html += `<div class="text-sm text-gray-700 mt-1">${escapeHtml(props.t)}</div>`
  if (props.x) html += `<div class="text-sm text-gray-600 mt-1">${escapeHtml(props.x)}</div>`
  if (props.r) html += `<div class="text-sm text-gray-700 mt-1"><strong>Regel:</strong> ${escapeHtml(props.r)}</div>`
  if (source) {
    html += `<div class="text-xs text-gray-500 mt-2">${escapeHtml(source.titel)} · ${escapeHtml(source.bron)} · ${escapeHtml(source.licentie)}</div>`
    if (/^https:\/\//.test(source.url)) {
      html += `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer" class="text-xs text-blue-600 underline">Bron bekijken</a>`
    }
  }
  return html
}
