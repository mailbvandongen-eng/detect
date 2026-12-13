/**
 * Vaste ARCHIS-vondstenlagen (heel Nederland). De gegevens staan als gzip-bestand
 * in public/data/archis/ (gemaakt met scripts/build-archis-vaste-lagen.mjs) en worden
 * pas opgehaald als de laag voor het eerst aangaat. Daarna staan ze, nog steeds
 * gecomprimeerd, in IndexedDB: de volgende keer is er geen download meer nodig.
 */
import { version } from '../../package.json'
import catalogus from './vasteLagenCatalogus.json'
import { isDetectDataset, EMPTY_FILTER, type DetectDatasetFile, type DatasetFilter } from './detectDataset'
import { loadRawData, saveRawData } from './datasetDb'

export interface VasteLaagInfo {
  id: string
  naam: string
  kort: string
  uitleg: string
  kleur: string
  bestand: string
  bestandsnaam: string
  plekken: number
  vondsten: number
  rev: string
  bron?: string
  bronUrl?: string
  licentie?: string
  mb: number
}

export const VASTE_LAGEN: VasteLaagInfo[] = catalogus as VasteLaagInfo[]

export function vasteLaagInfo(id: string): VasteLaagInfo | undefined {
  return VASTE_LAGEN.find(l => l.id === id)
}

export interface VasteLaagStaat { zichtbaar: boolean; filter: DatasetFilter; kleur?: string }

/** Beginstand van de vaste lagen, met bewaarde keuzes (aan/uit, filter) erover. */
export function vasteMetas(bewaard: Record<string, Partial<VasteLaagStaat>> | undefined) {
  return VASTE_LAGEN.map(l => {
    const staat = bewaard?.[l.id]
    return {
      id: l.id, naam: l.naam, bron: l.bron, bronUrl: l.bronUrl, licentie: l.licentie,
      kleur: staat?.kleur || l.kleur, zichtbaar: !!staat?.zichtbaar,
      filter: { ...EMPTY_FILTER, ...(staat?.filter || {}) },
      plekken: l.plekken, vondsten: l.vondsten, bestandsnaam: l.bestandsnaam, toegevoegd: '', vast: true as const,
    }
  })
}

const isGzip = (b: Uint8Array) => b.length > 2 && b[0] === 0x1f && b[1] === 0x8b

/** Pakt gzip uit (of leest gewone JSON als de server al uitgepakt heeft). */
export async function parseVasteLaag(bytes: ArrayBuffer): Promise<DetectDatasetFile> {
  const view = new Uint8Array(bytes)
  let data: unknown
  if (isGzip(view)) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Deze browser kan het gecomprimeerde bestand niet uitpakken. Werk iOS of de browser bij.')
    // Rechtstreeks van stroom naar JSON: er staat nooit een tweede kopie van de tekst in het geheugen.
    data = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
  } else {
    data = JSON.parse(new TextDecoder().decode(view))
  }
  if (!isDetectDataset(data)) throw new Error('Het bestand van deze laag is beschadigd.')
  return data
}

interface Bewaard { rev: string; bytes: ArrayBuffer }

/**
 * Haalt een vaste laag op: eerst de bewaarde kopie op dit toestel (als hij bij de
 * huidige versie hoort), anders van de site. Lukt de site niet, dan de oude kopie.
 */
export async function loadVasteLaag(info: VasteLaagInfo): Promise<DetectDatasetFile> {
  const sleutel = `${info.id}`
  let oud: Bewaard | undefined
  try { oud = (await loadRawData(sleutel)) as Bewaard | undefined } catch { oud = undefined }
  if (oud && oud.rev === info.rev) {
    try { return await parseVasteLaag(oud.bytes) } catch { /* kapotte kopie: opnieuw ophalen */ }
  }
  try {
    const response = await fetch(`./data/archis/${info.bestand}?v=${version}`)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const bytes = await response.arrayBuffer()
    const data = await parseVasteLaag(bytes)
    // Bewaren is een extraatje: lukt het niet (vol, privémodus), dan werkt de laag gewoon.
    try { await saveRawData(sleutel, { rev: info.rev, bytes } satisfies Bewaard) } catch { /* geen ruimte */ }
    return data
  } catch (error) {
    if (oud) return await parseVasteLaag(oud.bytes)
    throw new Error(`${info.naam} kon niet worden geladen (${error instanceof Error ? error.message : 'onbekende fout'}). Probeer het later opnieuw.`)
  }
}
