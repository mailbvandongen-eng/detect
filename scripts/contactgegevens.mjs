/**
 * Haalt contactgegevens uit vrije ARCHIS-teksten voordat ze openbaar in Detect komen (24-12-2026):
 * telefoonnummers, mailadressen, adressen met postcode en namen achter "vinder:" of "melder:".
 * De ruwe ARCHIS-bestanden op de server blijven zoals ze zijn.
 */
const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
// "tel. 0299-123456", "(0321) 12 34 56", "06 12345678"
const TEL_LABEL = /\b(?:tel(?:efoon)?(?:nummer|nr)?|mob(?:iel)?|fax)\b\.?\s*[:.]?\s*\(?0\d{1,3}\)?[\d\s\-/]{5,12}\d/gi
const TEL = /(?<![\d.,/-])\(?0\d{1,3}\)?[- ]?\d{6,8}(?!\d)/g
const ADRES = /(?:[A-Z][\w.'’-]+\s+){1,3}\d{1,4}\s?[a-zA-Z]?,?\s+[1-9]\d{3}\s?[A-Z]{2}(?![A-Z])/g
const NAAM = "(?:(?:[A-Z]\\.)*[A-Z][\\w'’-]*\\.?|(?:dhr|mevr|hr|drs|dr|ing|ir)\\.?|van|de|der|den|vd|v\\.d\\.|v\\.|en|ter|ten)"
const VINDER = new RegExp(`\\b((?:[Aa]mateur)?(?:[Vv]inders?|VINDERS?|[Mm]elders?|MELDERS?)(?:\\s*/\\s*(?:[Vv]inders?|VINDERS?|[Mm]elders?|MELDERS?))?)\\s*:\\s*${NAAM}(?:[ ,]*${NAAM}(?![a-z])){0,8}`, 'g')

export function zonderContactgegevens(tekst) {
  if (!tekst) return tekst
  const uit = tekst
    .replace(MAIL, '[weggelaten]')
    .replace(ADRES, '[adres weggelaten]')
    .replace(TEL_LABEL, '[tel. weggelaten]')
    .replace(TEL, m => (m.replace(/\D/g, '').length === 10 ? '[tel. weggelaten]' : m))
    .replace(VINDER, '$1: [naam weggelaten]')
  return uit === tekst ? tekst : uit.replace(/ {2,}/g, ' ').trim()
}

/** Schoont omschrijvingen en toelichtingen van een vondstenlaag; geeft het aantal aangepaste teksten. */
export function schoonDataset(data) {
  let n = 0
  const doe = t => { const u = zonderContactgegevens(t); if (u !== t) n++; return u }
  data.plekken.beschrijving = data.plekken.beschrijving.map(doe)
  data.vondsten.t = data.vondsten.t.map(doe)
  return n
}
