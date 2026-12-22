/**
 * Vertalen naar het Nederlands (Bob, 22-12-2026), eerst voor Noorse teksten in pop-ups.
 * Via MyMemory (gratis, zonder sleutel, CORS open; ongeveer 5.000 tekens per dag per toestel).
 * Lukt dat niet, dan opent Google Translate met dezelfde tekst. Er gaan geen persoonsgegevens mee.
 */

const API = 'https://api.mymemory.translated.net/get'
const MAX = 450 // MyMemory neemt maximaal ~500 tekens per vraag

/** Knipt tekst in stukken van hoogstens `max` tekens, bij voorkeur op zinsgrenzen. */
export function inStukken(tekst: string, max = MAX): string[] {
  const zinnen = tekst.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+/)
  const stukken: string[] = []
  let huidig = ''
  for (const zin of zinnen) {
    if (zin.length > max) {
      if (huidig) { stukken.push(huidig); huidig = '' }
      for (let i = 0; i < zin.length; i += max) stukken.push(zin.slice(i, i + max))
      continue
    }
    if ((huidig ? huidig.length + 1 : 0) + zin.length > max) { stukken.push(huidig); huidig = zin }
    else huidig = huidig ? `${huidig} ${zin}` : zin
  }
  if (huidig) stukken.push(huidig)
  return stukken
}

export function googleVertaalUrl(tekst: string, van = 'no'): string {
  return `https://translate.google.com/?sl=${van}&tl=nl&op=translate&text=${encodeURIComponent(tekst.slice(0, 4000))}`
}

const cache = new Map<string, string>()

/** Vertaalt tekst naar het Nederlands; gooit een fout als de dienst niet wil (dan Google als uitwijk). */
export async function vertaalNaarNl(tekst: string, van = 'no', doFetch: typeof fetch = fetch): Promise<string> {
  const sleutel = `${van}|${tekst}`
  const bekend = cache.get(sleutel)
  if (bekend) return bekend
  const uit: string[] = []
  for (const stuk of inStukken(tekst)) {
    const r = await doFetch(`${API}?q=${encodeURIComponent(stuk)}&langpair=${van}|nl`)
    if (!r.ok) throw new Error(`Vertalen lukte niet (${r.status})`)
    const d = await r.json()
    const t = d?.responseData?.translatedText
    if (d?.quotaFinished || typeof t !== 'string' || !t || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(t)) throw new Error('Vertaallimiet bereikt')
    uit.push(t)
  }
  const resultaat = uit.join(' ')
  cache.set(sleutel, resultaat)
  return resultaat
}

/** HTML voor de vertaalknop (een link; de pop-up vangt de tik af en vertaalt ter plekke). */
export function vertaalKnopHtml(tekst: string, van = 'no'): string {
  return `<div class="mt-2"><a href="${googleVertaalUrl(tekst, van).replace(/"/g, '&quot;')}" target="_blank" rel="noopener noreferrer" data-vertaal="${van}" class="text-sm text-blue-600 underline">Vertaal naar Nederlands</a></div>`
}

/**
 * Afhandeling van een tik op een vertaalknop in een pop-up: alle [data-vertaalbaar] in hetzelfde
 * blok ([data-vertaal-blok], anders de hele pop-up) worden vertaald; nog een tik toont het origineel.
 */
export async function vertaalKlik(knop: HTMLAnchorElement, pop: HTMLElement): Promise<void> {
  const blok = (knop.closest('[data-vertaal-blok]') as HTMLElement | null) ?? pop
  const delen = [...blok.querySelectorAll<HTMLElement>('[data-vertaalbaar]')]
  if (!delen.length) return
  if (knop.dataset.toont === 'nl') {
    for (const el of delen) if (el.dataset.origineel !== undefined) el.textContent = el.dataset.origineel
    knop.dataset.toont = ''; knop.textContent = 'Vertaal naar Nederlands'
    return
  }
  const oud = knop.textContent
  knop.textContent = 'Bezig met vertalen…'
  try {
    for (const el of delen) {
      if (el.dataset.origineel === undefined) el.dataset.origineel = el.textContent || ''
      el.textContent = await vertaalNaarNl(el.dataset.origineel, knop.dataset.vertaal || 'no')
    }
    knop.dataset.toont = 'nl'; knop.textContent = 'Toon de originele tekst'
  } catch {
    knop.textContent = oud
    window.open(knop.href, '_blank', 'noopener')
  }
}
