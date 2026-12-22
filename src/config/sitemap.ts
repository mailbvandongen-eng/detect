/**
 * Sitemap van Detect (detectapp.nl/?sitemap): elke kaartknop, wat hij doet en wat er opent.
 * Elke knop uit CONTROL_LAYOUT staat hier (scripts/test-sitemap.mjs controleert dat).
 * De groepen in Kaartlagen komen op de pagina zelf uit de echte lagenboom.
 * Plaatjes: public/sitemap/<plaatje>-<licht|donker>.jpg, gemaakt met scripts/build-sitemap-shots.mjs.
 * Komt er een knop, venster of tabblad bij: hier toevoegen en de plaatjes opnieuw maken.
 */
import type { ControlId } from './controlLayout'

export interface SitemapNode {
  id: string
  naam: string
  /** Kort: wat je er doet. */
  wat?: string
  /** Plaatje van dit scherm (zonder -licht/-donker). */
  plaatje?: string
  /** Tijdelijk uit beeld (code bestaat nog). */
  verborgen?: boolean
  /** Alleen zichtbaar als... */
  voorwaarde?: string
  kinderen?: SitemapNode[]
}

export interface SitemapKnop {
  control: ControlId
  naam: string
  /** Tik, lang drukken, vegen. */
  gebaren: string[]
  voorwaarde?: string
  verborgen?: boolean
  opent?: SitemapNode
}

const n = (id: string, naam: string, extra: Partial<SitemapNode> = {}): SitemapNode => ({ id, naam, ...extra })

const INSTELLINGEN = n('instellingen', 'Instellingen', {
  wat: 'Onderin het menu', plaatje: 'instellingen', kinderen: [
    n('inst-algemeen', 'Algemeen', { kinderen: [n('huisstijl', 'Detect huisstijl (4 kleuren)'), n('weergave', 'Weergave: licht, donker of systeem'), n('inst-kaart', 'Kaart: schaalbalk'), n('inst-gps', 'GPS: automatisch starten, nauwkeurigheid'), n('interface', 'Interface: trillen, lettergrootte')] }),
    n('inst-lagen', 'Lagen', { plaatje: 'instellingen-lagen', kinderen: [n('vondsten-tonen', 'Vondsten op de kaart tonen'), n('laag-importeren', 'Laag importeren', { plaatje: 'importeren' })] }),
    n('inst-vondsten', 'Vondsten', { plaatje: 'instellingen-vondsten', kinderen: [n('lokaal', 'Alleen lokaal opslaan'), n('vondsten-beheren', 'Vondsten beheren', { plaatje: 'mijn-vondsten' })] }),
  ],
})

const MENU = n('menu', 'Menu', {
  plaatje: 'menu', kinderen: [
    n('bijwerken', 'Nieuwe versie · bijwerken', { voorwaarde: 'als er een nieuwe versie is (oranje bolletje)' }),
    n('account', 'Account', { kinderen: [n('inloggen', 'Inloggen met Google'), n('sync', 'Cloud-sync van lagen, vondsten en instellingen')] }),
    n('openen', 'Openen', {
      kinderen: [
        n('lijst', 'Lijstweergave', { wat: 'Alle punten in beeld als lijst', plaatje: 'lijstweergave' }),
        n('toestemmingen', 'Toestemmingen', { wat: 'Eigenaren met hun percelen, bellen, aanpassen', plaatje: 'toestemmingen', kinderen: [n('toestemming', 'Toestemming aanpassen', { plaatje: 'toestemming' })] }),
        n('info', 'Info & handleiding', { plaatje: 'info', kinderen: [n('info-info', 'Info: over de app, bronnen en licenties'), n('info-functies', 'Functies'), n('info-handleiding', 'Handleiding')] }),
        n('wijzigingen', 'Wijzigingen', { wat: 'Wat er per versie veranderd is', plaatje: 'wijzigingen' }),
      ],
    }),
    n('knoppen-aan', 'Knoppen op de kaart', { wat: 'Schakelaars: Meten, Tekenen, Exporteren, Route opnemen, Vondst toevoegen, Weer' }),
    n('vensters', 'Vensters', { wat: 'Schakelaar: tekstgrootte-schuifje in elk venster' }),
    n('contact', 'Contact met de maker', { wat: 'E-mail, WhatsApp, bellen' }),
    INSTELLINGEN,
  ],
})

