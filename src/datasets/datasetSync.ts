/**
 * Beslist hoe vondstenlagen op dit toestel gelijk lopen met de cloud (sharedDatasets).
 * Puur (geen Firestore), zodat het los te testen is.
 *
 * - Eigen laag zonder cloudkopie → uploaden (alleen voor je eigen account), of koppelen
 *   aan een bestaande cloudkopie met dezelfde inhoud (zelfde bestand op twee toestellen).
 * - Cloudkopie die hier ontbreekt → ophalen (eigen laag van een ander toestel, of gedeeld met jou).
 * - Ontvangen laag met nieuwe versie → opnieuw ophalen.
 * - Laag die in de cloud verdwenen is (verwijderd op een ander toestel, of niet meer gedeeld)
 *   → hier ook weg. Alleen op basis van een echt serverantwoord, nooit uit de cache.
 */
import type { DatasetMeta } from '../store/datasetStore'

export interface RemoteDataset {
  ownerUid: string
  sha256: string
  rawSha?: string
  ready: boolean
}

export interface SyncPlan {
  download: string[]
  link: Array<{ localId: string; shareId: string }>
  remove: string[]
  upload: string[]
}

export function planDatasetSync(
  local: DatasetMeta[],
  remote: Map<string, RemoteDataset>,
  myUid: string,
  fromServer: boolean,
): SyncPlan {
  local = local.filter(d => !d.vast) // vaste lagen horen bij de app, niet bij het account
  const plan: SyncPlan = { download: [], link: [], remove: [], upload: [] }
  const linked = new Set(local.filter(d => d.shareId).map(d => d.shareId as string))
  const claimed = new Set<string>()

  // Eigen lagen zonder cloudkopie: koppelen bij dezelfde inhoud, anders uploaden.
  for (const meta of local) {
    if (meta.shareId || meta.shareRol === 'ontvanger') continue
    const match = meta.rawSha
      ? [...remote].find(([id, r]) => r.ownerUid === myUid && r.ready && r.rawSha === meta.rawSha && !linked.has(id) && !claimed.has(id))
      : undefined
    if (match) {
      plan.link.push({ localId: meta.id, shareId: match[0] })
      claimed.add(match[0])
    } else if (fromServer) {
      plan.upload.push(meta.id)
    }
  }

  for (const [id, record] of remote) {
    if (!record.ready || claimed.has(id)) continue
    const lokaal = local.find(d => d.shareId === id)
    const eigen = record.ownerUid === myUid
    if (!lokaal) plan.download.push(id)
    else if (!eigen && lokaal.shareSha !== record.sha256) plan.download.push(id)
  }

  if (fromServer) {
    for (const meta of local) {
      if (!meta.shareId || remote.has(meta.shareId)) continue
      // Eigen laag: alleen weghalen als hij ooit echt in de cloud stond (shareSha bekend).
      if (meta.shareRol === 'ontvanger' || meta.shareSha) plan.remove.push(meta.id)
    }
  }
  return plan
}
