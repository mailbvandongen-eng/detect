/**
 * Grote vondstenlagen delen met andere Google-accounts.
 *
 * Firestore-document sharedDatasets/{id} met eigenaar, leden (e-mail) en kenmerken;
 * het bestand zelf gecomprimeerd (gzip) in stukken onder sharedDatasets/{id}/chunks.
 * Zo blijft het binnen het gratis tegoed en is er geen aparte bestandsopslag nodig.
 * Regels: firestore.rules (alleen leden lezen, alleen de eigenaar schrijft).
 */
import { Bytes, collection, deleteDoc, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore'
import { db } from '../lib/firebase'
import type { DetectDatasetFile } from '../datasets/detectDataset'
import { isDetectDataset, validateDataset } from '../datasets/detectDataset'

export const SHARED_DATASETS = 'sharedDatasets'
const CHUNK_BYTES = 900_000 // Firestore-document is hoogstens 1 MiB

export interface SharedDatasetRecord {
  ownerUid: string
  ownerEmail: string
  memberEmails: string[]
  naam: string
  bron?: string
  bronUrl?: string
  licentie?: string
  kleur: string
  plekken: number
  vondsten: number
  chunkCount: number
  bytes: number
  compressed: boolean
  sha256: string
  /** Vingerafdruk van de inhoud (los van de compressie), om hetzelfde bestand op twee toestellen te herkennen. */
  rawSha?: string
  ready: boolean
  updatedAt: string
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

async function sha256(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource)
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('')
}

async function streamBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const buffer = await new Response(stream).arrayBuffer()
  return new Uint8Array(buffer)
}

/** Vingerafdruk van de inhoud van een vondstenlaag. */
export async function datasetFingerprint(data: DetectDatasetFile): Promise<string> {
  return sha256(new TextEncoder().encode(JSON.stringify(data)))
}

export async function encodeDataset(data: DetectDatasetFile): Promise<{ bytes: Uint8Array; compressed: boolean }> {
  const raw = new TextEncoder().encode(JSON.stringify(data))
  if (typeof CompressionStream === 'undefined') return { bytes: raw, compressed: false }
  const stream = new Blob([raw as BlobPart]).stream().pipeThrough(new CompressionStream('gzip'))
  return { bytes: await streamBytes(stream), compressed: true }
}

export async function decodeDataset(bytes: Uint8Array, compressed: boolean): Promise<DetectDatasetFile> {
  let raw = bytes
  if (compressed) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Deze browser kan de gedeelde laag niet uitpakken. Werk de iPhone bij.')
    raw = await streamBytes(new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip')))
  }
  const data = JSON.parse(new TextDecoder().decode(raw))
  if (!isDetectDataset(data)) throw new Error('De gedeelde laag wordt niet herkend.')
  const problem = validateDataset(data)
  if (problem) throw new Error(problem)
  return data
}

export function splitBytes(bytes: Uint8Array, size = CHUNK_BYTES): Uint8Array[] {
  const parts: Uint8Array[] = []
  for (let i = 0; i < bytes.length; i += size) parts.push(bytes.subarray(i, i + size))
  return parts.length ? parts : [new Uint8Array()]
}

export function joinBytes(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let offset = 0
  for (const p of parts) { out.set(p, offset); offset += p.length }
  return out
}

export interface ShareOwner { uid: string; email: string }
export interface ShareInfo {
  naam: string; bron?: string; bronUrl?: string; licentie?: string; kleur: string
}

/**
 * Zet een vondstenlaag in de cloud (of werkt hem bij) en deelt hem met de gegeven
 * adressen. Geeft het id van de gedeelde laag terug.
 */
