# Project Notes voor Claude

## PROJECT IDENTIFICATIE
**Dit is: DETECT** - Bobs persoonlijke onderzoeksapp
- GitHub repo: `detect`
- Vite base path: `./` (geschikt voor detectapp.nl en de GitHub Pages-project-URL)

## VASTE PRODUCTKOERS
- Geen commercieel product, abonnementen, premiumlagen of betaalmuren.
- Alle aanwezige lagen en functies zijn direct beschikbaar.
- **Doel: datagedreven zoeken.** Welke data nodig is, bepaalt wat je zoekt en waar. Presets zijn zoekstrategieën met een leidende laag bovenop (zie `ROADMAP.md`, sectie Doel).
- Focus: metaaldetectie, steentijd, archeologie, geomorfologie, bodemgebruik, hoogte en LiDAR.
- Werk uitsluitend aan deze repository; andere detectorprojecten horen niet bij Detect.
- Laat goed werkende bestaande functies ongemoeid.
- Lees `ROADMAP.md` voor de actuele ontwikkelvolgorde.

## EERSTE ACTIE BIJ NIEUWE SESSIE
**Lees ALTIJD eerst `.claude/notes.md` voor lopende taken, plannen en context uit vorige sessies!**

## VERSIE BUMPEN - ALLEEN NPM VERSION!
**Bij ELKE wijziging, alleen dit commando:**
```bash
npm version patch   # of: minor / major
```

Alle versies komen nu uit `package.json`:
- `src/main.tsx` -> `import { version } from '../package.json'`
- `src/components/UI/HamburgerMenu.tsx` -> `import { version } from '../../../package.json'`
- `src/components/UI/InfoButton.tsx` -> `import { version } from '../../../package.json'`

**Na versie bump: build, commit en push!**
```bash
npm run build && git add -A && git commit -m "vX.X.X: beschrijving" && git push
```

## Belangrijke Regels
- **ALTIJD pushen naar GitHub na elke wijziging + versie bump**
- Een push met broncode naar `main` laat GitHub Actions automatisch `docs/` bouwen en publiceren.
- Iedere gebruikerswijziging krijgt een vermelding in `src/data/changelog.ts` in gewone taal.
- Vite base path is relatief (`./`) - alle lokale data paden moeten `./data/...` zijn

## Firebase Setup
Dit project gebruikt het Firebase-project `detect-personal`.
- De publieke webconfig komt uit build-omgevingsvariabelen of wordt bij de GitHub-build behouden uit de bestaande publicatie.
- Zie `.env.example` voor het template

## Dutch RD Shapefiles (EPSG:28992)

Nederlandse overheidsdata komt vaak in Rijksdriehoek (RD) coordinaten. Herken dit aan:
- Coordinaten zoals `[155000, 463000]` of `[207260, 474100]`
- X tussen ~7000-300000, Y tussen ~289000-629000

### Oplossing voor OpenLayers:

```typescript
import { register } from 'ol/proj/proj4'
import proj4 from 'proj4'

// Register Dutch RD projection (EPSG:28992)
proj4.defs('EPSG:28992', '+proj=sterea +lat_0=52.15616055555555 +lon_0=5.38763888888889 +k=0.9999079 +x_0=155000 +y_0=463000 +ellps=bessel +towgs84=565.417,50.3319,465.552,-0.398957,0.343988,-1.8774,4.0725 +units=m +no_defs')
register(proj4)

// Bij het laden van GeoJSON:
const source = new VectorSource({
  features: new GeoJSON().readFeatures(geojson, {
    dataProjection: 'EPSG:28992',      // Bron is RD
    featureProjection: 'EPSG:3857'     // Doel is Web Mercator
  })
})
```

## React StrictMode
StrictMode is UITGESCHAKELD in `main.tsx` omdat het OpenLayers breekt (double-render van effects).

## Layer Paden
Alle layer files moeten `./data/...` gebruiken, niet een domein- of projectpad hardcoderen.

## MODAL TEMPLATE - ALTIJD GEBRUIKEN!

**Elke modal/venster MOET dit template volgen (zoals Instellingen):**

