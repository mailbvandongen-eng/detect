/**
 * Bestemmingsplannen: losse lagen per waarde (archeologie niveau 1 ... cultuurhistorie),
 * uit PDOK Ruimtelijke plannen (zie src/utils/archeologieBestemming.ts).
 * Eén beeld per kaartbeeld en per laag (de kaartregels gaan mee in de aanvraag).
 * PDOK tekent pas onder ongeveer 12 m per pixel; verder uitgezoomd vragen we hetzelfde
 * gebied met meer pixels op (meerPixelsUrl, max 4000), zodat de laag tot ongeveer zoom 12 werkt.
 */
import ImageLayer from 'ol/layer/Image'
import ImageWMS from 'ol/source/ImageWMS'
import type ImageWrapper from 'ol/Image'
import { BESTEMMINGSPLAN_LAGEN, PLU_WMS, bestemmingsplanSld, meerPixelsUrl } from '../utils/archeologieBestemming'

export function createBestemmingsplanLayerOL(key: string) {
  const def = BESTEMMINGSPLAN_LAGEN.find(l => l.key === key)
  if (!def) throw new Error(`Onbekende bestemmingsplanlaag: ${key}`)
  return new ImageLayer({
    properties: { title: def.laag, type: 'wms' },
    visible: false,
    minZoom: 11.9,
    source: new ImageWMS({
      url: PLU_WMS,
      params: { LAYERS: 'dubbelbestemming', STYLES: '', FORMAT: 'image/png', TRANSPARENT: true, SLD_BODY: bestemmingsplanSld(key) },
      ratio: 1.2,
      crossOrigin: 'anonymous',
      attributions: 'Bestemmingsplannen: ruimtelijkeplannen.nl via PDOK',
      imageLoadFunction: (image: ImageWrapper, src: string) => {
        ((image.getImage() as HTMLImageElement).src = meerPixelsUrl(src))
      },
    }),
  })
}