const KAARTLAGEN = n('kaartlagen', 'Kaartlagen', {
  plaatje: 'kaartlagen', kinderen: [
    n('lagen-zoeken', 'Zoek een laag'),
    n('actief', 'Actief', { wat: 'Alle lagen die aan staan' }),
    n('basiskaart', 'Basiskaart', { wat: 'Lichtgrijs, OpenStreetMap, luchtfoto NL en BE, satelliet, hybride' }),
    n('historisch', 'Historische kaarten NL', { wat: 'TMK 1850, Bonnebladen 1900, Topotijdreis 1815–2015 met jaarschuif' }),
    n('themas', 'Themagroepen', { wat: 'Uit de echte lagenboom, zie hieronder' }),
    n('eigen', 'Eigen lagen & imports', {
      plaatje: 'eigen-lagen', kinderen: [
        n('laag-inst', 'Laaginstellingen (tandwiel)', { kinderen: [n('naam', 'Naam'), n('kleur', 'Kleur en Vlakken'), n('delen', 'Delen met een buddy'), n('samenvoegen', 'Samenvoegen met een privélaag'), n('verwijderen', 'Laag verwijderen')] }),
        n('nieuwe-laag', 'Nieuwe laag', { plaatje: 'nieuwe-laag' }),
        n('imports', 'Imports', { kinderen: [n('importeren', 'Laag importeren', { plaatje: 'importeren' })] }),
      ],
    }),
  ],
})

const beheer = (id: string, naam: string, standen: string): SitemapNode => n(`${id}-beheer`, `${naam}: beheer (lang drukken)`, {
  plaatje: `${id}-beheer`, kinderen: [
    n(`${id}-standen`, `Standen: ${standen}`),
    n(`${id}-uit`, 'Uit'),
    n(`${id}-bewerken`, 'Potlood: stand aanpassen', { wat: 'Lagen, transparantie, basiskaart; Opslaan of Annuleren' }),
    n(`${id}-plus`, '+ Stand', { wat: 'Leeg of de kaart zoals hij is' }),
  ],
})

