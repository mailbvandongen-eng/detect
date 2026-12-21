import { useState } from 'react'
import { Info, FileText, BookOpen, Map, Navigation, MapPin, Layers, MousePointer, ExternalLink, Cloud, FolderPlus, Gem, Shield } from 'lucide-react'
import { useUIStore } from '../../store'
import { version } from '../../../package.json'
import { AppWindow } from './AppWindow'


type TabType = 'info' | 'functies' | 'handleiding'

export function InfoButton() {
  const infoPanelOpen = useUIStore(state => state.activeWindow === 'info')
  const toggleInfoPanel = useUIStore(state => state.toggleInfoPanel)
  const [activeTab, setActiveTab] = useState<TabType>('info')

  const tabs: { id: TabType; label: string; icon: React.ReactNode }[] = [
    { id: 'info', label: 'Info', icon: <Info size={14} /> },
    { id: 'functies', label: 'Functies', icon: <FileText size={14} /> },
    { id: 'handleiding', label: 'Handleiding', icon: <BookOpen size={14} /> }
  ]

  return (
    <AppWindow
      isOpen={infoPanelOpen}
      title={`Detect v${version}`}
      icon={<Info size={18} />}
      placement="modal"
      onClose={toggleInfoPanel}
      subHeader={
        <div className="flex">
                {tabs.map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-medium transition-colors border-0 outline-none ${
                      activeTab === tab.id
                        ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/50'
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
        </div>
      }
      footer={
        <div className="space-y-1">
          <p className="text-xs text-gray-400 text-center">
            Detect v{version} · gratis en zonder tracking
          </p>
        </div>
      }
    >
      <div className="p-4 space-y-4 text-sm">
        {activeTab === 'info' && <InfoTab />}
        {activeTab === 'functies' && <FunctiesTab />}
        {activeTab === 'handleiding' && <HandleidingTab />}
      </div>
    </AppWindow>
  )
}

function InfoTab() {
  return (
    <>
      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Over deze app</h3>
        <p className="text-gray-600">
          Detect is dé gratis kaartapplicatie voor metaaldetectie, fossielen zoeken en archeologische verkenning in Nederland.
          Met 70+ kaartlagen, GPS tracking met richtingspijl, eigen lagen, cloud sync en uitgebreid vondstenbeheer.
        </p>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Databronnen & Licenties</h3>
        <ul className="space-y-2 text-gray-600">
          <li>
            <strong>Basiskaarten</strong>
            <br />
            <span className="text-xs">© Esri, HERE, Garmin, Maxar en de GIS-community (lichtgrijs, satelliet, hybride); © OpenStreetMap-bijdragers; Luchtfoto NL © PDOK / Beeldmateriaal Nederland</span>
          </li>
          <li>
            <strong>Esri Nederland / AHN</strong>
            <br />
            <span className="text-xs">AHN Hoogtekaart Kleur, Hillshade Kleur en Multi-Hillshade (50 cm, steeds de nieuwste AHN: AHN6, AHN5 of AHN4)</span>
          </li>
          <li>
            <strong>LiDAR buiten Nederland</strong>
            <br />
            <span className="text-xs">Digitaal Vlaanderen (DHMV II, 25 cm; luchtfoto meest recent); CIRB-CIBG UrbIS (LiDAR Brussel 9 oktober 2021, 50 cm, CC0); SPW Wallonie (orthophoto la plus récente); SPW Wallonie (MNT 2021–2022); Geobasis NRW (DGM1); Bayerische Vermessungsverwaltung (DGM1); GeoBasis-DE / BKG (basemap.de); Environment Agency (LIDAR Composite DTM 1 m, Open Government Licence)</span>
          </li>
          <li>
            <strong>IGN / Géoplateforme</strong> (Licence Ouverte)
            <br />
            <span className="text-xs">LiDAR HD, OCS GE, Forêts anciennes, luchtfoto 1950–1965, IGN-kaart 1950, État-major; Carte de Cassini © BnF / IGN; BD TOPAGE © IGN / OFB / Sandre</span>
          </li>
          <li>
            <strong>BRGM</strong> (Licence Ouverte Etalab)
            <br />
            <span className="text-xs">Geologische kaarten 1:50.000, BD Charm-50 (geologie met legenda), boringen BSS, IDPR, cavités (Géorisques)</span>
          </li>
          <li>
            <strong>Paleobiology Database</strong> (CC BY 4.0)
            <br />
            <span className="text-xs">Fossielen Nederland, België, Duitsland en Frankrijk</span>
          </li>
          <li>
            <strong>RCE / Cultureelerfgoed.nl</strong> (CC0/CC-BY)
            <br />
            <span className="text-xs">AMK Monumenten, Rijksmonumenten, Werelderfgoed, Paleokaarten, Religieus Erfgoed, Essen, Archeo Onderzoeken</span>
          </li>
          <li>
            <strong>PDOK / Kadaster</strong> (CC0/CC-BY)
            <br />
            <span className="text-xs">Luchtfoto, AHN Hoogtekaarten, IKAW, Bodemkaart, Geomorfologie, Kadastrale Grenzen, Gewaspercelen</span>
          </li>
          <li>
            <strong>Steentijdatlas / stuifzand</strong> (CC BY 4.0 en open overheidsdata)
            <br />
            <span className="text-xs">Stuifzand actief, gefixeerd en relict: habitattypenkaart (BIJ12), BRO Geomorfologische kaart, TOP10NL; Stuifzand rond 1900: HGN 1900, Wageningen Environmental Research (CC BY 4.0, bewerkt). Gelezen uit de gepubliceerde Steentijdatlas</span>
          </li>
          <li>
            <strong>ARCHIS 2</strong> (RCE, via DANS, CC0)
            <br />
            <span className="text-xs">ARCHIS-vondsten: steentijd, metaal, aardewerk (oud en nieuw), verbrand bot en overig, heel Nederland (stand 2002–2015)</span>
          </li>
          <li>
            <strong>ARCHIS 1</strong> (RCE, via DANS, CC BY-SA 4.0, doi:10.17026/DANS-ZAT-AZ7M)
            <br />
            <span className="text-xs">In ARCHIS overig: vindplaatsen die alleen in ARCHIS 1 staan (stand 2002)</span>
          </li>
          <li>
            <strong>OpenStreetMap</strong> (ODbL)
            <br />
            <span className="text-xs">Hunebedden, Grafheuvels, Bunkers, Kastelen, Terpen, Parken, Speeltuinen, Strandjes</span>
          </li>
          <li>
            <strong>Itiner-E / Wetenschappelijk</strong> (CC BY 4.0)
            <br />
            <span className="text-xs">Romeinse wegen - Brughmans, Pažout, de Soto & Bjerregaard Vahlstrup</span>
          </li>
          <li>
            <strong>Mindat.org</strong>
            <br />
            <span className="text-xs">Mineralen hotspots en vindplaatsen</span>
          </li>
          <li>
            <strong>Paleontica / Fossielen data</strong>
            <br />
            <span className="text-xs">Fossiel hotspots en vindplaatsen</span>
          </li>
          <li>
            <strong>Map5.nl / Kadaster</strong>
            <br />
            <span className="text-xs">Historische kaarten (TMK 1850, Bonnebladen 1900)</span>
          </li>
          <li>
            <strong>Provinciale data</strong>
            <br />
            <span className="text-xs">Relictenkaart (Gelderland), Scheepswrakken (Zuid-Holland), Verdronken Dorpen (Zeeland)</span>
          </li>
          <li>
            <strong>UIKAV / Rijkswaterstaat</strong>
            <br />
            <span className="text-xs">Uiterwaarden archeologische data, Expert advies, Bufferlagen</span>
          </li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Privacy & Opslag</h3>
        <div className="text-gray-600 space-y-2">
          <p>
            <strong>Volledig anoniem mogelijk:</strong> Je kunt deze app gebruiken zonder enige registratie of login. Al je data blijft dan 100% op je eigen apparaat.
          </p>
          <p>
            <strong>Geen tracking:</strong> Deze app verzamelt geen analytics, cookies, gebruiksstatistieken of persoonlijke gegevens. Er is geen server die je gedrag registreert.
          </p>
          <p>
            <strong>Locatiegegevens:</strong> Je GPS-positie wordt alleen gebruikt om je locatie op de kaart te tonen. Deze wordt niet opgeslagen of gedeeld met derden.
          </p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Google Login - Wat betekent het?</h3>
        <div className="text-gray-600 space-y-2">
          <p className="font-medium text-green-700">
            ✓ Google login is volledig optioneel
          </p>
          <p>
            <strong>Wat wordt gesynchroniseerd:</strong>
          </p>
          <ul className="list-disc list-inside ml-2 text-xs space-y-1">
            <li>Je eigen aangemaakte lagen (Mijn Lagen)</li>
            <li>Je vondsten registraties</li>
            <li>Je opgeslagen routes</li>
            <li>Je preset-instellingen</li>
            <li>Je algemene app-instellingen</li>
          </ul>
          <p>
            <strong>Wat NIET wordt gedeeld:</strong>
          </p>
          <ul className="list-disc list-inside ml-2 text-xs space-y-1">
            <li>Je GPS-locatie wordt niet opgeslagen in de cloud</li>
            <li>Je zoekgeschiedenis wordt niet bewaard</li>
            <li>Welke kaartlagen je bekijkt wordt niet geregistreerd</li>
            <li>Niemand anders kan je data zien - alleen jij</li>
          </ul>
          <p>
            <strong>Waarom inloggen?</strong> Alleen voor synchronisatie tussen apparaten (telefoon/tablet/PC) en als backup voor je vondsten.
          </p>
          <p className="text-xs text-gray-500 italic">
            Tip: Gebruik de app gerust zonder login als je privacy belangrijker vindt dan synchronisatie. Alle functies werken ook offline.
          </p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Zonder login (anoniem)</h3>
        <div className="text-gray-600 space-y-2">
          <p className="font-medium text-blue-700">
            ✓ 95% van de functies werkt zonder login
          </p>
          <p><strong>Beschikbaar zonder login:</strong></p>
          <ul className="list-disc list-inside ml-2 text-xs space-y-1">
            <li>Alle 70+ kaartlagen bekijken</li>
            <li>GPS tracking en navigatie</li>
            <li>Vondsten registreren (lokaal opgeslagen)</li>
            <li>Eigen lagen aanmaken (lokaal opgeslagen)</li>
            <li>Export naar Excel/CSV/GeoJSON/GPX/KML</li>
            <li>Lagen importeren</li>
            <li>Alle presets en instellingen</li>
          </ul>
          <p><strong>Alleen met login:</strong></p>
          <ul className="list-disc list-inside ml-2 text-xs space-y-1">
            <li>Synchronisatie tussen apparaten</li>
            <li>Cloud backup van je vondsten</li>
          </ul>
        </div>
      </section>
    </>
  )
}

function FunctiesTab() {
  return (
    <>
      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <Map size={16} className="text-blue-600" />
          Kaartlagen (70+)
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li><strong>Basis:</strong> Esri Lichtgrijs, OpenStreetMap, PDOK Luchtfoto</li>
          <li><strong>Historisch:</strong> TMK 1850, Bonnebladen 1900</li>
          <li><strong>Hoogtekaarten:</strong> AHN Hillshade, Multi-Hillshade, Hoogtekaart Kleur (nieuwste AHN), AHN 0.5m</li>
          <li><strong>Archeologie:</strong> AMK Monumenten (per periode), Archeo Onderzoeken, IKAW, Essen</li>
          <li><strong>Romeins:</strong> Romeinse wegen, Romeinse Forten met historische info, Limesweg</li>
          <li><strong>Prehistorie:</strong> Hunebedden, Grafheuvels, Terpen, Paleokaarten (7 periodes)</li>
          <li><strong>Militair:</strong> WWII Bunkers, Slagvelden, Vliegvelden, Verdedigingslinies</li>
          <li><strong>Erfgoed:</strong> Rijksmonumenten, Kastelen, Ruïnes, Religieus Erfgoed</li>
          <li><strong>Terrein:</strong> Veengebieden, Geomorfologie, Bodemkaart</li>
          <li><strong>Recreatie:</strong> Parken, Speeltuinen, Strandjes</li>
          <li><strong>Percelen:</strong> Gewaspercelen (met bouwplantoelichting), Kadastrale Grenzen</li>
          <li><strong>Provinciaal:</strong> Relictenkaart, Scheepswrakken, Verdronken Dorpen</li>
          <li><strong>UIKAV:</strong> Uiterwaard data, Expert advies, Vlakken, Punten, Bufferlagen</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <Gem size={16} className="text-purple-600" />
          Mineralen & Fossielen
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li><strong>Mineralen hotspots:</strong> Vindplaatsen uit Mindat.org met mineralenlijst</li>
          <li><strong>Goudrivieren:</strong> Bekende locaties voor goud zoeken</li>
          <li><strong>Fossiel hotspots:</strong> Vindplaatsen met fossieltypen en periodes</li>
          <li><strong>Alle lagen:</strong> Direct beschikbaar binnen Detect</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <FolderPlus size={16} className="text-orange-600" />
          Mijn Lagen
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li><strong>Eigen lagen:</strong> Maak lagen voor vakantie, projecten, etc.</li>
          <li><strong>Toevoegen:</strong> Tik op + in popup om monument/locatie aan laag toe te voegen</li>
          <li><strong>Polygonen:</strong> Hele monumentgebieden worden opgeslagen, niet alleen een punt</li>
          <li><strong>Originele info:</strong> Popup content blijft behouden</li>
          <li><strong>Kleuren:</strong> Nieuwe lagen krijgen automatisch een eigen kleur; bij import kies je de kleur vooraf</li>
          <li><strong>Import:</strong> Laad GeoJSON, KML of GPX bestanden</li>
          <li><strong>Export:</strong> Exporteer lagen als GeoJSON</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <Cloud size={16} className="text-green-600" />
          Google Cloud Sync
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li><strong>Inloggen:</strong> Via hamburger menu rechtsboven</li>
          <li><strong>Synchronisatie:</strong> Lagen en vondsten automatisch naar cloud</li>
          <li><strong>Meerdere apparaten:</strong> Altijd toegang tot je data</li>
          <li><strong>Veilig:</strong> Alleen jij hebt toegang tot je gegevens</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <Navigation size={16} className="text-green-600" />
          GPS & Navigatie
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li>Live GPS tracking met nauwkeurigheidscirkel</li>
          <li>Richtingspijl draait mee met je telefoon</li>
          <li>Kaart handmatig draaien + kompasknop naar noorden</li>
          <li>Schaalbalk onderaan (aan/uit in Instellingen)</li>
          <li>Open locatie in Google Maps vanuit popup</li>
          <li>Zoekbalk voor adressen en plaatsen</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <MapPin size={16} className="text-orange-600" />
          Vondsten
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li>Toevoegen via GPS locatie, long-press of handmatig</li>
          <li>Velden: type, materiaal, periode, diepte, conditie, gewicht</li>
          <li>Export: Excel, CSV, GeoJSON, GPX, KML</li>
          <li>Dashboard met statistieken</li>
          <li>Cloud sync met Google account</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <Layers size={16} className="text-purple-600" />
          Presets
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li><strong>Standaard:</strong> Detectie, Steentijd, Romeins, Middeleeuwen, WOII, Analyse, Fossielen, Mineralen</li>
          <li><strong>Aanpasbaar:</strong> Overschrijf preset met huidige lagen (diskette-icoon)</li>
          <li><strong>Eigen presets:</strong> Maak nieuwe via Instellingen</li>
          <li><strong>Tekstgrootte:</strong> Aanpasbaar per panel via slider</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <MousePointer size={16} className="text-cyan-600" />
          Perceelinformatie
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li>Kadastrale aanduiding (gemeente, sectie, nummer)</li>
          <li>Oppervlakte in m² en hectare</li>
          <li>Gewas en bouwplan met uitleg</li>
          <li>Bodemtype met beschrijving</li>
          <li>AHN hoogte in meters NAP</li>
          <li>Hoogtekaart per perceel (bergje-icoon)</li>
          <li>Link naar eigenaar opzoeken (Kadaster)</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <Shield size={16} className="text-red-600" />
          Monumenten & Erfgoed
        </h3>
        <ul className="text-gray-600 space-y-1 text-xs">
          <li><strong>AMK:</strong> Archeologische Monumenten per periode</li>
          <li><strong>Romeinse Forten:</strong> Uitgebreide historische info per fort</li>
          <li><strong>Rijksmonumenten:</strong> Met bescherming en historie</li>
          <li><strong>Verdedigingswerken:</strong> Linies, forten, schansen</li>
          <li><strong>Popup info:</strong> Directe uitleg over archeologische waarde</li>
        </ul>
      </section>
    </>
  )
}

function HandleidingTab() {
  return (
    <>
      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Eerste stappen</h3>
        <ol className="text-gray-600 space-y-2 text-xs list-decimal list-inside">
          <li>Tik op de <strong>GPS knop</strong> (rechtsonder, oranje) om je locatie te zien</li>
          <li>Kies een <strong>preset</strong> (linksonder, laagjes-icoon) voor een snelle start</li>
          <li>Of open <strong>Kaartlagen</strong> om individuele lagen aan te zetten</li>
          <li>Tik op objecten op de kaart voor gedetailleerde informatie</li>
        </ol>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Hamburger Menu</h3>
        <div className="text-gray-600 space-y-2 text-xs">
          <p>Rechtsboven vind je het menu met:</p>
          <ul className="list-disc list-inside ml-2 space-y-1">
            <li><strong>Google Login:</strong> Synchroniseer je data naar de cloud</li>
            <li><strong>Vondst toevoegen:</strong> Registreer een nieuwe vondst</li>
            <li><strong>Info & Handleiding:</strong> Dit scherm</li>
            <li><strong>Instellingen:</strong> Presets, export, weergave</li>
          </ul>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">GPS & Navigatie</h3>
        <div className="text-gray-600 space-y-2 text-xs">
          <p><strong>GPS knop (oranje):</strong> Aan/uit toggle voor locatie tracking.</p>
          <p><strong>Richtingspijl:</strong> Blauwe pijl toont de richting van je telefoon.</p>
          <p><strong>Kaart draaien:</strong> Met twee vingers of via kompas.</p>
          <p><strong>Kompasknop:</strong> Verschijnt rechtsboven als kaart gedraaid is. Tik om naar noorden te draaien.</p>
          <p><strong>Google Maps:</strong> Vanuit elke popup kun je direct navigeren.</p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Locaties opslaan in Mijn Lagen</h3>
        <div className="text-gray-600 space-y-2 text-xs">
          <p><strong>Stap 1:</strong> Tik op een object op de kaart (monument, bunker, etc.)</p>
          <p><strong>Stap 2:</strong> Tik op de <strong>oranje +</strong> knop in de popup header</p>
          <p><strong>Stap 3:</strong> Kies een bestaande laag of maak een nieuwe aan</p>
          <p><strong>Resultaat:</strong> De locatie inclusief vorm (polygoon) en info wordt opgeslagen!</p>
          <p className="text-gray-500 italic">Tip: Maak lagen voor vakantiebestemmingen, projecten of interessante locaties.</p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Vondst registreren</h3>
        <div className="text-gray-600 space-y-2 text-xs">
          <p><strong>Via GPS:</strong> Open menu → Vondst toevoegen. Je locatie wordt automatisch ingevuld.</p>
          <p><strong>Via long-press:</strong> Houd je vinger op de kaart → kies "Vondst registreren".</p>
          <p><strong>Handmatig:</strong> In het formulier → "Kies op kaart" voor exacte locatie.</p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Presets gebruiken</h3>
        <div className="text-gray-600 space-y-2 text-xs">
          <p><strong>Toepassen:</strong> Linksonder → preset kiezen.</p>
          <p><strong>Aanpassen:</strong> Zet gewenste lagen aan → tik diskette-icoon naast preset.</p>
          <p><strong>Nieuw maken:</strong> Instellingen → Presets → "Huidige lagen opslaan".</p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Cloud Sync instellen</h3>
        <div className="text-gray-600 space-y-2 text-xs">
          <p><strong>Stap 1:</strong> Open hamburger menu rechtsboven</p>
          <p><strong>Stap 2:</strong> Tik op "Inloggen met Google"</p>
          <p><strong>Stap 3:</strong> Kies je Google account</p>
          <p><strong>Klaar!</strong> Je lagen en vondsten worden automatisch gesynchroniseerd.</p>
          <p className="text-gray-500 italic">Je data is veilig en alleen voor jou toegankelijk.</p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Lagen importeren</h3>
        <div className="text-gray-600 space-y-2 text-xs">
          <p><strong>Stap 1:</strong> Ga naar Instellingen (hamburger menu)</p>
          <p><strong>Stap 2:</strong> Scroll naar "Lagen importeren"</p>
          <p><strong>Stap 3:</strong> Kies een GeoJSON, KML of GPX bestand</p>
          <p><strong>Resultaat:</strong> Nieuwe laag met je geimporteerde data!</p>
          <p className="text-gray-500 italic">Handig voor routes, waypoints of eigen datasets.</p>
        </div>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Tips voor detectie</h3>
        <ul className="text-gray-600 space-y-1 text-xs list-disc list-inside">
          <li>Gebruik <strong>AHN Hillshade</strong> om reliëf te zien (grafheuvels, wallen)</li>
          <li>Combineer <strong>AMK</strong> met <strong>Gewaspercelen</strong> voor slimme zoeklocaties</li>
          <li>Check <strong>IKAW</strong> voor archeologische verwachting</li>
          <li>Gebruik <strong>historische kaarten</strong> (TMK 1850) om oude structuren te vinden</li>
          <li>Bekijk <strong>Archeo Onderzoeken</strong> voor eerdere vondsten in het gebied</li>
          <li><strong>Bodemkaart</strong> toont of grond geschikt is (popup legt uit)</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Tips voor fossielen</h3>
        <ul className="text-gray-600 space-y-1 text-xs list-disc list-inside">
          <li>Zet <strong>Fossiel hotspots</strong> aan voor bekende vindplaatsen</li>
          <li>Bekijk <strong>Paleokaarten</strong> voor historische kustlijnen</li>
          <li>Check <strong>Geomorfologie</strong> voor oude zeebodems en rivieren</li>
          <li>Popup toont welke fossielen op elke locatie gevonden zijn</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2">Tips voor mineralen</h3>
        <ul className="text-gray-600 space-y-1 text-xs list-disc list-inside">
          <li>Zet <strong>Mineralen hotspots</strong> aan voor vindplaatsen</li>
          <li>Bekijk <strong>Goudrivieren</strong> voor goudzoekmogelijkheden</li>
          <li>Popup toont welke mineralen op elke locatie voorkomen</li>
          <li>Links naar Mindat.org voor gedetailleerde info</li>
        </ul>
      </section>

      <section>
        <h3 className="font-semibold text-gray-800 mb-2 flex items-center gap-2">
          <ExternalLink size={16} className="text-blue-600" />
          Handige links
        </h3>
        <ul className="text-gray-600 space-y-2 text-xs">
          <li>
            <a href="https://legendageomorfologie.wur.nl/" target="_blank" rel="noopener" className="text-blue-600 hover:underline font-medium">
              Geomorfologie legenda (WUR)
            </a>
            <br />
            <span className="text-gray-500">Uitgebreide uitleg over landvormen</span>
          </li>
          <li>
            <a href="https://legenda-bodemkaart.bodemdata.nl/" target="_blank" rel="noopener" className="text-blue-600 hover:underline font-medium">
              Bodemkaart legenda (BRO)
            </a>
            <br />
            <span className="text-gray-500">Volledige bodemclassificatie</span>
          </li>
          <li>
            <a href="https://www.mindat.org/" target="_blank" rel="noopener" className="text-blue-600 hover:underline font-medium">
              Mindat.org - Mineralen database
            </a>
            <br />
            <span className="text-gray-500">Wereldwijde mineralen informatie</span>
          </li>
          <li>
            <a href="https://www.cultureelerfgoed.nl/" target="_blank" rel="noopener" className="text-blue-600 hover:underline font-medium">
              Rijksdienst voor Cultureel Erfgoed
            </a>
            <br />
            <span className="text-gray-500">Officiële monumenten informatie</span>
          </li>
        </ul>
      </section>
    </>
  )
}