### Container:
```tsx
className="fixed inset-4 z-[1701] bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-w-sm mx-auto my-auto max-h-[85vh]"
```

### Header (met font slider!):
```tsx
<div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
  <div className="flex items-center gap-2">
    <Icon size={18} />
    <span className="font-medium">Titel</span>
  </div>
  <div className="flex items-center gap-2">
    {/* Font size slider - ALTIJD TOEVOEGEN */}
    <span className="text-[10px] opacity-70">T</span>
    <input
      type="range" min="80" max="150" step="10"
      value={settings.fontScale}
      onChange={(e) => settings.setFontScale(parseInt(e.target.value))}
      className="header-slider w-16 opacity-70 hover:opacity-100 transition-opacity"
    />
    <span className="text-xs opacity-70">T</span>
    <button onClick={onClose} className="p-1 rounded hover:bg-white/20 transition-colors border-0 outline-none ml-1">
      <X size={18} />
    </button>
  </div>
</div>
```

### Input velden - GEEN BORDERS!
```tsx
// FOUT - geeft zwarte lijnen:
className="border border-gray-300"

// GOED - clean look:
className="w-full px-3 py-2 bg-gray-100 rounded-lg border-0 outline-none focus:ring-2 focus:ring-blue-500"
style={{ fontSize: '1em' }}
```

## NIEUWE LAGEN TOEVOEGEN

Voeg de laag toe aan `src/layers/layerRegistry.ts` (of voor Frankrijk aan
`src/config/franceResearchLayers.ts`) en zet hem in de boom van
`src/components/LayerControl/ThemesPanel.tsx`. De beginstand (`buildDefaultVisibility`
in `layerStore.ts`), de resetknop, het zoekveld en het blok Actief in Kaartlagen volgen
daar automatisch uit. Geef alleen een standaardtransparantie op in `layerStore.ts`
`opacity` als de laag niet volledig dekkend moet starten.

## KNOPPENSCHEMA - ELKE KAARTKNOP KRIJGT ZIJN PLEK UIT HET SCHEMA

Geen vaste `top-[..]`, `bottom-[..]`, `left-[..]` of `right-[..]` op kaartknoppen.
Alle plekken staan in `src/config/controlLayout.ts`:

| Dok | Richting | Knoppen |
|-----|----------|---------|
| `topRight` | rechts, van boven naar beneden | menu, lagen, kompas |
| `topRow` | boven, van rechts naar links naast menu | zoeken |
| `left` | links onder het weerblok, naar beneden | meten, tekenen, exporteren |
| `bottomLeft` | linksonder, naar boven | reset (hoek), periode, vondstendiamant, monumentfilter, presets (presetknop, monumentzoekknop en AMK doorzoeken zijn uit beeld, zie `INGANGEN`) |
| `bottomRight` | rechtsonder, naar boven (GPS in de hoek gelijk met Reset; Ondergrond erboven gelijk met Periode) | gps, ondergrond, transparantie, jaarkeuze |
| `bottomRow` | onder, van rechts naar links naast GPS | vondst, route, route-extra |

Nieuwe knop: voeg de id op de juiste plek in het schema toe en gebruik in het component
`const slotStyle = useControlSlot('<id>', zichtbaar)` als `style` (altijd aanroepen, vóór een
eventuele `return null`). Verborgen knoppen laten zo nooit een gat; volgende knoppen schuiven door.
`scripts/test-map-controls.mjs` controleert het schema.

## CLICK EVENTS IN PANELS - ALTIJD STOPPROPAGATION!

**KRITIEK:** Bij ELKE klikbare item (link, button) in een panel dat sluit bij "click outside":
```tsx
onClick={(e) => e.stopPropagation()}
```

## UI STYLING REGELS

### Icon Buttons (ONZICHTBAAR - alleen icoon)
```tsx
className="p-1.5 border-0 outline-none bg-transparent text-{color}-500 hover:text-{color}-600 transition-colors"
```

### Zichtbare Knoppen (met achtergrond)
```tsx
className="bg-white/80 hover:bg-white/90 rounded-xl shadow-sm backdrop-blur-sm"
```
