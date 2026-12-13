/**
 * Opslag voor grote puntenlagen in IndexedDB. De gewone browseropslag
 * (localStorage) is op de iPhone maar ongeveer 5 MB; IndexedDB kan veel meer aan.
 * Sleutels zijn per account gescheiden.
 */
import type { DetectDatasetFile } from './detectDataset'

const DB_NAME = 'detect-datasets'
const STORE = 'datasets'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('Deze browser kan geen grote lagen bewaren.')); return }
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Opslag niet beschikbaar'))
  })
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const request = action(tx.objectStore(STORE))
      let result: T
      request.onsuccess = () => { result = request.result }
      tx.oncomplete = () => resolve(result)
      tx.onerror = () => reject(tx.error || request.error || new Error('Opslaan mislukt'))
      tx.onabort = () => reject(tx.error || new Error('Opslaan afgebroken (vol?)'))
    })
  } finally {
    db.close()
  }
}

export function saveDatasetData(key: string, data: DetectDatasetFile): Promise<IDBValidKey> {
  return run('readwrite', store => store.put(data, key))
}

export function loadDatasetData(key: string): Promise<DetectDatasetFile | undefined> {
  return run('readonly', store => store.get(key) as IDBRequest<DetectDatasetFile | undefined>)
}

export function deleteDatasetData(key: string): Promise<undefined> {
  return run('readwrite', store => store.delete(key) as IDBRequest<undefined>)
}

/** Losse bewaarplek voor vaste lagen (gecomprimeerde bytes + versie), buiten de accountscope. */
export function saveRawData(key: string, value: unknown): Promise<IDBValidKey> {
  return run('readwrite', store => store.put(value, `vast-kopie:${key}`))
}

export function loadRawData(key: string): Promise<unknown> {
  return run('readonly', store => store.get(`vast-kopie:${key}`))
}
