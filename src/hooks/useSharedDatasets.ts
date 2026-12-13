import { useEffect } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useAuthStore } from '../store/authStore'
import { getLoadedDataset, useDatasetStore } from '../store/datasetStore'
import {
  datasetFingerprint, downloadSharedDataset, newSharedDatasetId, normalizeEmail, publishSharedDataset,
  SHARED_DATASETS, type SharedDatasetRecord,
} from '../services/sharedDatasets'
import { planDatasetSync } from '../datasets/datasetSync'

const bezig = new Set<string>()

/**
 * Houdt vondstenlagen gelijk met de cloud:
 * - je eigen imports staan (afgeschermd, alleen voor jou) op al je toestellen;
 * - lagen die met jou gedeeld zijn komen vanzelf binnen;
 * - verwijderd of niet meer gedeeld = ook hier weg.
 */
export function useSharedDatasets() {
  const user = useAuthStore(state => state.user)

  useEffect(() => {
    if (!user?.email) return
    let active = true
    const email = normalizeEmail(user.email)
    let remote = new Map<string, SharedDatasetRecord>()
    let fromServer = false   // ooit een echt serverantwoord gehad
    let lastFromServer = false // laatste momentopname kwam van de server

    const fail = (naam: string, error: unknown) => {
      useDatasetStore.setState({ fout: `${naam}: ${error instanceof Error ? error.message : 'synchroniseren mislukt'}` })
    }

    const upload = async (localId: string) => {
      const store = useDatasetStore.getState()
      const meta = store.datasets.find(d => d.id === localId)
      if (!meta || meta.shareId) return
      const entry = getLoadedDataset(localId) || await store.ensureLoaded(localId)
      if (!entry || !active) return
      const rawSha = meta.rawSha || await datasetFingerprint(entry.data)
      // Zelfde inhoud staat al in de cloud (ander toestel)? Dan koppelen in plaats van dubbel uploaden.
      const same = [...remote].find(([id, r]) => r.ownerUid === user.uid && r.ready && r.rawSha === rawSha &&
        !useDatasetStore.getState().datasets.some(d => d.shareId === id))
      if (same) {
        useDatasetStore.getState().updateShare(localId, { rawSha, shareId: same[0], shareRol: 'eigenaar', shareEigenaar: email, shareSha: same[1].sha256,
          shareLeden: same[1].memberEmails.filter(e => e !== email) })
        return
      }
      const id = newSharedDatasetId()
      useDatasetStore.getState().updateShare(localId, { rawSha, shareId: id, shareRol: 'eigenaar', shareEigenaar: email, shareLeden: [] })
      try {
        const current = useDatasetStore.getState().datasets.find(d => d.id === localId)!
        const result = await publishSharedDataset({ uid: user.uid, email: user.email! }, entry.data,
          { naam: current.naam, bron: current.bron, bronUrl: current.bronUrl, licentie: current.licentie, kleur: current.kleur }, [], id)
        useDatasetStore.getState().updateShare(localId, { shareSha: result.sha256 })
      } catch (error) {
        useDatasetStore.getState().updateShare(localId, { shareId: undefined, shareRol: undefined, shareEigenaar: undefined, shareLeden: undefined })
        throw error
      }
    }

    const download = async (id: string) => {
      const record = remote.get(id)
      if (!record) return
      const data = await downloadSharedDataset(id, record)
      if (!active) return
      const eigen = record.ownerUid === user.uid
      const lokaal = useDatasetStore.getState().datasets.find(d => d.shareId === id)
      const localId = await useDatasetStore.getState().addDataset(data, `gedeeld-${id}.json`, {
        naam: record.naam, shareId: id, shareRol: eigen ? 'eigenaar' : 'ontvanger', shareEigenaar: record.ownerEmail,
        shareSha: record.sha256, rawSha: record.rawSha, kleur: lokaal?.kleur || record.kleur,
      })
      // Eigen laag van een ander toestel: niet meteen tonen, dan blijft de kaart rustig.
      if (eigen && !lokaal) {
        const meta = useDatasetStore.getState().datasets.find(d => d.id === localId)
        if (meta?.zichtbaar) useDatasetStore.getState().toggleVisibility(localId)
      }
      if (eigen) useDatasetStore.getState().updateShare(localId, { shareLeden: record.memberEmails.filter(e => e !== email) })
    }

    const run = (key: string, label: string, task: () => Promise<void>) => {
      if (bezig.has(key)) return
      bezig.add(key)
      void task().catch(error => fail(label, error)).finally(() => { bezig.delete(key); if (active) sync() })
    }

    const sync = () => {
      if (!active) return
      const store = useDatasetStore.getState()
      const plan = planDatasetSync(store.datasets, remote, user.uid, lastFromServer)
      for (const { localId, shareId } of plan.link) {
        const record = remote.get(shareId)!
        store.updateShare(localId, { shareId, shareRol: 'eigenaar', shareEigenaar: email, shareSha: record.sha256,
          shareLeden: record.memberEmails.filter(e => e !== email) })
      }
      for (const localId of plan.remove) void store.removeDataset(localId)
      for (const id of plan.download) run(`down:${id}`, remote.get(id)?.naam || 'Vondstenlaag', () => download(id))
      for (const localId of plan.upload) {
        const meta = store.datasets.find(d => d.id === localId)
        run(`up:${localId}`, meta?.naam || 'Vondstenlaag', () => upload(localId))
      }
      // Leden bijwerken bij eigen gedeelde lagen.
      for (const meta of useDatasetStore.getState().datasets) {
        const record = meta.shareId ? remote.get(meta.shareId) : undefined
        if (!record || record.ownerUid !== user.uid) continue
        const leden = record.memberEmails.filter(e => e !== email)
        if (JSON.stringify(leden) !== JSON.stringify(meta.shareLeden || [])) useDatasetStore.getState().updateShare(meta.id, { shareLeden: leden })
      }
    }

    const q = query(collection(db, SHARED_DATASETS), where('memberEmails', 'array-contains', email))
    const unsubscribe = onSnapshot(q, snapshot => {
      if (!active) return
      remote = new Map(snapshot.docs.map(d => [d.id, d.data() as SharedDatasetRecord]))
      lastFromServer = !snapshot.metadata.fromCache
      fromServer = fromServer || lastFromServer
      if (snapshot.metadata.fromCache && !fromServer) return
      sync()
    }, error => console.error('Vondstenlagen synchroniseren mislukt:', error))

    // Nieuwe import terwijl de app open staat: meteen naar de cloud.
    let vorige = useDatasetStore.getState().datasets
    const unsubStore = useDatasetStore.subscribe(state => {
      if (state.datasets === vorige) return
      vorige = state.datasets
      if (fromServer && state.datasets.some(d => !d.vast && !d.shareId && d.shareRol !== 'ontvanger')) sync()
    })

    return () => { active = false; unsubscribe(); unsubStore() }
  }, [user])
}
