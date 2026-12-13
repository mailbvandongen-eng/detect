# Detect - Sessienotities

## Huidige versie: 2.41.0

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
- Altijd de nieuwste AHN (v2.37.0, Bob: 'altijd de nieuwste'): de 4 AHN-lagen (sleutels blijven 'AHN4 …', in beeld 'AHN …' via src/config/layerDisplayNames.ts) zijn stapels AHN4/5/6 (src/layers/ahnVersions.ts); per kaartbeeld alleen de nodige versie(s) via public/data/ahn-dekking.json (1 km-vakken, scripts/build-ahn-coverage.mjs; gaten midden in een vlucht tellen als gedekt). Vliegdata AHN4/AHN5 per kaartblad in public/data/ahn-vliegdata.json (scripts/build-ahn-flight-dates.mjs, GeoTiles); AHN6 eerste deel = voorjaar 2025 (ahn.nl), vastgelegd als ahn6Voorjaar2025 in de dekking. Maandelijks ververst: .github/workflows/ahn-data.yml. Bekend: kleurnaad Hoogtekaart Kleur op de grens AHN5/AHN6 (eigen kleurstretch per versie). België: Vlaanderen DHMV III pas ~2028; Wallonië 2021–2022 is nieuwste (vliegdatum per 500 m: RELIEF/LIDAR_MAILLES, DATE_FIRST/DATE_LAST); Brussel open hillshade 2021 (geoservices-grid.irisnet.be/geoserver/urbisgrid/ows, laag Hillshade) nog niet in Detect.
- Volgende vakantie: Bergerac / Dordogne; vaak Zuid-Frankrijk. Sjabloon-preset Vakantie-onderzoek FR.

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
