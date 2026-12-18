/**
 * Archeologie in bestemmingsplannen: alle 'Waarde - Archeologie'-vlakken uit PDOK
 * Ruimtelijke plannen, gekleurd per niveau (zie src/utils/archeologieBestemming.ts).
 * Eén beeld per kaartbeeld: elke aanvraag draagt de kaartregels mee (bijna 7.000 tekens),
 * in tegels zou dat tientallen van die aanvragen per scherm worden.
 * PDOK tekent deze laag pas onder ongeveer 12 m per pixel. Verder uitgezoomd vragen we
 * het beeld daarom met meer pixels op (zelfde gebied), zodat PDOK wel tekent; OpenLayers
 * schaalt het terug. PDOK accepteert tot 4000 pixels, dat reikt tot ongeveer zoom 12.
 */
import ImageLayer from 'ol/layer/Image'
import ImageWMS from 'ol/source/ImageWMS'
import type ImageWrapper from 'ol/Image'
import { PLU_WMS, archeologieSld, meerPixelsUrl } from '../utils/archeologieBestemming'

export const ARCHEOLOGIE_BESTEMMING_LAAG = 'Archeologie in bestemmingsplannen'

export function createArcheologieBestemmingLayerOL() {
  return new ImageLayer({
    properties: { title: ARCHEOLOGIE_BESTEMMING_LAAG, type: 'wms' },
    visible: false,
    minZoom: 11.9,
    source: new ImageWMS({
      url: PLU_WMS,
      params: { LAYERS: 'dubbelbestemming', STYLES: '', FORMAT: 'image/png', TRANSPARENT: true, SLD_BODY: archeologieSld() },
      ratio: 1.2,
      crossOrigin: 'anonymous',
      attributions: 'Bestemmingsplannen: ruimtelijkeplannen.nl via PDOK',
      imageLoadFunction: (image: ImageWrapper, src: string) => {
        ((image.getImage() as HTMLImageElement).src = meerPixelsUrl(src))
      },
    }),
  })
}
