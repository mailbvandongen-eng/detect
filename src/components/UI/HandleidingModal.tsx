import {
  Search, MapPin, Compass, SlidersHorizontal, Filter, Menu, RotateCcw, History,
  Cloud, Ruler, Pencil, Printer, Navigation, Map,
  ChevronRight, Settings, Route, Star, Eye
} from 'lucide-react'
import { AppWindow } from './AppWindow'

interface HandleidingModalProps {
  isOpen: boolean
  onClose: () => void
}

export function HandleidingModal({ isOpen, onClose }: HandleidingModalProps) {
  return (
    <AppWindow
      isOpen={isOpen}
      title="Handleiding"
      icon={<Map size={18} />}
      placement="modal"
      onClose={onClose}
      footer={
        <button
          onClick={onClose}
          className="detect-window-primary-button w-full"
        >
          Sluiten
        </button>
      }
    >
              <div className="p-4 space-y-6">

                {/* Intro */}
                <section>
                  <p className="text-sm text-gray-600">
                    Detect is een kaartapp voor metaaldetectoristen, fossielen- en mineralenzoekers en amateur-archeologen.
                    De app combineert <strong>100+ kaartlagen</strong> met GPS, routes, eigen lagen, kaartimports en uitgebreid vondstenbeheer.
                  </p>
                </section>

                {/* Schermindeling */}
                <Section title="Schermindeling" icon={<Map size={16} />}>
                  <p className="text-xs text-gray-600 mb-3">
                    Elke knop heeft een vaste plek. Staat een knop uit of is hij niet nodig, dan schuiven de andere knoppen netjes door. Zoomen gaat met twee vingers of dubbeltikken.
                  </p>

                  <div className="space-y-3">
                    <LocationGroup title="Linksboven" items={[
                      { icon: <Cloud size={14} />, name: "Weerwidget", desc: "Optioneel: actueel weer en buienradar" },
                      { icon: <Ruler size={14} />, name: "Meten", desc: "Afstanden meten; via Menu aan/uit" },
                      { icon: <Pencil size={14} />, name: "Tekenen", desc: "Punten, lijnen en vlakken tekenen" },
                      { icon: <Printer size={14} />, name: "Exporteren", desc: "Kaart downloaden of printen" },
                    ]} />

                    <LocationGroup title="Rechtsboven" items={[
                      { icon: <Search size={14} />, name: "Zoeken", desc: "Adressen en plaatsen in Europa" },
                      { icon: <Menu size={14} />, name: "Menu", desc: "Account, lijsten, handleiding en instellingen" },
                      { icon: <Map size={14} />, name: "Kaartlagen", desc: "Lagen aan/uit zetten" },
                      { icon: <Compass size={14} />, name: "Kompas", desc: "Verschijnt onder Kaartlagen bij een gedraaide kaart" },
                    ]} />

                    <LocationGroup title="Rechtsonder" items={[
                      { icon: <Navigation size={14} />, name: "GPS", desc: "Je locatie volgen (in de hoek)" },
                      { icon: <Star size={14} />, name: "Ondergrond", desc: "Berg, op gelijke hoogte met Periode. Per tik de volgende stand; houd ingedrukt om zelf samen te stellen" },
                      { icon: <SlidersHorizontal size={14} />, name: "Transparantie", desc: "Boven GPS, zodra een laag aan staat" },
                      { icon: <History size={14} />, name: "Jaarkeuze", desc: "Bij luchtfoto's met meerdere jaren" },
                    ]} />

                    <LocationGroup title="Linksonder" items={[
                      { icon: <RotateCcw size={14} />, name: "Reset", desc: "Kaart en lagen terugzetten; daarna even Ongedaan maken" },
                      { icon: <Filter size={14} />, name: "Monumentfilter", desc: "AMK-monumenten op periode filteren" },
                      { icon: <Star size={14} />, name: "Periode", desc: "Zandloper. Per tik de volgende periode; houd ingedrukt om de standen zelf samen te stellen" },
                    ]} />

                    <LocationGroup title="Optioneel onderaan, naast GPS" items={[
                      { icon: <MapPin size={14} />, name: "Vondst toevoegen", desc: "Aan te zetten in Menu → Knoppen op de kaart" },
                      { icon: <Route size={14} />, name: "Route opnemen", desc: "GPS-route opnemen en beheren" },
                    ]} />
                  </div>
                </Section>

                {/* Hamburger Menu */}
                <Section title="Menu opties" icon={<Menu size={16} />}>
                  <p className="text-xs text-gray-600 mb-3">
                    Het menu (rechtsboven) is ingedeeld in Account, Openen en Knoppen op de kaart. Een blauw stipje op de menuknop betekent dat er nieuwe wijzigingen zijn.
                  </p>

                  <div className="bg-gray-50 rounded-xl p-3 space-y-2">
                    <MenuItem icon={<Cloud size={14} />} name="Google-account" desc="Inloggen en handmatig synchroniseren" />
                    <MenuItem icon={<Star size={14} />} name="Info & handleiding" desc="App-informatie en deze handleiding" />
                    <MenuItem icon={<Settings size={14} />} name="Instellingen" desc="Kaart, lagen, presets en vondsten beheren" />
                  </div>

                  <div className="mt-3 p-3 bg-blue-50 rounded-xl">
                    <h4 className="text-xs font-semibold text-blue-800 mb-2 flex items-center gap-1">
                      <Eye size={12} />
                      Knoppen aan/uit zetten
                    </h4>
                    <p className="text-xs text-blue-700 mb-2">
                      In het menu kun je knoppen tonen of verbergen om je scherm overzichtelijk te houden:
                    </p>
                    <ul className="text-xs text-blue-700 space-y-1 ml-4 list-disc">
                      <li><strong>Meten, Tekenen en Exporteren</strong> - Gereedschappen links</li>
                      <li><strong>Route opnemen en Vondst toevoegen</strong> - Knoppen onderaan naast GPS</li>
                      <li><strong>Weer</strong> - Actueel weer linksboven</li>
                      <li><strong>Tekstgrootte-schuifje</strong> - Schuifregelaar in de kop van vensters</li>
                    </ul>
                  </div>
                </Section>

                {/* GPS Functie */}
                <Section title="GPS Locatie" icon={<Navigation size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    De GPS-knop heeft drie standen (Google Maps stijl):
                  </p>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg">
                      <div className="w-8 h-8 flex items-center justify-center bg-white rounded-lg shadow-sm">
                        <Navigation size={16} className="text-gray-400" />
                      </div>
                      <div>
                        <span className="text-xs font-medium text-gray-700">Uit</span>
                        <span className="text-xs text-gray-500 ml-1">- GPS niet actief</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg">
                      <div className="w-8 h-8 flex items-center justify-center bg-blue-500 rounded-lg shadow-sm">
                        <Navigation size={16} className="text-white" />
                      </div>
                      <div>
                        <span className="text-xs font-medium text-blue-700">Volgen</span>
                        <span className="text-xs text-blue-600 ml-1">- Kaart gecentreerd op je locatie</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-green-50 rounded-lg">
                      <div className="w-8 h-8 flex items-center justify-center bg-green-500 rounded-lg shadow-sm">
                        <Navigation size={16} className="text-white" />
                      </div>
                      <div>
                        <span className="text-xs font-medium text-green-700">Rijmodus</span>
                        <span className="text-xs text-green-600 ml-1">- Kaart draait met je mee</span>
                      </div>
                    </div>
                  </div>
                </Section>

                {/* Kaartlagen */}
                <Section title="Kaartlagen (100+)">
                  <p className="text-xs text-gray-600 mb-2">
                    Open Kaartlagen rechtsboven. Bovenaan zoek je een laag op naam en zie je onder Actief wat er aan staat. Daaronder kies je één basiskaart, dan de thema's en helemaal onderaan je eigen lagen en imports. Het blauwe tellertje bij een groep zet met één tik alle lagen van die groep uit. Lagen worden pas geladen wanneer je ze inschakelt.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <LayerCategory name="Archeologie" items={["AMK per periode", "IKAW", "Onderzoeken", "Kansenkaart"]} />
                    <LayerCategory name="Prehistorie" items={["Hunebedden", "Grafheuvels", "Terpen", "Paleokaarten"]} />
                    <LayerCategory name="Romeins" items={["Romeinse wegen", "Forten", "AMK Romeins"]} />
                    <LayerCategory name="WOII & Militair" items={["Bunkers", "Slagvelden", "Vliegvelden", "Linies"]} />
                    <LayerCategory name="Hoogte & Terrein" items={["AHN", "Hillshade", "Bodemkaart", "Geomorfologie"]} />
                    <LayerCategory name="Erfgoed" items={["Rijksmonumenten", "Kastelen", "Ruïnes", "Religieus erfgoed"]} />
                    <LayerCategory name="Fossielen & Goud" items={["Hotspots", "Mineralen", "Goudrivieren", "Fossieldata"]} />
                    <LayerCategory name="Buitenland" items={["België", "Duitsland", "Frankrijk", "Regionale datasets"]} />
                  </div>
                  <p className="text-xs text-gray-500 mt-2 italic">
                    Tip: tik op de kaart om de informatie van alle actieve lagen op die locatie te bekijken.
                  </p>
                </Section>

                {/* Popups */}
                <Section title="Kaartinformatie en popups" icon={<MapPin size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    Tik kort op de kaart of op een zichtbaar object. De popup toont direct lokale informatie en vult die zo nodig aan met live kaartservices.
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
                    <li>Gebruik de pijlen in de blauwe kop wanneer meerdere lagen informatie geven.</li>
                    <li>Gebruik <strong>+</strong> om het object aan een bestaande of nieuwe laag in Mijn Lagen toe te voegen.</li>
                    <li>Open de locatie in Google Maps of Street View via de pictogrammen in de kop.</li>
                    <li>Pas de tekstgrootte aan met de schuifregelaar onderaan de popup.</li>
                    <li>Bij geschikte percelen kan de popup ook een hoogtekaart tonen.</li>
                  </ul>
                  <p className="text-xs text-gray-500 mt-2 italic">
                    Een long-press opent het locatiemenu met Google Maps en Street View. In Street View kun je linksonder ook naar Luchtfoto schakelen.
                  </p>
                </Section>

                {/* Meet en Tekentool */}
                <Section title="Meten en Tekenen" icon={<Ruler size={16} />}>
                  <div className="space-y-3">
                    <div className="p-3 bg-blue-50 rounded-xl">
                      <h4 className="text-xs font-semibold text-blue-800 mb-1 flex items-center gap-1">
                        <Ruler size={12} />
                        Meetgereedschap
                      </h4>
                      <p className="text-xs text-blue-700">
                        Klik om te meten, dubbelklik om te stoppen. De afstand wordt automatisch berekend in meters of kilometers.
                      </p>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-xl">
                      <h4 className="text-xs font-semibold text-orange-800 mb-1 flex items-center gap-1">
                        <Pencil size={12} />
                        Tekengereedschap
                      </h4>
                      <p className="text-xs text-orange-700 mb-2">
                        Teken punten, lijnen en vlakken op de kaart. Kies uit:
                      </p>
                      <div className="flex gap-2">
                        <span className="text-xs bg-orange-100 px-2 py-1 rounded">Punt</span>
                        <span className="text-xs bg-orange-100 px-2 py-1 rounded">Lijn</span>
                        <span className="text-xs bg-orange-100 px-2 py-1 rounded">Vlak</span>
                      </div>
                      <p className="text-xs text-orange-600 mt-2">
                        Tekeningen kunnen opgeslagen worden naar je eigen lagen.
                      </p>
                    </div>
                  </div>
                </Section>

                {/* Presets */}
                <Section title="Presets" icon={<Star size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    De presetknop is tijdelijk uit beeld: de twee carrouselknoppen (Periode en Ondergrond) nemen die taak over. De presets zelf, je eigen presets en de cloud-sync blijven bewaard. Presets zijn vooraf ingestelde combinaties van kaartlagen, zoals:
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
                    <li><strong>Detectie</strong> - Luchtfoto NL met geomorfologie, monumenten en Romeinse wegen</li>
                    <li><strong>LiDAR</strong> - Lichte kaart met AHN Multi-Hillshade (50 cm, nieuwste AHN), monumenten en Romeinse wegen</li>
                    <li><strong>Hoogtekaart</strong> - Lichte kaart met AHN Hoogtekaart Kleur, monumenten en Romeinse wegen</li>
                    <li><strong>Thuisonderzoek</strong> - Luchtfoto met hoogtekaart en LiDAR, monumenten en Romeinse wegen</li>
                    <li><strong>Geomorfologie</strong> - Geomorfologische kaart en AMK</li>
                    <li><strong>Metaal</strong> - Alle ARCHIS-metaalvondsten van Nederland op de luchtfoto, met geomorfologie, monumenten en Romeinse wegen</li>
                    <li><strong>Steentijd</strong> - Actief stuifzand, ARCHIS-steentijdvondsten, monumenten en geomorfologie</li>
                    <li><strong>1850 / 1900</strong> - TMK of Bonnebladen over de luchtfoto, met AMK</li>
                    <li>In alle Nederlandse presets staan AMK-monumenten en Romeinse wegen altijd aan.</li>
                  </ul>
                  <p className="text-xs text-gray-500 mt-2 italic">
                    Tik op de naam om een preset te kiezen. Via ⋯ naast een preset leg je de huidige lagen erin vast, pas je de naam en ‘Locatie & zoom onthouden’ aan, verwijder je een eigen preset of open je de lijst. Standaardpresets herstellen bewaart je eigen presets.
                  </p>
                </Section>

                {/* Periode */}
                <Section title="Periode" icon={<Star size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    De knop met het zandlopertje (linksonder) laat per periode de passende vondsten en kaarten zien. Er staat geen tekst op: de knop is gekleurd met een stipje als de carrousel aan staat. Tik voor de volgende stand. Standaard zijn dat Steentijd, Bronstijd, IJzertijd, Romeins, Vroege ME, Late ME en Nieuwe tijd.
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
                    <li>Veeg over de knop naar rechts voor de vorige stand, naar links voor de volgende.</li>
                    <li>Houd de knop ingedrukt voor het beheervenster. Daar kies je een stand of Uit, zet je standen in een andere volgorde, geef je ze een andere naam en haal je ze weg.</li>
                    <li>Met + voeg je een stand toe (leeg, of de kaart zoals hij nu is). Open een stand met het potlood: met + voeg je een laag toe uit alle Detect-lagen, ook de ARCHIS-lagen (met hun periodefilter) en je eigen imports. Met de schuif stel je de transparantie in, met de prullenbak haal je een laag weg, en je kunt een basiskaart bij de stand kiezen.</li>
                    <li>Terug naar standaard zet de hele carrousel terug naar de standaardstanden (na een vraag; met Ongedaan maken). Je eigen samenstelling staat ook op je andere toestellen als je bent ingelogd.</li>
                    <li>Uit zet terug wat er stond voordat je de knop gebruikte. Een preset kiezen of Reset zet de knop ook uit. Lagen die de volgende stand niet nodig heeft, gaan uit en geven hun geheugen terug.</li>
                  </ul>
                </Section>

                {/* Ondergrond */}
                <Section title="Ondergrond" icon={<Star size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    De knop met de berg (rechtsonder, op dezelfde hoogte als Periode) wisselt de ondergrond. Standaard: Reliëf, LiDAR, Hoogte, Geomorf., Bodem, Stuifzand en Veen.
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
                    <li><strong>Reliëf</strong> - geomorfologie, AHN Multi-Hillshade en hoogtekaart, alle half doorzichtig. <strong>LiDAR</strong> - alleen Multi-Hillshade. <strong>Hoogte</strong> - alleen de hoogtekaart.</li>
                    <li><strong>Geomorf.</strong> en <strong>Bodem</strong> - de geomorfologische kaart of de bodemkaart over een lichte hillshade. <strong>Stuifzand</strong> - actief, gefixeerd, relict en rond 1900 over de hillshade. <strong>Veen</strong> - veengebieden met de bodemkaart.</li>
                    <li>Bediening en beheer zoals bij Periode: tik, veeg, of houd ingedrukt om zelf standen en lagen samen te stellen.</li>
                    <li>Ondergrond en Periode hinderen elkaar niet: een laag hoort bij de carrousel waar je hem hebt toegevoegd. Staat een laag in beide, dan gaat hij pas uit als geen van beide hem nodig heeft.</li>
                  </ul>
                </Section>

                {/* Toestemmingen */}
                <Section title="Toestemmingen" icon={<MapPin size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    Leg per boer vast op welke percelen je mag zoeken. De perceelgrenzen komen van het Kadaster; naam en telefoon vul je zelf in.
                  </p>
                  <ol className="text-xs text-gray-600 space-y-1 ml-4 list-decimal">
                    <li>Houd een perceel van de boer lang ingedrukt en kies <strong>Toestemming toevoegen</strong>.</li>
                    <li>Dat perceel is al gekozen. Tik de andere percelen van dezelfde boer aan; nog eens tikken haalt een perceel weg.</li>
                    <li>Vul eigenaar, telefoon en een notitie in en tik <strong>Opslaan</strong>.</li>
                  </ol>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 mt-2 list-disc">
                    <li>Menu → <strong>Toestemmingen</strong> toont alle eigenaren. Tik een eigenaar aan en al zijn percelen lichten geel op.</li>
                    <li>Tik op een perceel voor de popup met bellen, <strong>Bewerken</strong> en <strong>Percelen</strong> (percelen aanpassen).</li>
                    <li>Delen met Linda gaat via de laaginstellingen van de laag Toestemmingen.</li>
                  </ul>
                </Section>

                {/* Mijn Lagen */}
                <Section title="Mijn Lagen" icon={<MapPin size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    Zelfgemaakte en geïmporteerde lagen staan onderaan Kaartlagen bij Eigen lagen &amp; imports.
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
                    <li>Iedere laag heeft een eigen aan/uitknop.</li>
                    <li>Detect toont vóór het opslaan hoeveel punten, lijnen en vlakken zijn gevonden.</li>
                    <li>Bij een gemengd bestand blijven punten zichtbaar en staan vlakken standaard uit.</li>
                    <li>Kleur en geometriesoorten kies je tijdens het importeren.</li>
                    <li>Het tandwiel bevat alleen Laag verwijderen, met een bevestiging tegen per ongeluk wissen.</li>
                  </ul>
                  <ol className="text-xs text-gray-600 space-y-1 ml-4 mt-3 list-decimal">
                    <li>Houd je vinger op de gewenste kaartplek.</li>
                    <li>Kies <strong>Punt toevoegen</strong>.</li>
                    <li>Kies een laag, ook een geïmporteerde laag.</li>
                    <li>Vul naam, telefoonnummer en eventuele extra informatie in.</li>
                  </ol>
                </Section>

                {/* Vondsten */}
                <Section title="Vondsten Registreren" icon={<MapPin size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    Registreer je vondsten met locatie en details:
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
                    <li><strong>Long-press:</strong> Houd vinger op kaart → toevoegen → kies laag</li>
                    <li><strong>Vondstknop:</strong> optioneel via Menu → Knoppen op de kaart → Vondst toevoegen</li>
                    <li><strong>Velden:</strong> Type, materiaal, periode, diepte, conditie, gewicht</li>
                    <li><strong>Export:</strong> Excel, CSV, GeoJSON, GPX, KML</li>
                  </ul>
                  <p className="text-xs text-gray-500 mt-2">
                    Open Instellingen → Vondsten voor het dashboard en de exportknoppen. Vondsten worden altijd eerst lokaal op dit apparaat opgeslagen.
                  </p>
                </Section>

                {/* Routes */}
                <Section title="Routes Opnemen" icon={<Route size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    Zet Menu → Knoppen op de kaart → Route opnemen aan om een GPS-route op te nemen.
                  </p>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
                    <li>Tik op de groene routeknop om te starten; tik opnieuw om te pauzeren of hervatten.</li>
                    <li>Bekijk tijdens de opname tijd, afstand en gemiddelde snelheid.</li>
                    <li>Na stoppen geef je de route een naam en kun je hem direct als GPX exporteren.</li>
                    <li>Open het routedashboard om opgeslagen routes te bekijken, importeren, exporteren of verwijderen.</li>
                  </ul>
                </Section>

                {/* Cloud Sync */}
                <Section title="Cloud Sync" icon={<Cloud size={16} />}>
                  <p className="text-xs text-gray-600 mb-2">
                    Synchroniseer je data tussen apparaten met Google login:
                  </p>
                  <div className="space-y-2">
                    <div className="p-2 bg-green-50 rounded-lg">
                      <p className="text-xs text-green-700">
                        <strong>Wat wordt gesynchroniseerd:</strong><br/>
                        • Mijn Lagen (eigen punten)<br/>
                        • Vondsten registraties<br/>
                        • Opgeslagen routes<br/>
                        • Presets en algemene instellingen
                      </p>
                    </div>
                    <div className="p-2 bg-blue-50 rounded-lg">
                      <p className="text-xs text-blue-700">
                        <strong>Locatiegegevens:</strong> De losse GPS-positie wordt niet als geschiedenis bewaard. Locaties van vondsten en opgenomen routes worden wél opgeslagen en bij ingelogde cloud-sync gesynchroniseerd.
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    Gebruik Synchroniseren in het menu om lokale wijzigingen direct met je andere apparaten gelijk te trekken.
                  </p>
                </Section>

                {/* Settings and field mode */}
                <Section title="Instellingen en Veldmodus" icon={<Settings size={16} />}>
                  <ul className="text-xs text-gray-600 space-y-1 ml-4 list-disc">
                    <li><strong>Algemeen:</strong> kies de standaardkaart, schaalbalk, GPS-start, feedback en weerwidget.</li>
                    <li><strong>Veldmodus:</strong> hergebruikt eerder geladen kaarttegels en kan plaatsnamen tonen op luchtfoto, satelliet en historische kaarten.</li>
                    <li><strong>Lagen:</strong> beheer Mijn Lagen, importeer GeoJSON/KML/GPX en beheer presets.</li>
                    <li><strong>Vondsten:</strong> open het dashboard en exporteer je registraties.</li>
                  </ul>
                  <p className="text-xs text-gray-500 mt-2 italic">
                    Schakel vóór vertrek online door je werkgebied. Alleen gegevens die eerder zijn geladen, zijn later uit de lokale cache beschikbaar.
                  </p>
                </Section>

                {/* Monster Filter */}
                <Section title="Monument Filter" icon={<Filter size={16} />}>
                  <p className="text-xs text-gray-600">
                    Filter AMK monumenten op tijdsperiode. Handig om specifieke periodes te onderzoeken zoals de Romeinse tijd, Middeleeuwen of Bronstijd.
                  </p>
                </Section>

                {/* Exporteren */}
                <Section title="Kaart Exporteren" icon={<Printer size={16} />}>
                  <p className="text-xs text-gray-600">
                    Exporteer je huidige kaartweergave als PNG of JPEG, of open het afdrukvenster om te printen of als PDF op te slaan. Je kunt een titel toevoegen; datum en tijd worden automatisch vermeld.
                  </p>
                </Section>

                {/* Tips */}
                <section className="p-4 bg-gradient-to-br from-green-50 to-blue-50 rounded-xl">
                  <h3 className="text-sm font-semibold text-gray-800 mb-2">Tips voor gebruik</h3>
                  <ul className="text-xs text-gray-700 space-y-2">
                    <li className="flex items-start gap-2">
                      <ChevronRight size={12} className="text-green-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Detectie:</strong> Combineer AMK + Gewaspercelen + IKAW voor kansrijke locaties</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight size={12} className="text-green-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Terrein:</strong> AHN Hillshade toont grafheuvels, wallen en greppels</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight size={12} className="text-green-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Fossielen:</strong> Check Fossiel Hotspots + Geomorfologie voor oude zeebodems</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight size={12} className="text-green-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Historisch:</strong> TMK 1850 toont verdwenen structuren en oude wegen</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight size={12} className="text-green-500 flex-shrink-0 mt-0.5" />
                      <span><strong>Zonder login:</strong> Kaartgebruik, Mijn Lagen, vondsten en routes werken lokaal; alleen cloud-sync vereist een Google-account</span>
                    </li>
                  </ul>
                </section>

              </div>
    </AppWindow>
  )
}

// Helper components
function Section({ title, icon, children }: { title: string, icon?: React.ReactNode, children: React.ReactNode }) {
  return (
    <section>
      <h3 className="text-sm font-semibold text-gray-800 mb-2 flex items-center gap-2">
        {icon && <span className="text-blue-500">{icon}</span>}
        {title}
      </h3>
      {children}
    </section>
  )
}

function LocationGroup({ title, items }: { title: string, items: { icon: React.ReactNode, name: string, desc: string }[] }) {
  return (
    <div className="p-2 bg-gray-50 rounded-lg">
      <h4 className="text-xs font-semibold text-gray-600 mb-1.5">{title}</h4>
      <div className="space-y-1">
        {items.map((item, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-blue-500">{item.icon}</span>
            <span className="text-xs text-gray-700 font-medium">{item.name}</span>
            <span className="text-xs text-gray-400">- {item.desc}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function MenuItem({ icon, name, desc }: { icon: React.ReactNode, name: string, desc: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-500">{icon}</span>
      <span className="text-xs text-gray-700 font-medium">{name}</span>
      <span className="text-xs text-gray-400">- {desc}</span>
    </div>
  )
}

function LayerCategory({ name, items }: { name: string, items: string[] }) {
  return (
    <div className="p-2 bg-gray-50 rounded-lg">
      <h4 className="text-xs font-semibold text-gray-600 mb-1">{name}</h4>
      <div className="text-xs text-gray-500 space-y-0.5">
        {items.map((item, i) => (
          <div key={i}>{item}</div>
        ))}
      </div>
    </div>
  )
}
