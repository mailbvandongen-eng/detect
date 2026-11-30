import { create } from 'zustand'

interface PermissionState {
  /** Laag en (bij aanpassen) punt van de toestemming in de perceelkiezer. */
  editor: { layerId: string | null, pointId: string | null, location: [number, number] | null }
  /** Eigenaar wiens percelen oplichten. */
  highlight: { layerId: string, pointId: string } | null
  setEditor: (editor: PermissionState['editor']) => void
  setHighlight: (highlight: PermissionState['highlight']) => void
}

export const usePermissionStore = create<PermissionState>(set => ({
  editor: { layerId: null, pointId: null, location: null },
  highlight: null,
  setEditor: editor => set({ editor }),
  setHighlight: highlight => set({ highlight }),
}))
