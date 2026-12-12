import { useCustomPointLayerStore } from '../store/customPointLayerStore'

/**
 * Detect 2.38.0 zette de 76 vindplaatsen uit RAAP-rapport 35 automatisch in de
 * laag "Vondsten en locaties". Bob wil ze niet standaard in Detect, maar als
 * eigen laag die hij zelf importeert en deelt. Deze stap haalt alleen die
 * automatisch toegevoegde punten weer weg (herkenbaar aan sourceId
 * "raap35:cat-<nr>"); eigen vondsten blijven staan.
 */
export const RETIRED_RAAP35_PREFIX = 'raap35:cat-'

export function removeRetiredRaap35Points(): number {
  const store = useCustomPointLayerStore.getState()
  let removed = 0
  for (const layer of store.layers) {
    if (layer.buddyRole === 'read' || layer.sharePermission === 'read') continue
    for (const point of layer.points) {
      if (!point.sourceId?.startsWith(RETIRED_RAAP35_PREFIX)) continue
      store.removePoint(layer.id, point.id)
      removed++
    }
  }
  return removed
}
