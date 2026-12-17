/**
 * Topotijdreis: historische topografische kaarten van Kadaster / Esri Nederland, 1815–2015.
 * Eén tegeldienst per jaar (Historische_tijdreis_<jaar>), in RD (EPSG:28992), tot 1,59 m per pixel
 * (1:6.000). Diep ingezoomd: TMK 1850, Bonnebladen (1900), later TOP25.
 * Dieper dan map5 (stopte bij zoom 14, ~6 m per pixel): daarom komen ook TMK 1850 en
 * Bonnebladen 1900 sinds 2.53.0 hiervandaan.
 * Jaren: de lijst van de dienst (tiles.arcgis.com, services?f=json), dec 2026.
 */
import XYZ from 'ol/source/XYZ'
import TileGrid from 'ol/tilegrid/TileGrid'
import { register } from 'ol/proj/proj4'
import { get as getProjection } from 'ol/proj'
import proj4 from 'proj4'

const BASIS = 'https://tiles.arcgis.com/tiles/nSZVuSZjHpEZZbRo/arcgis/rest/services/Historische_tijdreis_'

/** Dienstnamen per jaar ('1823_1829' is één kaart over die jaren). */
export const TOPOTIJDREIS_JAREN = ['1815', '1820', '1821', '1823_1829', '1850', '1852', '1854', '1855', '1856', '1858', '1859', '1860', '1861', '1862', '1863', '1864', '1865', '1866', '1867', '1868', '1870', '1872', '1873', '1874', '1875', '1876', '1877', '1880', '1881', '1883', '1885', '1888', '1890', '1897', '1900', '1901', '1902', '1903', '1905', '1907', '1909', '1910', '1911', '1913', '1915', '1916', '1918', '1919', '1920', '1921', '1923', '1924', '1925', '1926', '1927', '1928', '1929', '1930', '1933', '1935', '1937', '1939', '1940', '1941', '1944', '1945', '1950', '1951', '1952', '1955', '1956', '1957', '1960', '1965', '1970', '1975', '1978', '1980', '1988', '1990', '1995', '1998', '2000', '2005', '2006', '2010', '2011', '2014', '2015']

export const TOPOTIJDREIS_STANDAARD = '1900'

/** Jaartal om mee te rekenen (eerste jaar bij een reeks). */
export const jaarVan = (id: string) => Number(id.slice(0, 4))
/** Zoals op het scherm: '1823_1829' -> '1823–1829'. */
export const jaarLabel = (id: string) => id.replace('_', '–')

if (!proj4.defs('EPSG:28992')) {
  proj4.defs('EPSG:28992', '+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs')
}
register(proj4)

// Tegelschema van de dienst (gelijk voor alle jaren).
const RESOLUTIES = Array.from({ length: 12 }, (_, i) => 1.5875031750063502 * 2 ** (11 - i))
const BEREIK = [-285.93, 286456.18, 285986.61, 653572.65]

/** Tegelbron voor één jaar; OpenLayers rekent RD om naar de kaart. */
export function topotijdreisSource(id: string) {
  const rd = getProjection('EPSG:28992')!
  return new XYZ({
    projection: rd,
    tileGrid: new TileGrid({ origin: [-30515500, 31112400], resolutions: RESOLUTIES, extent: BEREIK, tileSize: 256 }),
    url: `${BASIS}${id}/MapServer/tile/{z}/{y}/{x}`,
    crossOrigin: 'anonymous',
    attributions: `© Kadaster / Esri Nederland, Topotijdreis ${jaarLabel(id)}`,
  })
}
