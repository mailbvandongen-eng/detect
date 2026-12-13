import { useId, useState } from 'react'
import { Share2, X } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { useDatasetStore, type DatasetMeta } from '../../store/datasetStore'
import {
  deleteSharedDataset, isValidEmail, newSharedDatasetId, normalizeEmail, publishSharedDataset, setSharedDatasetMembers,
} from '../../services/sharedDatasets'

/** Delen van een grote vondstenlaag met andere Google-accounts (alleen bekijken). */
export function DatasetSharePanel({ meta }: { meta: DatasetMeta }) {
  const user = useAuthStore(state => state.user)
  const updateShare = useDatasetStore(state => state.updateShare)
  const ensureLoaded = useDatasetStore(state => state.ensureLoaded)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fieldId = useId()
  const leden = meta.shareLeden || []
  const ontvanger = meta.shareRol === 'ontvanger'

  if (ontvanger) {
    return (
      <div className="detect-sharing-panel rounded-lg p-3 text-xs">
        <div className="detect-accent-text mb-1 flex items-center gap-1.5 font-medium"><Share2 size={13} /> Gedeeld met jou</div>
        <p className="text-gray-500">Gedeeld door {meta.shareEigenaar || 'een ander'}. Je ziet de laag zolang die hem deelt; het filter stel je zelf in.</p>
      </div>
    )
  }

  const run = async (label: string, action: () => Promise<void>) => {
    setBusy(label); setError(null)
    try { await action() } catch (e) {
      setError(e instanceof Error ? e.message : 'Delen mislukt.')
    } finally { setBusy(null) }
  }

  const handleAdd = () => run('Bezig met delen…', async () => {
    if (!user?.email) throw new Error('Log eerst in met je Google-account.')
    const adres = normalizeEmail(email)
    if (!isValidEmail(adres)) throw new Error('Vul een geldig e-mailadres in.')
    if (adres === normalizeEmail(user.email)) throw new Error('Dat is je eigen account.')
    const nieuw = [...new Set([...leden, adres])]
    if (meta.shareId) {
      const members = await setSharedDatasetMembers(meta.shareId, user.email, nieuw)
      updateShare(meta.id, { shareLeden: members.filter(e => e !== normalizeEmail(user.email!)) })
    } else {
      const entry = await ensureLoaded(meta.id)
      if (!entry) throw new Error('De laag kon niet geladen worden.')
      const id = newSharedDatasetId()
      updateShare(meta.id, { shareId: id, shareRol: 'eigenaar', shareEigenaar: normalizeEmail(user.email) })
      try {
        const result = await publishSharedDataset({ uid: user.uid, email: user.email }, entry.data,
          { naam: meta.naam, bron: meta.bron, bronUrl: meta.bronUrl, licentie: meta.licentie, kleur: meta.kleur }, nieuw, id)
        updateShare(meta.id, { shareSha: result.sha256, shareLeden: nieuw })
      } catch (e) {
        updateShare(meta.id, { shareId: undefined, shareRol: undefined, shareEigenaar: undefined, shareLeden: undefined, shareSha: undefined })
        try { await deleteSharedDataset(id) } catch { /* niets achtergebleven */ }
        throw e
      }
    }
    setEmail('')
  })

  const handleRemove = (adres: string) => run('Bezig…', async () => {
    if (!meta.shareId || !user?.email) return
    const members = await setSharedDatasetMembers(meta.shareId, user.email, leden.filter(e => e !== adres))
    updateShare(meta.id, { shareLeden: members.filter(e => e !== normalizeEmail(user.email!)) })
  })

  // Stoppen met delen haalt alleen de anderen weg; op je eigen toestellen blijft de laag staan.
  const handleStop = () => run('Bezig…', async () => {
    if (!meta.shareId || !user?.email) return
    if (!window.confirm(`Stoppen met delen? “${meta.naam}” verdwijnt dan bij ${leden.length === 1 ? leden[0] : `${leden.length} mensen`}.`)) return
    await setSharedDatasetMembers(meta.shareId, user.email, [])
    updateShare(meta.id, { shareLeden: [] })
  })

  return (
    <div className="detect-sharing-panel rounded-lg p-3 text-xs">
      <div className="detect-accent-text mb-1 flex items-center gap-1.5 font-medium">
        <Share2 size={13} /> Delen · {leden.length ? 'Gedeeld' : 'Privé'}
      </div>
      <p className="mb-3 text-gray-500">
        {user ? 'Deel met het Google-account waarmee de ander in Detect inlogt. Die krijgt de laag vanzelf, alleen om te bekijken. Er wordt geen e-mail verstuurd.' : 'Log in met je Google-account om deze laag te delen.'}
      </p>
      {leden.length > 0 && (
        <ul className="mb-3 space-y-1">
          {leden.map(adres => (
            <li key={adres} className="flex items-center justify-between gap-2">
              <span className="truncate">{adres}</span>
              <button type="button" onClick={() => void handleRemove(adres)} disabled={!!busy}
                className="detect-window-icon-button shrink-0" style={{ minWidth: 44, minHeight: 44 }} aria-label={`Niet meer delen met ${adres}`}>
                <X size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {user && (
        <form className="space-y-2" noValidate onSubmit={event => { event.preventDefault(); void handleAdd() }}>
          <label htmlFor={`${fieldId}-email`} className="block font-medium">Google-e-mailadres</label>
          <input
            id={`${fieldId}-email`} type="text" inputMode="email" autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            value={email} onChange={e => { setEmail(e.target.value); setError(null) }} placeholder="naam@voorbeeld.nl"
            className="detect-form-field w-full" disabled={!!busy}
          />
          <button type="submit" disabled={!email.trim() || !!busy} className="detect-window-primary-button w-full disabled:opacity-50">
            {busy || 'Delen'}
          </button>
        </form>
      )}
      {error && <p role="alert" className="mt-2 text-red-600">{error}</p>}
      {meta.shareId && leden.length > 0 && (
        <button type="button" onClick={() => void handleStop()} disabled={!!busy} className="detect-window-secondary-button mt-3 w-full">
          Stoppen met delen
        </button>
      )}
    </div>
  )
}
