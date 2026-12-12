import type { StateStorage } from 'zustand/middleware'

const marker = 'detect-account-owner'
const legacyOwnerMarker = 'detect-legacy-owner'
export const accountStoreNames = [
  'detectorapp-custom-point-layers', 'detectorapp-custom-layers',
  'detectorapp-local-vondsten', 'detectorapp-route-recording',
  'detectorapp-settings', 'detectorapp-presets', 'detect-private-sync', 'detectorapp-buddy-writes',
  'detectorapp-datasets',
]
const savedOwner = localStorage.getItem(marker)
// Never show the last signed-in person's data before Firebase resolves identity.
let scope = savedOwner && savedOwner !== 'anonymous' ? 'locked' : savedOwner || 'legacy'
let generation = 0
let switching = false
const key = (owner: string, name: string) => owner === 'legacy' || owner === localStorage.getItem(legacyOwnerMarker) ? name : `detect-account:${owner}:${name}`

export const accountStorage: StateStorage = {
  getItem: name => scope === 'locked' ? null : localStorage.getItem(key(scope, name)),
  setItem: (name, value) => { if (!switching && scope !== 'locked') localStorage.setItem(key(scope, name), value) },
  removeItem: name => { if (!switching && scope !== 'locked') localStorage.removeItem(key(scope, name)) },
}

export function accountSession(uid: string) {
  const captured = generation
  return () => !switching && scope === uid && generation === captured
}

export function beginAccountSwitch(uid: string | null): boolean {
  const next = uid || 'anonymous'
  if (scope === next) return false
  generation++
  // Bind the original keys to one owner, rather than duplicating potentially
  // large imports and exceeding localStorage quota during the first migration.
  const claimAnonymous = scope === 'anonymous' && uid !== null && !localStorage.getItem('detect-legacy-claimed')
  const claimLegacy = scope === 'legacy' || claimAnonymous
  for (const name of accountStoreNames) {
    const saved = localStorage.getItem(claimLegacy ? key(scope, name) : key(next, name))
    if (saved === null) continue
    const parsed = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object' || (name !== 'detect-private-sync' && !parsed.state)) {
      throw new Error('Lokale accountgegevens zijn beschadigd; synchronisatie is gestopt om gegevensverlies te voorkomen.')
    }
  }
  if (claimLegacy) localStorage.setItem(legacyOwnerMarker, next)
  if (uid) localStorage.setItem('detect-legacy-claimed', 'true')
  localStorage.setItem(marker, next)
  scope = next
  switching = true
  return true
}

export function finishAccountSwitch() { switching = false }
export function currentAccountScope() { return scope }

export function lockAccountStorage() { generation++; scope = 'locked'; switching = false }

// Enumerate only this account's journal, never another person's storage keys.
export function accountStorageNames(prefix: string): string[] {
  if (scope === 'locked') return []
  const scopedPrefix = key(scope, prefix)
  const names: string[] = []
  for (let index = 0; index < localStorage.length; index++) {
    const storedKey = localStorage.key(index)
    if (storedKey?.startsWith(scopedPrefix)) names.push(prefix + storedKey.slice(scopedPrefix.length))
  }
  return names
}

// Derive local photo keys from the active workspace; never trust keys from a
// shared document. The first claimed workspace retains its existing photos.
export function accountPhotoKey(id: string): string {
  if (scope === 'locked' || switching) throw new Error('Accountgegevens worden nog geladen.')
  return key(scope, `detectorapp-photo:${id}`)
}
