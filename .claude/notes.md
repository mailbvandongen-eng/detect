# Detect - Sessienotities

## Huidige versie: 2.65.1

2.65.1 (24-12): scripts/contactgegevens.mjs haalt telefoon, adres, mail en vindernamen uit de openbare ARCHIS-teksten (in build-archis-vaste-lagen.mjs). Namen midden in lopende tekst kunnen er nog in staan; de git-geschiedenis bevat de oude bestanden nog. Verouderde tests bijgewerkt na schone lei en 2.59.0; test-radar-browser weg. test-place-list-browser is nog stuk (leunt op de weggehaalde presetknop). Draai na het weghalen van onderdelen ALLE tests.

2.65.0 (22-12): vertaalknop (src/utils/vertaal.ts): MyMemory (gratis, CORS, ~5000 tekens/dag per toestel, stukken ≤450 tekens), uitwijk Google Translate-link. Popup.tsx vangt tik op a[data-vertaal] af en vertaalt [data-vertaalbaar] binnen [data-vertaal-blok]. safePopupHtml laat die data-attributen toe. plekPopupHtml kreeg optie { vertaalbaar }. Noorse perioden/soorten NL in noorwegen-steentijd.py. Test: test-vertaal, test-noorwegen-browser (echte vertaling).

2.64.0 (22-12): LiDAR NO (hillshade): WMS wms.hoyde-dtm-nhm-25832 laag NHM_DTM_25832:skyggerelieff (zone 32). LiDAR NO (lokaal reliëf): ImageArcGISRest hoydedata.no DTM_lokalhoyde_graatone. Zones 33/35 (Oost/Noord) kunnen erbij als dat nodig is.

2.63.0 (22-12): map Noorwegen. src/layers/noorwegenLayers.ts (RA WMS kart.ra.no/wms/kulturminner2, NGU LosmasserWMS2, Kartverket topo-tegels), pop-ups in src/utils/noorwegenPopup.ts via queryNoorwegen. Vaste laag vast:no-steentijd-telemark: /root/server/tools/noorwegen-steentijd.py (WFS Enkeltminne, kommune 40xx, datering steentijd of løsfunn met werktuig) → build-archis-vaste-lagen.mjs (ondersteunt nu volledige paden). Kartverket-hoogtediensten (LiDAR) gaven 22-12 storing (500/503): later toevoegen. Tests: test-noorwegen, test-noorwegen-browser.

2.62.0 (22-12): ToestemmingBlok in AddVondstForm (fetchParcelAt → vindToestemming; anders vraag Ja/Nee → bestaande of nieuwe eigenaar; perceel direct in de toestemming). Vondst krijgt notes-regel + sourceProperties.toestemming. vondstLagen() sluit toestemmingen- en alleen-lezen lagen uit; zonder laag maakt de vondst 'Vondsten'. Dubbel vondstformulier (AddVondstButton + App) opgelost. Laagvolgorde centraal in src/config/kaartVolgorde.ts (Z). Tests: test-toestemming-bij-vondst, test-vondst-toestemming-browser (KLEUR=dark voor donker).

2.61.0 (22-12): MeasureTool herschreven naar Google-stijl: vizier in het midden, knoppen Terug/Punt/Wis, tik op kaart zet ook punt; rekenen in src/utils/meten.ts (ol/sphere, echte meters). Tests: test-meten, test-meten-browser.

2.60.0 (22-12): route opnemen. routeRecordingStore bewaart nu ook de lopende opname (state, currentPoints, start/pauze); merge zet een kapotte opname op idle. Stoppen = direct opslaan (geen dialoog/GPX-vraag). Wake Lock tijdens opnemen. MAX_NAUWKEURIGHEID 30 m. Na opslaan alleen nieuwste zichtbaar; bij start ook de vorige. RoutesLayerItem in ThemesPanel (Eigen lagen). Test: test-route-opnemen-browser (met herladen tijdens lopen).

2.59.0 (22-12): DrawTool, PresetButtons en Weather (+ weatherStore-gebruik) weg (Bob). Reset zat in PresetButtons: nu src/components/UI/ResetButton.tsx (zelfde gedrag). presetStore blijft (carrousels, Reset/Ongedaan maken, sync). test-presets-browser gebruikt nu applyPresetSnapshot i.p.v. de knop. Instellingen showDrawTool/showWeatherButton blijven in settingsStore (oude opslag), maar doen niets meer.

2.58.0 (22-12): INGANGEN.amkDoorzoeken weer true (Bob: zoeken op fibula/bouwvoor is nuttig). MonumentFilter heeft knop 'Toon als lijst' → useUIStore.openPlaceList('visible', keyword); PlaceList neemt placeListQuery over bij openen. Test: test-amk-doorzoeken-browser. Let op: test-place-list-browser faalde al vóór 2.58.0 (l.getSource is not a function).

2.57.0 (21-12): vaste laag vast:archis-overig (archis-overig-nederland.json.gz, 8,9 MB). Gemaakt met /root/server/tools/archis-detect.py <bobvindt-lagenmap> overig: per vondst alles wat niet metaal/steentijd/aardewerk/verbrand bot is, plus ARCHIS 1-waarnemingen die niet in ARCHIS 2 staan (al hun vondsten; licentie CC BY-SA, vermeld in InfoButton). Daarna node scripts/build-archis-vaste-lagen.mjs. Test: test-archis-overig-browser.