export const SITEMAP_KNOPPEN: SitemapKnop[] = [
  { control: 'menu', naam: 'Menu', gebaren: ['tik'], opent: MENU },
  { control: 'layers', naam: 'Kaartlagen', gebaren: ['tik'], opent: KAARTLAGEN },
  { control: 'search', naam: 'Zoeken', gebaren: ['tik'], opent: n('zoeken', 'Zoeken', { wat: 'Adres of plaats in Europa', plaatje: 'zoeken' }) },
  { control: 'compass', naam: 'Kompas', gebaren: ['tik'], voorwaarde: 'alleen als de kaart gedraaid is', opent: n('noorden', 'Noorden weer boven') },
  { control: 'measure', naam: 'Meten', gebaren: ['tik'], opent: n('meten', 'Meten', { wat: 'Afstand meten', plaatje: 'meten' }) },
  { control: 'draw', naam: 'Tekenen', gebaren: ['tik'], opent: n('tekenen', 'Tekenen', { wat: 'Punten, lijnen en vlakken; bewaard in een eigen laag', plaatje: 'tekenen' }) },
  { control: 'print', naam: 'Exporteren', gebaren: ['tik'], opent: n('exporteren', 'Kaart exporteren', { wat: 'Printen (pdf) of downloaden als plaatje', plaatje: 'exporteren' }) },
  { control: 'reset', naam: 'Reset', gebaren: ['tik'], opent: n('reset', 'Alle lagen uit, lichtgrijze kaart', { wat: 'Melding met Ongedaan maken' }) },
  { control: 'periode', naam: 'Periode (zandloper)', gebaren: ['tik: volgende stand', 'vegen: vorige', 'lang drukken: beheer'], opent: beheer('periode', 'Periode', 'Metaaldetectie, Steentijd') },
  { control: 'archis', naam: 'Archis (amfoor)', gebaren: ['tik: volgende stand', 'vegen: vorige', 'lang drukken: beheer'], opent: beheer('archis', 'Archis', 'Metaal, Steentijd, Metaal + scherven, alles') },
  { control: 'ondergrond', naam: 'Ondergrond (berg)', gebaren: ['tik: volgende stand', 'vegen: vorige', 'lang drukken: beheer'], opent: beheer('ondergrond', 'Ondergrond', 'Geomorfologie, Reliëf, LiDAR, Hoogte') },
  { control: 'datasetFilter', naam: 'Vondsten filteren (diamant)', gebaren: ['tik'], voorwaarde: 'als een ARCHIS- of vondstenlaag aan staat', opent: n('filter', 'Vondsten filteren', { wat: 'Periode, voorwerp, materiaal, tekst', plaatje: 'vondstenfilter' }) },
  { control: 'gps', naam: 'GPS', gebaren: ['tik: naar je plek', 'nogmaals: kaart draait mee'] },
  { control: 'opacity', naam: 'Transparantie', gebaren: ['tik'], voorwaarde: 'als er een laag aan staat', opent: n('transparantie', 'Transparantie', { wat: 'Een schuif per laag die aan staat', plaatje: 'transparantie' }) },
  { control: 'timeTravel', naam: 'Jaarkeuze', gebaren: ['tik'], voorwaarde: 'bij een luchtfoto met meer jaren of bij Topotijdreis', opent: n('jaarkeuze', 'Jaarkeuze (luchtfoto, Topotijdreis)', { plaatje: 'jaarkeuze' }) },
  { control: 'vondst', naam: 'Vondst toevoegen', gebaren: ['tik'], voorwaarde: 'aan te zetten in het menu', opent: n('vondst', 'Nieuwe vondst', { plaatje: 'vondst' }) },
  { control: 'route', naam: 'Route opnemen', gebaren: ['tik'], voorwaarde: 'aan te zetten in het menu', opent: n('routes', 'Opnemen en Mijn routes', { plaatje: 'routes' }) },
  { control: 'routeExtra', naam: 'Route: extra knop', gebaren: ['tik'], voorwaarde: 'tijdens het opnemen' },
  { control: 'monumentFilter', naam: 'AMK doorzoeken', gebaren: ['tik'], voorwaarde: 'als een AMK-laag aan staat', opent: n('amk-doorzoeken', 'AMK doorzoeken', { wat: 'Zoek op een woord (bijv. fibula, bouwvoor): de kaart toont alleen die monumenten; Toon als lijst opent de lijst' }) },
  { control: 'presets', naam: 'Presets', gebaren: ['tik'], verborgen: true, opent: n('presets', 'Presets', { verborgen: true }) },
]

/** Wat je op de kaart zelf doet. */
export const SITEMAP_KAART: SitemapNode[] = [
  n('tik', 'Tik op de kaart', { wat: 'Pop-up met alles wat er op die plek ligt; per laag een kaartje, met hoogte en vliegdatum LiDAR', plaatje: 'popup' }),
  n('lang', 'Lang drukken op de kaart', {
    plaatje: 'lang-drukken', kinderen: [
      n('punt', 'Punt toevoegen (aan een eigen laag)'), n('toestemming-toevoegen', 'Toestemming toevoegen', { plaatje: 'toestemming' }),
      n('vondst-registreren', 'Vondst registreren', { plaatje: 'vondst' }), n('maps', 'Open in Google Maps'), n('streetview', 'Street View'),
    ],
  }),
  n('verborgen', 'Tijdelijk uit beeld', { wat: 'Presets, Zoek in monumenten, AMK doorzoeken: code bestaat nog', verborgen: true }),
]

/** Alle plaatjes die de sitemap gebruikt. */
export function sitemapPlaatjes(): string[] {
  const uit = new Set<string>(['kaart'])
  const loop = (x?: SitemapNode) => { if (!x) return; if (x.plaatje) uit.add(x.plaatje); x.kinderen?.forEach(loop) }
  SITEMAP_KNOPPEN.forEach(k => loop(k.opent))
  SITEMAP_KAART.forEach(loop)
  return [...uit].sort()
}
