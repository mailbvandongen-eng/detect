// Namen op de luchtfoto leesbaar maken.
// De OpenFreeMap-stijl (Liberty) is gemaakt voor een lichte straatkaart:
// donkere letters met een vage witte rand. Op een donkere luchtfoto wordt dat
// een witte waas. Hier: lichte letters met een strakke donkere rand,
// zoals bij gewone satellietkaarten.

interface StyleLayer {
  id?: string
  type?: string
  paint?: Record<string, unknown>
  layout?: Record<string, unknown>
}

interface StyleDocument {
  layers?: StyleLayer[]
}

export const IMAGERY_LABEL_TEXT = '#ffffff'
export const IMAGERY_WATER_LABEL_TEXT = '#cfe8ff'
export const IMAGERY_LABEL_HALO = 'rgba(0,0,0,0.85)'
export const IMAGERY_LABEL_HALO_WIDTH = 1.6
export function readableImageryLabels<T extends StyleDocument>(style: T): T {
  style.layers?.forEach(layer => {
    if (layer.type !== 'symbol') return
    if (layer.layout?.['text-field'] === undefined) return

    const id = String(layer.id ?? '').toLowerCase()
    // Wegnummers staan op een wit schildje: daar blijft de tekst donker.
    if (/shield|arrow/.test(id)) return
    const isWater = /water|river|stream|canal|lake|sea|ocean/.test(id)

    layer.paint = {
      ...(layer.paint ?? {}),
      'text-color': isWater ? IMAGERY_WATER_LABEL_TEXT : IMAGERY_LABEL_TEXT,
      'text-halo-color': IMAGERY_LABEL_HALO,
      'text-halo-width': IMAGERY_LABEL_HALO_WIDTH,
      'text-halo-blur': 0,
    }
  })

  return style
}