2.56.0 (21-12): ARCHIS-aantal >= 9999 = 'veel, aantal onbekend' (VEEL in detectDataset.ts); kaartje 'en N andere vondsten'. Proef Hulshorst: src/datasets/rapportenHulshorst.json (gemaakt met /root/server/tools/hulshorst-kandidaten.py, -fotos.py, -rapporten.py; ruwe data en pdf's in /root/data/hulshorst) + rapportenBijPlek.ts, ingehaakt in Popup.tsx. Uitkomst: 21 open DANS-rapporten binnen 1,5 km, geen foto's van steentijdvondsten. Let op bij browsertests: een dev-server die lang draait na bestandswijzigingen geeft dubbele store-modules (?t=...): herstart vite.

2.55.3 (19-12): oude carrouselindeling wordt herkend aan de inhoud (isOudeIndeling: ≥2 standen met oude namen/ids zoals Bronstijd, Romeins, Bodem, Veen), ook als er versie 2 op staat (zetCarrouselConfig zette versie 2 op een oude lijst). presetStore-merge gebruikt moetOmzetten(). Knop 'App vernieuwen' onder het versienummer (renewApp(true)); test test-app-vernieuwen-browser draait tegen docs/ (servicewerker nodig).

2.55.2 (19-12): pop-up bestemmingsplan: dubbelbestemming als JSON (klein), plangebied als text/plain (plangebiedenUitTekst). JSON van plangebied bevat de geometrie van landelijke plannen (heel NL): 33 MB, ~10 s. Dubbele regels (zelfde waarde + plannaam) samengevoegd tot de meest volledige. Test: scripts/test-bestemmingsplan-popup-browser.mjs.

2.55.1 (19-12): presetStore heeft nu een persist-`merge` die carrousels omzet als `carrousels.versie < CAROUSEL_VERSIE`. Oorzaak: CAROUSEL_VERSIE 2 (2.47.0) kwam zonder ophoging van de opslagversie (35), dus `migrate` liep niet en een toestel zonder cloud hield de oude zeven perioden. Bij een nieuwe CAROUSEL_VERSIE is geen opslagversie-ophoging meer nodig. Test: scripts/test-carrousel-oude-opslag-browser.mjs.

2.55.0 (19-12): maxZoom van de kaart 19 -> 21 (src/hooks/useMap.ts); PDOK-luchtfoto heeft tegels tot 21 (8 cm), zowel Actueel als per jaar (WMTS EPSG:3857 tot matrix 21). Andere lagen worden vergroot. Test: scripts/test-max-zoom-browser.mjs.

2.54.2 (19-12): bestemmingsplanlagen lagen uitgezoomd verkeerd. Oorzaak: meerPixelsUrl vroeg een groter beeld op, maar OpenLayers tekende het met de oude resolutie (dus te groot, vanaf linksboven). Nu zet de imageLoadFunction `image.setResolution(meerPixels(src).resolutie)`. Regressie: scripts/test-bestemmingsplan-plek-browser.mjs (dev-server; kijkt of beeldpixels x resolutie = gebied, en of echte vlakken rond De Bilt op hun plek getekend zijn). test-map-popup-browser faalde al vóór deze wijziging (data-map-preview).

---

## PROJECT STATUS

**Detect** is uitsluitend Bobs persoonlijke onderzoeksapp. Commerciële plannen, abonnementen, premiumlagen en betaalmuren zijn definitief vervallen.

### Vaste onderzoeksrichting
- Metaaldetectie en toestemmingsterreinen
- Steentijd en archeologie
- Geomorfologie, bodem en bodemgebruik
- Hoogtekaart, hillshade en LiDAR
- Historische percelen, eigen notities en vondsten
- Zie `ROADMAP.md` voor de actuele ontwikkelvolgorde

### Publicatie
- Broncode gaat naar GitHub `main`.
- `.github/workflows/publish.yml` bouwt en publiceert `docs/` automatisch.
- De build bewaart de bestaande publieke Firebase-webconfig, zodat Bob niet van een lokale pc afhankelijk is.

### UI-herindeling (v2.33.105–2.33.107, 6 nov 2026)
- Vast knoppenschema: `src/config/controlLayout.ts` + `useControlSlot`; geen gaten, knoppen schuiven door. Zoomknoppen verwijderd.
- Opstarten: hoogstens het welkomstvenster; nieuwe wijzigingen = stipje op menuknop.
- Menu in groepen; Kaartlagen met zoekveld, inklapbaar Actief, basiskaart als rondjes, eigen lagen onderaan.
- Presets: tik = kiezen, rest achter ⋯. Reset heeft Ongedaan maken (`applyPresetSnapshot`).
- Monumenten zoeken via knop in de zoekbalk. Laagbeginstand uit register (`buildDefaultVisibility`).
- `Popup.tsx` deels opgesplitst naar `src/components/Map/popup/`; `handleClick` is nog groot.
- Open: Bob overweegt de Vondst-knop helemaal te verwijderen (long-press → toevoegen → laag werkt prima).
- Preset Thédirac 2026 verwijderd (v2.33.111; vakantie voorbij). Franse lagen blijven. Presets voor een volgende vakantie: per bestemming een eigen onderzoekspreset maken. De tests `test-cassini-browser` en `test-france-history-browser` testten alleen die preset en zijn vervallen.
- Presets nu: Detectie, Hoogte & LiDAR, Geomorfologie, 1850, 1900, Frankrijk historie. AMK + Romeinse wegen altijd aan in NL-presets. Geologie-legenda FR via lokale BD Charm-50 in public/data/geologie_fr (024, 046, 047); departement toevoegen: download GEO050K_HARM_<ddd>.zip van infoterre.brgm.fr/telechargements/BDCharm50/, uitpakken, `node scripts/build-france-geology.cjs <map>`; zonder SCAN_H_GEOL50 bij BRGM ook in DEPARTMENTS_WITHOUT_HARMONISED_SCAN (src/utils/franceGeology.ts) zetten.
- `test-map-popup-browser` is wisselend (320px-kaartje buiten beeld) in de Chromium-shim, ook zonder wijzigingen; in WebKit/CI controleren.
- v2.33.117 'Zuiniger op de iPhone' (hidpi:false, pixelRatio max 2, rotatie-throttle) is in v2.33.119 teruggedraaid op verzoek van Bob: 'op het veld is dat een drama'. Niet opnieuw invoeren zonder overleg; iPhone-crash in de auto nog onopgelost.
- Toestemmingen (nov 2026): punt per eigenaar in een eigen laag (kind 'permissions' of naam ~ toestemming) met sourceProperties.permissionParcels = [{id: BRK identificatie_lokaal_id, label, area}]. Vormen live van PDOK OGC API brk-kadastrale-kaart/v1 (perceel), lokaal gecachet (localStorage 'detect-parcel:*'). Nooit vormen in punten opslaan: Firestore weigert geneste arrays. Code: src/utils/kadasterParcels.ts, src/utils/permissions.ts, src/components/Permissions/*. Test: scripts/test-permissions.mjs.
- Gemeentelijke verwachtingen (v2.34.0, 7 dec 2026): open gemeentekaarten als eigen kopie in public/data/gemeentelijke-verwachtingen/ (index.json + per gemeente, grote kaarten in vakken). Bijwerken: `node scripts/build-municipal-expectations.mjs [id]`; maandelijks via .github/workflows/municipal-expectations.yml (faalt bij weggevallen bron, vorige kopie blijft). Indeling naar één schaal in src/utils/municipalExpectation.ts; laag src/layers/municipalExpectationsOL.ts (minZoom 10). Test: scripts/test-municipal-expectations.mjs. Niet gelukt: Zwartewaterland (token), Koggenland (403), Enschede (geen dienst). Gemeentelijk beleid uit bestemmingsplannen (PDOK plu dubbelbestemming 'Waarde - Archeologie') wilde Bob niet. Nieuwe gemeente zoeken: data.overheid.nl CKAN package_search?q=archeologische verwachting.
- LiDAR-vliegdatum in popup (v2.35.0): src/utils/lidarFlightDates.ts. NL = public/data/ahn4-vliegdata.json, gemaakt met `node scripts/build-ahn-flight-dates.mjs` (GPS-tijd uit lasinfo per AHN4-kaartblad op TU Delft GeoTiles; AHN4 verandert niet, dus eenmalig). Vlaanderen = live GetFeatureInfo DHMVII_vdc (text/plain, kop en waarden op één regel). Test: scripts/test-lidar-flight-dates.mjs. AHN5 en AHN6 staan al op ahn.arcgisonline.nl (Hoogtebestand/AHN5_DTM_50cm, AHN6_DTM_50cm), nog niet in Detect.
- Altijd de nieuwste AHN (v2.37.0, Bob: 'altijd de nieuwste'): de 4 AHN-lagen (sleutels blijven 'AHN4 …', in beeld 'AHN …' via src/config/layerDisplayNames.ts) zijn stapels AHN4/5/6 (src/layers/ahnVersions.ts); per kaartbeeld alleen de nodige versie(s) via public/data/ahn-dekking.json (1 km-vakken, scripts/build-ahn-coverage.mjs; gaten midden in een vlucht tellen als gedekt). Vliegdata AHN4/AHN5 per kaartblad in public/data/ahn-vliegdata.json (scripts/build-ahn-flight-dates.mjs, GeoTiles); AHN6 eerste deel = voorjaar 2025 (ahn.nl), vastgelegd als ahn6Voorjaar2025 in de dekking. Maandelijks ververst: .github/workflows/ahn-data.yml. Bekend: kleurnaad Hoogtekaart Kleur op de grens AHN5/AHN6 (eigen kleurstretch per versie). België: Vlaanderen DHMV III pas ~2028; Wallonië 2021–2022 is nieuwste (vliegdatum per 500 m: RELIEF/LIDAR_MAILLES, DATE_FIRST/DATE_LAST); Brussel open hillshade 2021 sinds v2.51.0 als 'LiDAR Brussel 50cm (hillshade)' (ImageWMS: in tegels gaf de dienst grijze strepen; GetFeatureInfo overgeslagen, die geeft alleen ALPHA_BAND).
- Volgende vakantie: Bergerac / Dordogne; vaak Zuid-Frankrijk. Sjabloon-preset Vakantie-onderzoek FR.

### Carrousels (v2.47.0, 14-12-2026, Bob)
- Drie carrousels: Periode (Metaaldetectie met basis Esri licht + AMK + Romeinse wegen + Gewaspercelen; Steentijd: hunebedden, grafheuvels, terpen, 4 stuifzandlagen), Ondergrond (Geomorfologie, Reliëf, LiDAR, Hoogte), Archis (Metaal, Steentijd, Metaal + scherven, Steentijd + scherven + metaal; scherven = archis-aardewerk-vroeg). Standaard in src/config/carouselDefaults.ts.
- Beheer: bewerken is een concept (carouselStore.concept): Opslaan bewaart, Annuleren/terug/sluiten zet terug. Pijltjes en 'Terug naar standaard' weg uit het venster (store-functies bestaan nog).
- CarouselConfig heeft versie (2) en archief: oude eigen Periode/Ondergrond (versie 1) staan in carrousels.archief. Elke wijziging zet versie mee.
- Tests: scripts/test-carrousels.mjs (indeling, omzetting), scripts/test-carrousels-browser.mjs (herschreven; oude versie testte de 7 periodestanden).

### Laagkleur en vlakken (v2.48.0, 16-12-2026, vormgever via Bob)
- Eigen lagen: vrije kleur (src/components/UI/ColorPicker.tsx: bolletje + kleurcode; venster met 8 vaste kleuren, tinten, HSV-vlak + regenboog) en `fillOpacity` (0-1, ontbreekt = 0,25) voor percelen en getekende vlakken; rand altijd vol. Blok: src/components/UI/LayerColorSettings.tsx, in ThemesPanel (laaginstellingen), CreateLayerModal en PermissionEditor. Rekenwerk: src/utils/color.ts.
- Buddy: fillOpacity in BuddyLayerRecord en metadata-writes (alleen eigenaar). Appkleur (4 thema's) bewust ongemoeid: 'voor later, als logo en huisstijl klaar zijn'.
- Tests: scripts/test-layer-colors.mjs, scripts/test-layer-colors-browser.mjs (dev-server op :5188, BASE=...). test-private-sync faalde al vóór 2.48.0 (zoekt package.json.ts).

### Huisstijl (v2.49.0, 16-12-2026)
- Stijlpagina: detectapp.nl/?stijl (src/components/UI/StijlPagina.tsx, geladen in main.tsx zonder kaart). Toont themakleuren (echte waarden via proefvlak), vaste kleuren (src/config/huisstijl.ts), letters, nagebootste vensters met de echte klassen, knoppen, kaartknoppen (echte 'fixed'-klassen, position relative), pop-up, kleurkiezer, melding; licht/donker, 4 thema's, tekstgrootte.
- Vaste kleuren centraal in src/config/huisstijl.ts (carrousels gebruiken die). Icoonkleuren gemeten in het icoon: goud #d3a23f, donkere aarde #442d18.
- Opvallend voor de vormgever: pop-upkop blijft blauw in elk thema; carrouselkleuren los van het thema.
- Volgende stappen (voorstel 16-12): vormgever levert kernkleuren/logo/letter -> doorvoeren in kleine stappen (kopbalken/knoppen, kaartknoppen/carrousels, welkom/menu) -> appkleur kiezen.
- Test: scripts/test-stijlpagina-browser.mjs.

### Sitemap (v2.50.0, 16-12-2026)
- detectapp.nl/?sitemap (src/components/UI/SitemapPagina.tsx, zonder kaart). Inhoud in src/config/sitemap.ts (elke knop uit CONTROL_LAYOUT; test-sitemap faalt als er een knop bij komt die er niet in staat). Nummers op het kaartplaatje via getControlPosition (env() -> 0). Themagroepen uit buildCatalog(themeLayerTree()).
- Plaatjes: public/sitemap/<naam>-<licht|donker>.jpg, opnieuw maken met dev-server op :5188 en `BUDDY_BROWSER_MODULE_ROOT=<shim> node scripts/build-sitemap-shots.mjs [naam ...]` (schone browser, Heeze). Na een zichtbare wijziging aan een scherm: dat plaatje opnieuw maken.
- Tests: scripts/test-sitemap.mjs, scripts/test-sitemap-browser.mjs.

### Archeologie in bestemmingsplannen (v2.52.0, 17-12-2026, Bob)
- Laag 'Archeologie in bestemmingsplannen' (src/layers/archeologieBestemmingOL.ts, ImageWMS op PDOK plu 'dubbelbestemming'; PDOK tekent pas onder ~12 m/px, daarom vraagt imageLoadFunction (meerPixelsUrl) uitgezoomd meer pixels op voor hetzelfde gebied (max 4000 px); minZoom 11.9 (v2.53.1)). Kleuren via SLD_BODY uit src/utils/archeologieBestemming.ts: eerste regel verbergt ontwerp/voorontwerp/historisch, dan niveau 1-7, zeer hoog, middel, hoog, laag, rest grijs (MapServer: eerste passende regel).
- Valkuilen PDOK: aanvraag > ~7.000 tekens -> HTTP 431; zonder namespaces of zonder singleChar/escape negeert MapServer het filter (alles één kleur). Geen WFS/OGC API voor plu.
- Pop-up: eigen GetFeatureInfo zonder SLD (dubbelbestemming + plangebied voor de plannaam). Omgevingsplannen (DSO, na 2024) niet: vraagt een API-sleutel.
- Test: scripts/test-archeologie-bestemming.mjs.

### Topotijdreis en AHN2 (v2.53.0, 18-12-2026, Bob)
- Topotijdreis: src/layers/topotijdreis.ts (89 jaren 1815-2015, tegeldiensten Historische_tijdreis_<jaar> op tiles.arcgis.com, RD EPSG:28992, 12 niveaus tot 1,59 m/px, OL herprojecteert). Basis-/historische laag 'Topotijdreis' met jaarschuif via TimeTravelControl (isTopo = visibleLayers['Topotijdreis'], want historische kaarten liggen óver de basiskaart).
- TMK 1850 en Bonnebladen 1900 nu via Topotijdreis (map5 stopte bij zoom 14). De oude scans hebben ~3 m detail: dieper = groter, niet scherper.
- AHN2: 'AHN2 Multi-Hillshade (2007–2012)' op AHN2_i (maaiveld; AHN2_r bevat gebouwen/bomen). Pop-up: 'AHN2 gevlogen: tussen 2007 en 2012' (geen datum per blad).
- Test: scripts/test-topotijdreis.mjs.

### Bestemmingsplannen als losse lagen (v2.54.0, 18-12-2026, vormgever)
- 12 lagen (BESTEMMINGSPLAN_LAGEN in src/utils/archeologieBestemming.ts): archeologie 1-6, 7+, hoog, middelhoog, laag, zonder niveau, cultuurhistorie. Submapje 'Bestemmingsplannen' in Archeologische verwachtingen, met kleurbolletje (LayerItem swatch). Oude laag 'Archeologie in bestemmingsplannen' vervallen.
- BELANGRIJK: MapServer (PDOK) tekent een vlak voor ELKE SLD-regel die past; een regel zonder kleur sluit niets uit. Uitsluiten (ontwerpen, voorgaande lagen) alleen met ogc:Not in één regel. Test bewaakt: één regel, Not, lengte < 6500, kleuren ver genoeg uit elkaar.

### Schone lei bij opstarten (v2.54.1, 19-12-2026, Bob)
- src/store/schoneLei.ts: datasetStore, customLayerStore en customPointLayerStore zijn alleen zichtbaar als in deze sessie aangezet (toggle/updateLayer visible) of net gemaakt (addLayer/addDataset zonder shareId/import GeoJSON). Opgeslagen stand, cloud-sync en buddy-lagen komen dus uit. Start altijd op Esri (licht); instelling Standaardkaart weg (setting blijft in de store, ongebruikt).
- Tests: scripts/test-schone-lei.mjs, scripts/test-schone-lei-browser.mjs.

### Bouwen op de server (13-12-2026)
- `docs/assets` is ca. 2,6 GB (bijna 20.000 oude asset-bestanden van eerdere builds). `npm run build` past daardoor niet meer in /tmp (tmpfs): bouw met `TMPDIR=/root/tmpbuild npm run build` en ruim die map daarna op. Ruim ook oude `/tmp/detect-assets-*` op.
- Open punt: oude assets in `docs/assets` opschonen (GitHub Pages raadt max. 1 GB per site aan); eerst nagaan welke de service worker/oude clients nog nodig hebben.

### Venstersysteem (v2.33.1)
- `src/store/uiStore.ts` beheert één actief hoofdvenster; een tweede venster vervangt altijd het eerste.
- `src/components/UI/AppWindow.tsx` is het gedeelde sjabloon met vaste kop, scrollbaar midden en vaste voet.
- Vensters worden bij een wissel direct ontkoppeld; alleen het nieuwe venster krijgt een korte openingsanimatie.
- `fontScale` stuurt tekst, regelafstand en verticale ruimte centraal aan.
- `uiTheme` biedt vier rustige accentkleuren en wordt lokaal en via cloud-sync bewaard.

### Migratie voltooid (feb 2026):
- [x] Base path gewijzigd naar `./` voor detectapp.nl en GitHub Pages
- [x] Alle 24 layer files geüpdatet
- [x] Config files geüpdatet (vite.config.ts, package.json, index.html)
- [x] Firebase deprecated API gefixed
- [x] Documentatie herschreven

### Nog te doen:
- [x] Firebase project aanmaken (detect-personal)
- [x] `.env` file aangemaakt met Firebase credentials
- [x] Authentication (Google Sign-In) enabled
- [x] Firestore Database aangemaakt (eur3, test mode tot 21 maart 2026)
- [ ] **Firestore-regels publiceren** - `firestore.rules` staat klaar; de verlopen testregels veroorzaken `Missing or insufficient permissions`
- [ ] **Storage enablen** - Vereist Blaze plan upgrade (voor foto uploads)
- [ ] Functies uit webapp importeren (te bepalen)

### Firebase Storage Setup (LATER)
1. Ga naar Firebase Console → Project Settings → Usage and billing
2. Upgrade naar **Blaze plan** (pay-as-you-go, vrijwel gratis voor persoonlijk gebruik)
3. Koppel betaalmethode (creditcard/Google Pay)
4. Stel budget alert in (bijv. €1)
5. Ga naar Storage → Get started
6. Accepteer default rules
7. Kies locatie: **eur3 (europe-west)**

---

## FIREBASE SETUP

Vanaf v2.32.68 synchroniseert het gebruikersdocument `users/{uid}` ook instellingen en presets. De beveiligingsregels laten uitsluitend de ingelogde eigenaar bij het eigen document. Publiceer ze vanuit de Firebase Console of met:

```bash
firebase deploy --only firestore:rules --project detect-personal
```

### Stappen:
1. Ga naar [Firebase Console](https://console.firebase.google.com/)
2. Maak nieuw project: `detect-personal`
3. Enable Authentication -> Google Sign-In
4. Enable Firestore Database
5. Enable Storage (voor foto's)
6. Kopieer credentials naar `.env`:

```env
VITE_FIREBASE_API_KEY=xxx
VITE_FIREBASE_AUTH_DOMAIN=detect-personal.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=detect-personal
VITE_FIREBASE_STORAGE_BUCKET=detect-personal.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=xxx
VITE_FIREBASE_APP_ID=xxx
```

---

## VERSIE REGELS

**ELKE code wijziging = versie ophogen**

```bash
npm version patch   # of: minor / major
npm run build && git add -A && git commit -m "vX.X.X: beschrijving" && git push
```

---

## BELANGRIJKE BESTANDEN

| Bestand | Doel |
|---------|------|
| `vite.config.ts` | Relatieve base path `./`, PWA config |
| `package.json` | Naam "detect", scripts |
| `src/lib/firebase.ts` | Firebase initialisatie |
| `CLAUDE.md` | Project instructies |
| `.env` | Firebase credentials (NIET in git!) |
| `.env.example` | Template voor Firebase credentials |

---

## DATA LICENTIES

| Bron | Licentie |
|------|----------|
| RCE/Cultureelerfgoed | CC0/CC-BY |
| PDOK/Kadaster | CC0/CC-BY |
| OpenStreetMap | ODbL |
| Itiner-E | CC BY 4.0 |
| CARTO | CC BY 3.0 |

---

## GIT INFO

- Repo: `mailbvandongen-eng/detect`
- Branch: `main`
- Productie: `https://detectapp.nl/` (GitHub Pages)
- RAAP-rapport 35: 2.38.0 zette de 76 vindplaatsen automatisch in 'Vondsten en locaties'; Bob (12-12): 'niet standaard in Detect, maar als persoonlijke laag die ik kan delen'. 2.38.1 haalt die punten weg (src/utils/retiredRaap35Cleanup.ts, sourceId raap35:cat-N; test scripts/test-raap35-cleanup.mjs). De laag is nu een los GeoJSON-bestand in /root/server/data/raap35-maas-en-waal/ (make-geojson.mjs, build-raap35.mjs); Bob importeert via Kaartlagen → Importeren. Lange teksten zijn in delen van ≤480 tekens gesplitst, omdat de import-popup op 500 tekens afkapt. Geen RAAP-data in de app zelf zetten.
- Grote vondstenlagen (v2.39.0, 12 dec 2026, Bob: ARCHIS-vondsten filteren op periode/voorwerp/materiaal, 'niet openbaar, importeren'): formaat `detectDataset: 1` (kolomsgewijs met opzoeklijsten), logica in src/datasets/detectDataset.ts (index, filter met tellingen per keuze, snelkeuzes, popup-HTML), opslag in IndexedDB (src/datasets/datasetDb.ts; sleutel = accountscope:id; localStorage is op iPhone te klein), overzicht+filters in src/store/datasetStore.ts ('detectorapp-datasets', in accountStoreNames en stores-lijst van privateAccountData). Kaart: src/components/Datasets/DatasetMarkers.tsx (WebGLVector; eigen tik-zoeker met tolerantie omdat WebGL-hitdetectie maar 1 pixel leest). Filtervenster: DatasetFilter.tsx (knop 'datasetFilter' in bottomLeft); één filter voor alle zichtbare vondstenlagen, op naam vertaald per laag. Import: ImportLayerModal herkent '"detectDataset"' in de eerste 64 bytes (max 150 MB). Lijst: DatasetLayerItem in Kaartlagen → Imports. Bestanden per provincie: /root/server/tools/archis-detect.py (ARCHIS 2 uit /root/data/archis, zonder namen van vinders/melders), op de privé-downloadpagina van bobvindt. Test: scripts/test-datasets.mjs (DATASET_FILE=<bestand> voor een echte set). Bekend en al eerder kapot: test-place-list-browser ('l.getSource is not a function', ook zonder deze wijziging).
- Vondstenlagen delen (v2.40.0, 13 dec 2026, Bob: 'bouw maar'): Firestore sharedDatasets/{id} (ownerUid, ownerEmail, memberEmails, kenmerken, sha256, chunkCount, compressed, ready) + chunks/{0000..} met gzip-bytes (≤900 kB per document; geen Firebase Storage nodig, gratis tegoed). Code: src/services/sharedDatasets.ts, ontvangen/bijhouden src/hooks/useSharedDatasets.ts (eigen kopie van eigenaar wordt nooit opnieuw opgehaald; ontvanger haalt opnieuw bij andere sha256; niet meer gedeeld = weg), paneel src/components/Datasets/DatasetSharePanel.tsx. Regels in firestore.rules (alleen leden lezen, alleen eigenaar schrijft; worden bij push naar main gepubliceerd door firebase-rules.yml). Test: scripts/test-dataset-sharing-emulator.mjs (12 controles; CI: test-dataset-sharing.yml). Lokaal emulator draaien: Java is geïnstalleerd (openjdk-21); gereedschap in een tijdelijke map: npm i --prefix <map> typescript@5.9.3 firebase@12.7.0 @firebase/rules-unit-testing@5.0.2 firebase-tools@14.12.0, dan BUDDY_TEST_MODULE_ROOT=<map> <map>/node_modules/.bin/firebase emulators:exec --only firestore --project demo-x --config <config> "node scripts/<test>.mjs" (private-sync gebruikt PRIVATE_SYNC_TEST_MODULE_ROOT).
- Vondstenlagen op al je toestellen (v2.41.0, 13 dec 2026, Bob: imports stonden maar in één browser): elke eigen vondstenlaag gaat bij inloggen naar sharedDatasets met memberEmails=[eigen adres] (zelfde opslag als delen). Beslissingen in src/datasets/datasetSync.ts (planDatasetSync: uploaden, koppelen bij zelfde inhoud via rawSha = SHA-256 van JSON, ophalen, weghalen alleen bij serverantwoord en bekende shareSha), uitvoering in src/hooks/useSharedDatasets.ts (ook bij nieuwe import terwijl de app open staat). Eigen laag van een ander toestel komt uitgevinkt binnen. Verwijderen van een eigen cloudlaag zonder verbinding wordt geweigerd (anders kwam hij terug). 'Stoppen met delen' = leden leeg, laag blijft in de cloud. Tests: scripts/test-dataset-sync.mjs, emulatortest uitgebreid (13).
- Stuifzand en vaste ARCHIS-lagen (v2.42.0, 13 dec 2026, Bob: 'stuifzandgebieden in Detect, gesplitst; de ARCHIS-lagen als lagen; verbrand bot erbij; landsdekkend als de browser het toelaat'). Stuifzand: vier vaste lagen in Terrein & Bodem → Stuifzand (Stuifzand actief / gefixeerd / Stuifzandrelict / rond 1900), data live uit de gepubliceerde Steentijdatlas (https://mailbvandongen-eng.github.io/steentijdatlas/data/: gebieden-kern.geojson + gebieden-vlakken.json samengevoegd op gebied-id, stuifzand1900.geojson; CORS staat open). Vangnet: laatst bekende kopie in Cache Storage 'detect-stuifzand-v1' (src/layers/stuifzandOL.ts); zonder kopie en zonder bron: laag meldt fout (loadingState 'error'). Kleuren/categorieën/popup: src/utils/stuifzandPopup.ts, kleuren gelijk aan de atlas; link https://bobvindt.nl/steentijdatlas/#gebied-<id>. Geen eigen kopie in public/ nodig; wordt de bron ooit onbereikbaar of verhuist hij, dan hier ATLAS_DATA_URL aanpassen of een kopie in public/data/ zetten (zoals gemeentelijke verwachtingen).
- Vaste ARCHIS-lagen (v2.42.0): vijf lagen (steentijd, metaal, aardewerk oud, aardewerk nieuw, verbrand bot) in Archeologische lagen → ARCHIS-vondsten (heel Nederland). Bestanden gzip in public/data/archis/*.json.gz + catalogus src/datasets/vasteLagenCatalogus.json, gemaakt met `node scripts/build-archis-vaste-lagen.mjs [bronmap]` uit de bestanden van /root/server/tools/archis-detect.py (bronmap standaard /root/apps/bobvindt/public/p-31dmxgfvnor0/lagen). GitHub Pages geeft .gz als bestand (geen Content-Encoding); de app pakt uit met DecompressionStream (src/datasets/vasteLagen.ts, valt terug op gewone JSON als de server al uitpakte) en bewaart de gzip-bytes in IndexedDB (sleutel vast-kopie:<id>, met rev; nieuwe rev = opnieuw ophalen). Niets wordt opgehaald zolang de laag uit staat. Ze zitten in datasetStore als meta met vast:true (niet bewaard/gesynct/gedeeld; alleen aan/uit, filter, kleur worden bewaard onder 'vast' in detectorapp-datasets); een eigen import van hetzelfde bestand of dezelfde naam wint (isOverschaduwd), de vaste laag wacht dan. Uitgezet = data uit het geheugen. Nieuwe ARCHIS-stand: archis-detect.py draaien, build-archis-vaste-lagen.mjs draaien, committen (rev verandert).
- Verbrand bot: archis-detect.py selectie 'verbrandbot' = voorwerpcode CREMREST (Crematieresten, 1607 vondsten) + materiaal bot (OXB/ODB/OMB) of voorwerp BOT met 'verbrand/gecremeerd/crematie/…' in de toelichting, na het weghalen van ontkenningen ('onverbrand', '(on)verbrand', 'niet verbrand'); 1973 plekken, 2270 vondsten. Niet mee: urnen/aardewerk uit crematiegraven, verbrande leem, houtskool. Deelrun: `python3 -I archis-detect.py <uitmap> verbrandbot` werkt inhoud.json bij in plaats van te vervangen.
- Landsdekkend en geheugen (meting 13-12, WebKit via /root/tools/pw/node_modules/playwright-core + iPhone 13, en Chromium met CDP; testmap-shim: /tmp/pwreal/node_modules/playwright/index.js die playwright-core uit /root/tools/pw doorgeeft; echte WebKit werkt dus, Chromium-shim is niet nodig): alles als OpenLayers-punten (107.000 plekken) = JS-heap 40 → 385 MB (na GC) en WebKit-proces +690 MB: te zwaar voor de iPhone. Daarom in src/components/Datasets/DatasetMarkers.tsx: lagen met meer dan 8000 plekken (MAX_ALLES) tonen uitgezoomd (< zoom 9) een raster van bollen met aantallen (vak 60/30/15/8 km naar zoom, grootte = aantal; geen tik) en vanaf zoom 9 alleen de punten in beeld + 40% marge; kleine lagen en imports altijd alle punten. Resultaat: alle vijf aan, uitgezoomd JS-heap 176 MB (na GC; 40 zonder), op zoom 9,5 236 MB; WebKit-proces ca. +435 MB boven de start (inclusief software-GL en JSC-geheugen dat niet terugloopt). searchText in buildIndex is nu lui (alleen bij zoeken). Echt op Bobs iPhone niet gemeten. Meetscripts stonden in /tmp/dt (niet bewaard).
- Tests v2.42.0: scripts/test-vaste-lagen.mjs (zonder browser: popup/link/kleuren, 5 bestanden, verbrand-bot-regel, overschaduwing) en scripts/test-vaste-lagen-browser.mjs (echte WebKit, iPhone 13: stuifzand aan/uit + popup + link, ARCHIS lazy, filter, bollen/punten, import niet dubbel, tweede keer uit opslag). Draaien: BUDDY_BROWSER_MODULE_ROOT=/tmp/pwreal node scripts/test-vaste-lagen-browser.mjs. Let op: page.waitForFunction wacht niet op async-functies; gebruik synchrone verwijzingen (window.__m). Dev-server: bij een bronwijziging herlaadt de pagina en krijgen stores een andere module-instantie (?t=). test-app-maintenance-browser faalt ook zonder deze wijziging (firestore/version.json-verzoeken in de test).
- Presets 2.43.0 (13 dec 2026): 'Frankrijk historie' en 'Vakantie-onderzoek FR' hebben `verborgen: true` in BUILT_IN_PRESETS (src/store/presetStore.ts): niet in PresetButtons/PlaceList (zichtbarePresets), wel bewaard/gesynct; vlag komt altijd uit de definitie (normalizePreset); regel weghalen = terug. Nieuw: 'Metaal' (detectie-metaal: ARCHIS metaal + Geomorfologie 0,5 + AMK + Romeinse wegen, Luchtfoto) en 'Steentijd' (steentijd-stuifzand: ARCHIS steentijd + Stuifzand actief 0,85 + Geomorfologie 0,45 + AMK + wegen, Esri licht). Preset heeft nu `vasteLagen?: string[]` (ids van vaste ARCHIS-lagen in datasetStore); applyPresetSnapshot zet ze aan en alle andere vaste lagen uit (geheugen vrij); captureCurrentPresetSnapshot en Reset nemen ze mee, dus ook Ongedaan maken en eigen presets. Opslagversie presets 34. Test: scripts/test-presets-browser.mjs (WebKit; SHOTS=<map> voor schermafbeeldingen, punten pas na ca. 10 s zichtbaar). test-private-sync vraagt een emulator/pakket dat hier ontbreekt (package.json.ts).
- Carrousels (2.44.0 Periode, 2.45.0 Ondergrond; 13 dec 2026, Bob: 'bouw maar'): src/store/carouselStore.ts (stand-definities PERIODE_STANDEN/ONDERGROND_STANDEN, kies/volgende/vorige/opslaanAlsEigen/terugNaarStandaard/wis), knop src/components/UI/CarouselButtons.tsx (tik = volgende, vegen = vorige/volgende, lang drukken = lijst; setPointerCapture nodig voor vegen met muis; backdrop sluit op pointerdown, niet op click), knopplaatsen 'periode' (bottomLeft) en 'ondergrond' (bottomRight) in controlLayout. Elke carrousel beheert alleen zijn eigen lagen (union van de standen); 'Uit' zet de momentopname van vóór de carrousel terug (lagen, vaste ARCHIS-lagen en filter). Alleen 'Stuifzand actief' wordt door beide gebruikt: uitzetten slaat hij over als de andere carrousel hem nog nodig heeft. Eigen versie = verborgen preset id stand-<carrousel>-<stand> (eigenStandId, Preset.verborgen + vasteLagen + vasteFilters), dus lokaal en cloud-sync via de bestaande presetstore; 'Terug naar standaard' verwijdert die preset. Preset kiezen / Reset / Ongedaan maken roepen runCarouselReset (src/store/carouselReset.ts) aan: carrousels uit zonder terugzetten. Periode: ARCHIS-filter via setFilter({perioden}) met hoofdperioden uit HOOFDPERIODEN; metaal begint bij Bronstijd (geen metaal in de steentijd); verbrand bot alleen prehistorie; paleokaartjaren gecontroleerd tegen GetCapabilities van RCE (5500 v.Chr. Steentijd, 1500 v.Chr. Bronstijd, 500 v.Chr. IJzertijd, 100 n.Chr. Romeins, 800 n.Chr. Vroege ME; Late ME/Nieuwe tijd geen paleokaart; RCE heeft ook 1250/1500 n.Chr. maar die zitten niet in Detect). FAMKE niet gebruikt (alleen Friesland). Test: scripts/test-carrousels-browser.mjs (WebKit; ONDERGROND=1 voor 2.45.0; SHOTS=<map>). Meting WebKit-headless: toepassen van een stand 3-25 ms; dataset laden 0,3-0,6 s eerste keer, 60-180 ms uit IndexedDB, index <30 ms, filter <20 ms; frames stokken in headless door software-WebGL (5-13 s), niet representatief voor een iPhone. Heap niet te meten (alleen WebKit beschikbaar); per stand staan hooguit drie vaste ARCHIS-lagen in het geheugen (nooit alle vijf).
- 2.45.0: Ondergrond-knop zichtbaar (rechtsonder, boven timeTravel). Stand 1 Reliëf: hoogtekaart/multi-hillshade/geomorfologie elk 0,5. Een 'lichte hillshade' is AHN4 Hillshade NL op 0,6. Buiten Nederland schakelt Detect niet automatisch naar de buurlanden-LiDAR (die staat los onder Hillshade & LiDAR); dat zit dus niet in de LiDAR-stand.

- 2.46.0 Eigen carrousels (13 dec 2026, Bob): knoppen Periode (zandloper) en Ondergrond (berg) alleen icoon, accentkleur + wit stipje als aan; tik = volgende, vegen = vorige/volgende, lang drukken (450 ms) = beheervenster `src/components/UI/CarouselManager.tsx` (AppWindow 'carousel'; lijst met Uit + standen, omhoog/omlaag, potlood, + Lege stand/Huidige kaart, Terug naar standaard met Ja/Nee en Ongedaan maken; per stand naam, lagen met transparantieschuif, prullenbak, periodefilter voor vaste ARCHIS-lagen, + Laag uit alle Detect-lagen (themaboom via `themeLayerTree()` + imports + eigen lagen), basiskaart per stand, Stand verwijderen). Gegevensmodel + standaardstanden: `src/config/carouselDefaults.ts` (zuiver; Stand/StandLaag met soort laag|vast|import|dataset|punten; normaliseerCarrousels; zetOudeEigenStandenOm). Eigen samenstelling = `usePresetStore.carrousels` (ontbreekt = standaard; opslagversie presets 35; mee in cloud-sync via useCloudSync `carrousels`). Oude eigen versies (verborgen presets `stand-periode-*`/`stand-ondergrond-*`) worden bij migratie en cloud-normalisatie (`normaliseerPresetGegevens`) in de stand omgezet en uit de presetlijst gehaald. Toepassen: `src/store/carouselStore.ts` (elke carrousel beheert alleen de lagen in zijn eigen standen; een laag die beide gebruiken gaat pas uit als geen van beide hem nodig heeft; wijziging in beheer past de actieve stand meteen toe; alleen lagen van de actieve stand staan aan = geheugen vrij).
- Indeling 2.46.0: bottomLeft = periode, datasetFilter (diamant), reset, monumentFilter, presets; bottomRight = ondergrond, gps, opacity, timeTravel; Periode en Ondergrond staan dus op exact dezelfde `bottom` (SAFE_BOTTOM). De onderste rij (vondst, route) staat nu naast Ondergrond.
- Preset- en monumentknop terugzetten: in `src/config/controlLayout.ts` `INGANGEN.presetKnop` en `INGANGEN.monumentZoeken` op `true` (code, presets, cloud-sync en functies bestaan nog). Tests/handmatig: `?ingangen=aan` achter de URL zet beide aan (test-presets-browser en test-place-list-browser gebruiken dat).
- DatasetMarkers: lagen worden pas na het volgende `postrender` gedisposed (anders crashte `redrawText` op een laag zonder staat als een lettertype net laadde).
- Test 2.46.0: `BUDDY_BROWSER_MODULE_ROOT=/tmp/pwreal SHOTS=<map> node scripts/test-carrousels-browser.mjs` (echte WebKit; iPhone 13 licht+donker, iPhone SE licht+donker; duurt ca. 8-10 min, daarom op de achtergrond met uitvoer naar een bestand).
- 2.46.1 (13 dec 2026, Bob): onderste rij = Reset (links) en GPS (rechts) op gelijke hoogte; daarboven Periode (links) en Ondergrond (rechts); diamant direct boven Periode; vondst/route naast GPS; schaalbalk (left 60px, onderste rij) staat naast Reset, dus niet onder Periode. bottomLeft = reset, periode, datasetFilter, monumentFilter, presets; bottomRight = gps, ondergrond, opacity, timeTravel. Nieuwe ingang `INGANGEN.amkDoorzoeken` (false; knop 'AMK doorzoeken' weg, `?ingangen=aan` zet terug). iOS: lang drukken selecteerde tekst + Kopieer-balk; opgelost met user-select/touch-callout none op button/[data-carousel-beheer] (style.css, invoervelden uitgezonderd) en getSelection().removeAllRanges() na openen beheer. Tests: test-carrousels-browser (indeling + selectie), test-map-controls, test-ingangen-browser.
