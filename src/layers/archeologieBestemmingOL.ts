/**
 * Archeologie in bestemmingsplannen: alle 'Waarde - Archeologie'-vlakken uit PDOK
 * Ruimtelijke plannen, gekleurd per niveau (zie src/utils/archeologieBestemming.ts).
 * Eén beeld per kaartbeeld: elke aanvraag draagt de kaartregels mee (bijna 7.000 tekens),
 * in tegels zou dat tientallen van die aanvragen per scherm worden.
 * PDOK tekent deze laag pas vanaf ongeveer 12 m per pixel, dus pas ingezoomd.
 */
import ImageLayer from 'ol/layer/Image'
import ImageWMS from 'ol/source/ImageWMS'
import { PLU_WMS, archeologieSld } from '../utils/archeologieBestemming'

export const ARCHEOLOGIE_BESTEMMING_LAAG = 'Archeologie in bestemmingsplannen'

export function createArcheologieBestemmingLayerOL() {
  return new ImageLayer({
    properties: { title: ARCHEOLOGIE_BESTEMMING_LAAG, type: 'wms' },
    visible: false,
    minZoom: 13.5,
    source: new ImageWMS({
      url: PLU_WMS,
      params: { LAYERS: 'dubbelbestemming', STYLES: '', FORMAT: 'image/png', TRANSPARENT: true, SLD_BODY: archeologieSld() },
      ratio: 1.2,
      crossOrigin: 'anonymous',
      attributions: 'Bestemmingsplannen: ruimtelijkeplannen.nl via PDOK',
    }),
  })
}
