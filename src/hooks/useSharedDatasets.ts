import { useEffect } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../lib/firebase'
import { useAuthStore } from '../store/authStore'
import { useDatasetStore } from '../store/datasetStore'
import { downloadSharedDataset, normalizeEmail, SHARED_DATASETS, type SharedDatasetRecord } from '../services/sharedDatasets'

const bezig = new Set<string>()

/**
 * Haalt vondstenlagen op die met dit Google-account gedeeld zijn (of die je zelf
 * op een ander toestel deelde) en houdt ze bij: nieuwe versie = opnieuw ophalen,
 * niet meer gedeeld = weg van dit toestel.
 */
export function useSharedDatasets() {
  const user = useAuthStore(state => state.user)

  useEffect(() => {
    if (!user?.email) return
    let active = true
    const email = normalizeEmail(user.email)
    const q = query(collection(db, SHARED_DATASETS), where('memberEmails', 'array-contains', email))
    const unsubscribe = onSnapshot(q, snapshot => {
      if (!active) return
      const store = useDatasetStore.getState()
      const remote = new Map(snapshot.docs.map(d => [d.id, d.data() as SharedDatasetRecord]))

      // Niet meer gedeeld (alleen bij een echt antwoord van de server, niet uit de cache).
      if (!snapshot.metadata.fromCache) {
        for (const meta of store.datasets) {
          if (meta.shareId && meta.shareRol === 'ontvanger' && !remote.has(meta.shareId)) void store.removeDataset(meta.id)
        }
      }

      for (const [id, record] of remote) {
        const eigenaar = record.ownerUid === user.uid
        const lokaal = useDatasetStore.getState().datasets.find(d => d.shareId === id)
        if (lokaal && eigenaar) {
          const leden = record.memberEmails.filter(e => e !== normalizeEmail(record.ownerEmail))
          if (JSON.stringify(leden) !== JSON.stringify(lokaal.shareLeden || [])) useDatasetStore.getState().updateShare(lokaal.id, { shareLeden: leden })
        }
        if (!record.ready || bezig.has(id)) continue
        // De eigen kopie van de eigenaar is de bron; die halen we nooit opnieuw op.
        if (lokaal && (eigenaar || lokaal.shareSha === record.sha256)) continue
        bezig.add(id)
        void (async () => {
          try {
            const data = await downloadSharedDataset(id, record)
            if (!active) return
            const localId = await useDatasetStore.getState().addDataset(data, `gedeeld-${id}.json`, {
              naam: record.naam, shareId: id, shareRol: eigenaar ? 'eigenaar' : 'ontvanger',
              shareEigenaar: record.ownerEmail, shareSha: record.sha256, kleur: lokaal?.kleur || record.kleur,
            })
            if (eigenaar) useDatasetStore.getState().updateShare(localId, { shareLeden: record.memberEmails.filter(e => e !== normalizeEmail(record.ownerEmail)) })
          } catch (error) {
            useDatasetStore.setState({ fout: `${record.naam}: ${error instanceof Error ? error.message : 'ophalen mislukt'}` })
          } finally {
            bezig.delete(id)
          }
        })()
      }
    }, error => {
      console.error('Gedeelde vondstenlagen laden mislukt:', error)
    })
    return () => { active = false; unsubscribe() }
  }, [user])
}
