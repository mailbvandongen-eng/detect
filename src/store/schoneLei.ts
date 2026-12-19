/**
 * Schone lei (Bob, 19-12-2026): Detect start altijd met alleen de lichte kaart en de knoppen.
 * Vondstenlagen (ARCHIS en eigen), imports en eigen lagen onthouden van zichzelf of ze aan
 * stonden, en komen ook terug via de cloud-sync en buddy-delen. Regel daarom per sessie:
 * een laag is alleen zichtbaar als je hem in déze sessie aanzette of net maakte.
 * De lagen zelf (punten, kleuren, filters) blijven gewoon bewaard.
 */
import type { StoreApi, UseBoundStore } from 'zustand'

export interface SessieZichtbaar {
  /** Aan of uit gezet door de gebruiker (of net gemaakt) in deze sessie. */
  zet: (id: string, aan: boolean) => void
  heeft: (id: string) => boolean
}

export function maakSessie(): SessieZichtbaar {
  const aan = new Set<string>()
  return {
    zet: (id, wil) => { if (wil) aan.add(id); else aan.delete(id) },
    heeft: id => aan.has(id),
  }
}

/**
 * Houdt een store op de regel: alles wat zichtbaar is maar niet in deze sessie aangezet werd,
 * gaat uit. Werkt bij het opstarten (opgeslagen stand) en later (cloud-sync, buddy).
 */
export function bewaakSchoneLei<S, T>(
  store: UseBoundStore<StoreApi<S>>,
  sessie: SessieZichtbaar,
  opties: { lijst: (s: S) => T[]; id: (t: T) => string; aan: (t: T) => boolean; uit: (s: S, ids: Set<string>) => Partial<S> },
) {
  const herstel = (state: S) => {
    const fout = new Set(opties.lijst(state).filter(t => opties.aan(t) && !sessie.heeft(opties.id(t))).map(opties.id))
    if (fout.size) store.setState(opties.uit(state, fout))
  }
  herstel(store.getState())
  store.subscribe(herstel)
}