export async function publishSharedDataset(
  owner: ShareOwner, data: DetectDatasetFile, info: ShareInfo, emails: string[], existingId?: string,
): Promise<{ id: string; sha256: string; rawSha: string }> {
  const ownerEmail = normalizeEmail(owner.email)
  const members = [...new Set([ownerEmail, ...emails.map(normalizeEmail).filter(isValidEmail)])]
  const { bytes, compressed } = await encodeDataset(data)
  const hash = await sha256(bytes)
  const rawSha = await datasetFingerprint(data)
  const ref = existingId ? doc(db, SHARED_DATASETS, existingId) : doc(collection(db, SHARED_DATASETS))
  const current = existingId ? await getDoc(ref).catch(() => null) : null
  const parts = splitBytes(bytes)
  const base = {
    ownerUid: owner.uid, ownerEmail, memberEmails: members,
    naam: info.naam, ...(info.bron ? { bron: info.bron } : {}), ...(info.bronUrl ? { bronUrl: info.bronUrl } : {}),
    ...(info.licentie ? { licentie: info.licentie } : {}), kleur: info.kleur,
    plekken: data.plekken.lon.length, vondsten: data.vondsten.p.length,
    chunkCount: parts.length, bytes: bytes.length, compressed, sha256: hash, rawSha, updatedAt: new Date().toISOString(),
  }
  if (current?.exists() && (current.data() as SharedDatasetRecord).sha256 === hash && (current.data() as SharedDatasetRecord).ready) {
    await updateDoc(ref, { memberEmails: members, naam: info.naam, kleur: info.kleur, updatedAt: base.updatedAt })
    return { id: ref.id, sha256: hash, rawSha }
  }
  // Eerst "niet klaar", dan de stukken, dan klaar: een ontvanger haalt nooit een half bestand op.
  await setDoc(ref, { ...base, ready: false })
  await Promise.all(parts.map((part, index) => setDoc(doc(db, SHARED_DATASETS, ref.id, 'chunks', String(index).padStart(4, '0')), {
    index, data: Bytes.fromUint8Array(part),
  })))
  const old = await getDocs(collection(db, SHARED_DATASETS, ref.id, 'chunks'))
  await Promise.all(old.docs.filter(d => Number(d.data().index) >= parts.length).map(d => deleteDoc(d.ref)))
  await updateDoc(ref, { ready: true })
  return { id: ref.id, sha256: hash, rawSha }
}

/** Nieuw id vooraf, zodat de eigen laag al gekoppeld is voordat de cloud antwoordt. */
export function newSharedDatasetId(): string {
  return doc(collection(db, SHARED_DATASETS)).id
}

export async function setSharedDatasetMembers(id: string, ownerEmail: string, emails: string[]): Promise<string[]> {
  const members = [...new Set([normalizeEmail(ownerEmail), ...emails.map(normalizeEmail).filter(isValidEmail)])]
  await updateDoc(doc(db, SHARED_DATASETS, id), { memberEmails: members, updatedAt: new Date().toISOString() })
  return members
}

export async function deleteSharedDataset(id: string): Promise<void> {
  const chunks = await getDocs(collection(db, SHARED_DATASETS, id, 'chunks'))
  await Promise.all(chunks.docs.map(d => deleteDoc(d.ref)))
  await deleteDoc(doc(db, SHARED_DATASETS, id))
}

export async function downloadSharedDataset(id: string, record: SharedDatasetRecord): Promise<DetectDatasetFile> {
  const snap = await getDocs(collection(db, SHARED_DATASETS, id, 'chunks'))
  const parts = snap.docs
    .map(d => d.data() as { index: number; data: Bytes })
    .filter(c => c.index < record.chunkCount)
    .sort((a, b) => a.index - b.index)
  if (parts.length !== record.chunkCount) throw new Error('De gedeelde laag is nog niet helemaal binnen. Probeer het zo opnieuw.')
  const bytes = joinBytes(parts.map(c => c.data.toUint8Array()))
  if (bytes.length !== record.bytes || await sha256(bytes) !== record.sha256) throw new Error('De gedeelde laag is beschadigd binnengekomen. Probeer het opnieuw.')
  return decodeDataset(bytes, record.compressed)
}
