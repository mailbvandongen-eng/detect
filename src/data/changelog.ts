export interface ChangeLogEntry {
  version: string
  date: string
  title: string
  changes: string[]
}

export const CHANGELOG: ChangeLogEntry[] = [
  {version: '2.65.1', date: '24 december 2026', title: 'ARCHIS: contactgegevens weg', changes: ['In sommige ARCHIS-omschrijvingen stonden telefoonnummers, adressen, mailadressen en namen van vinders. Die zijn weggehaald. De vondsten zelf zijn niet veranderd.', 'Zet je een ARCHIS-laag weer aan, dan haalt Detect het bestand één keer opnieuw op.']},
  {version: '2.65.0', date: '22 december 2026', title: 'Vertalen naar Nederlands', changes: ['Bij Noorse monumenten en bij Steentijd Telemark staat nu de knop Vertaal naar Nederlands. Tik erop en de Noorse beschrijving staat er in het Nederlands. Nog een tik toont de originele tekst.', 'Het vertalen is gratis, maar er is een daglimiet. Is die op, dan opent Google Translate met dezelfde tekst.', 'In Steentijd Telemark staan de perioden en soorten nu in het Nederlands, met de Noorse naam erachter, bijvoorbeeld Oudere steentijd, mesolithicum (Eldre steinalder).']},
  {version: '2.64.0', date: '22 december 2026', title: 'LiDAR Noorwegen', changes: ['In de map Noorwegen staan nu twee LiDAR-lagen van Kartverket: LiDAR NO (hillshade), het reliëf met schaduw, en LiDAR NO (lokaal reliëf), dat kleine hoogteverschillen zoals grafheuvels, kuilen en oude oevers duidelijk laat zien.', 'De hillshade dekt Zuid- en West-Noorwegen, met heel Telemark.']},
  {version: '2.63.0', date: '22 december 2026', title: 'Noorwegen: monumenten, grondsoort en steentijd Telemark', changes: ['Nieuwe map Noorwegen in Kaartlagen, met: Topokaart NO (de gedetailleerde kaart van Kartverket), Kulturminner NO (de Noorse monumentenkaart van Riksantikvaren, met ook vindplaatsen van losse vondsten), Beschermingszones NO en Løsmasser NO (de grondsoort in de bovenste meters, van NGU).', 'Tik op een monument voor naam, soort, bescherming, beschrijving en een link naar Kulturminnesøk. Tik op de grondsoortkaart voor de grondsoort, in het Nederlands uitgelegd.', 'Nieuwe vondstenlaag Steentijd Telemark: 1.701 plekken uit de steentijd, zoals woonplaatsen en losse vondsten. Met het filter (diamant) zoek je op soort, zoals geslepen bijlen, schachtgatbijlen, pijlpunten of vuursteen.', 'In Noorwegen is alles van vóór 1537 automatisch beschermd. Op en vlak naast beschermde monumenten mag je niet zoeken; de beschermingszones laten zien waar dat is.']},
  {version: '2.62.0', date: '22 december 2026', title: 'Vondst en toestemming in één keer', changes: ['Bij een nieuwe vondst zoekt Detect het perceel op die plek op. Heb je daar al toestemming, dan staat er meteen: Op toestemming van ... (met het perceel).', 'Staat het perceel nog niet in je toestemmingen, dan vraagt Detect: Heb je toestemming voor dit perceel? Bij Ja kies je een bestaande eigenaar of typ je een nieuwe naam (en telefoon). Het perceel komt dan meteen bij die toestemming. Bij Nee ga je gewoon verder.', 'Bij de vondst wordt bewaard op wiens toestemming hij gevonden is.', 'Een vondst komt nooit meer in de laag Toestemmingen. Heb je nog geen laag voor vondsten, dan maakt Detect de laag Vondsten.', 'Het vondstformulier ging soms twee keer open, waardoor een vondst dubbel kon worden opgeslagen. Dat is opgelost.', 'De lagen liggen nu in een logische volgorde: percelen onderop, dan routes, dan punten en vondsten, met je eigen plek en Meten bovenop.']},
  {version: '2.61.0', date: '22 december 2026', title: 'Meten zoals Google Maps', changes: ['Meten werkt nu als bij Google Maps: in het midden staat een vizier. Schuif de kaart tot het vizier op je beginpunt staat en tik op Punt. Schuif verder, en de afstand loopt mee tot het vizier.', 'Terug haalt het laatste punt weg, Wis begint opnieuw, en met het kruisje stop je. Tikken op de kaart zet ook een punt.']},
  {version: '2.60.0', date: '22 december 2026', title: 'Route opnemen werkt weer', changes: ['Zette je iPhone de app even weg, dan was de hele route kwijt. Nu loopt de opname gewoon door als je Detect weer opent.', 'Tijdens het opnemen blijft het scherm aan. Gaat het scherm uit, dan kan de iPhone geen plek meer doorgeven aan een web-app.', 'Stoppen slaat de route meteen op, zonder vragen. Een naam geven of als GPX opslaan kan later in Mijn routes.', 'Na opslaan staat alleen de nieuwste route op de kaart. Begin je een nieuwe, dan zie je ook de vorige: zo weet je waar je gebleven was. Oudere routes zet je aan met het oogje in Mijn routes; dan liggen ze over elkaar.', 'Routes staat nu ook in Kaartlagen bij je eigen lagen, met een knop naar Mijn routes.', 'Onnauwkeurige GPS-punten (meer dan 30 meter ernaast) worden overgeslagen.']},
  {version: '2.59.0', date: '22 december 2026', title: 'Opgeruimd: Tekenen, Presets en Weer weg', changes: ['De knop Tekenen is weg. Een punt zet je met lang drukken op de kaart, en percelen kies je via Toestemmingen. Wat je ooit getekend hebt, blijft gewoon staan.', 'De presetknop is weg: de carrousels Periode, Ondergrond en Archis doen dat werk. Reset en Ongedaan maken werken zoals altijd.', 'Weer en regenradar zijn weg.']},
  {version: '2.58.0', date: '22 december 2026', title: 'AMK doorzoeken is terug', changes: ['Staat er een AMK-laag aan, dan staat links weer de knop AMK doorzoeken (trechter). Typ een woord, zoals fibula of bouwvoor: de kaart toont alleen de monumenten waarin dat woord voorkomt. Zo zie je bijvoorbeeld waar de vindplaats in de bouwvoor zit of eronder.', 'Nieuw in dat venster: Toon als lijst. De lijst opent met hetzelfde woord. Tik op een monument voor de hele beschrijving, en op Toon op kaart om ernaartoe te gaan.']},
  {version: '2.57.0', date: '21 december 2026', title: 'Nieuwe laag: ARCHIS overig', changes: ['Nieuwe laag Overig onder Kaartlagen → Archeologische lagen → ARCHIS-vondsten: alles uit ARCHIS wat nog in geen andere laag stond. Bijvoorbeeld graven, bot, glazen armbanden, maalstenen, stenen bijlen uit de bronstijd, schepen en sporen zoals funderingen, grachten en waterputten. Samen 94.613 vondsten op 36.548 plekken.', 'Ook de 2.803 vindplaatsen die alleen in de oudste versie van ARCHIS (2002) stonden, zitten erin. In de pop-up staat dan "Alleen in ARCHIS 1".', 'Filteren werkt zoals bij de andere ARCHIS-lagen. De laag haalt zijn gegevens (ongeveer 9 MB) pas op als je hem aanzet.']},
  {version: '2.56.0', date: '21 december 2026', title: 'ARCHIS: eerlijke aantallen en proef Hulshorst', changes: ['9999 bij een ARCHIS-vondst is geen echt aantal: zo werd "veel, aantal onbekend" ingevuld. Detect toont nu die woorden. In het kaartje staat "en 2 andere vondsten" in plaats van "(+2)".', 'Proef Hulshorst: tik op een steentijdvindplaats rond Hulshorst en open de details. Je ziet de literatuur, de documentatie en de rapporten in de buurt (tot 1,5 km), met een link naar het rapport en de pdf.']},
  {version: '2.55.3', date: '19 december 2026', title: 'Periode op de computer, knop App vernieuwen', changes: ['Op de computer kon de oude Periode-knop met zeven perioden blijven staan, ook na bijwerken. Detect herkent die oude lijst nu aan de perioden zelf en zet hem om naar Metaaldetectie en Steentijd. De oude lijst blijft bewaard op de achtergrond.', 'Onder het versienummer in het menu staat weer de knop App vernieuwen. Die laadt de app opnieuw van de site. Je lagen, instellingen en inlog blijven staan.']},
  {version: '2.55.2', date: '19 december 2026', title: 'Pop-up bestemmingsplan veel sneller', changes: ['Een tik op een vlak uit een bestemmingsplan duurde ongeveer 10 seconden. Detect haalde voor de plannaam ook de omtrek van alle plannen op die plek op, ook van landelijke plannen voor heel Nederland: ruim 30 MB. Nu alleen de namen: de pop-up staat er in 1 à 2 seconden.', 'Hetzelfde plan staat niet meer twee keer in de pop-up.']},
  {version: '2.55.1', date: '19 december 2026', title: 'Nieuwe Periode-knop ook op de computer', changes: ['Op een computer zonder inlog bleef de oude Periode-knop staan, met zeven perioden. Nu krijgt elk toestel de nieuwe indeling: Metaaldetectie en Steentijd. Je oude indeling blijft bewaard op de achtergrond.']},
  {version: '2.55.0', date: '19 december 2026', title: 'Verder inzoomen', changes: ['Je kunt nu twee stappen verder inzoomen, tot een schaalbalk van ongeveer 5 meter (eerst 20 meter).', 'De luchtfoto van Nederland wordt daarbij echt scherper: je ziet losse paaltjes, greppels en sporen in het gras. Andere kaarten, zoals de lichte kaart en de LiDAR, worden alleen groter.']},
  {version: '2.54.2', date: '19 december 2026', title: 'Bestemmingsplannen op de goede plek', changes: ['De lagen uit bestemmingsplannen (archeologie niveau 1 tot en met 7, verwachtingen en cultuurhistorie) lagen uitgezoomd op de verkeerde plek: bij elke zoomstap zag je andere vlakken. Nu liggen ze bij elke zoomstap op dezelfde, juiste plek.']},
  {version: '2.54.1', date: '19 december 2026', title: 'Altijd een schone start', changes: ['Detect start nu altijd met de lichte kaart en alleen de knoppen. Vondstenlagen (ook ARCHIS), imports en eigen lagen die de vorige keer aan stonden, blijven uit tot je ze zelf aanzet. De lagen zelf blijven bewaard.', 'De instelling Standaardkaart is weg: de start is altijd de lichte kaart.']},
  {version: '2.54.0', date: '18 december 2026', title: 'Bestemmingsplannen: elke waarde een eigen laag', changes: ['Onder Archeologische verwachtingen staat nu het mapje Bestemmingsplannen met losse lagen: archeologie niveau 1 tot en met 6, niveau 7 en hoger, hoge, middelhoge en lage verwachting, zonder niveau, en cultuurhistorie (zoals Cultuurhistorisch waardevol ensemble).', 'Elke laag heeft een eigen, duidelijk andere kleur; het bolletje voor de naam laat zien welke. Zet aan wat je nodig hebt.', 'Ontwerpen en oude plannen staan er echt niet meer in; in de vorige versie werden ze soms toch getekend. Een vlak met een niveau krijgt geen grijze laag meer over zich heen.']},
  {version: '2.53.1', date: '18 december 2026', title: 'Archeologie in bestemmingsplannen ook verder uitgezoomd', changes: ['De laag Archeologie in bestemmingsplannen bleef leeg tot je ver ingezoomd was. Nu zie je hem al vanaf ongeveer 2 km schaal.']},
  {version: '2.53.0', date: '18 december 2026', title: 'Topotijdreis en AHN2', changes: ['Nieuwe historische kaart Topotijdreis: de topografische kaarten van 1815 tot 2015 (89 jaren). Kies het jaar met de jaarknop rechtsonder, net als bij de luchtfoto. Zo zie je waar boerderijen, paden en sloten lagen die nu weg zijn.', 'TMK 1850 en Bonnebladen 1900 komen nu ook van Topotijdreis: je kunt verder inzoomen dan eerst. Bij deze oude kaarten wordt het dieper ingezoomd wel groter, niet scherper; de kaarten vanaf ongeveer 1950 blijven scherp.', 'Nieuwe laag AHN2 Multi-Hillshade (2007–2012) onder Hillshade & LiDAR: de oudere LiDAR, om reliëf te zien dat sindsdien is weggeploegd of afgegraven.']},
  {version: '2.52.0', date: '17 december 2026', title: 'Archeologie in bestemmingsplannen', changes: ['Nieuwe laag Archeologie in bestemmingsplannen onder Archeologische verwachtingen: alle vlakken Waarde - Archeologie uit de bestemmingsplannen van heel Nederland, zoals in Regels op de kaart van het Omgevingsloket.', 'Kleur per niveau: niveau 1 (vaak het AMK-terrein) donkerrood, hogere niveaus steeds lichter, vlakken zonder niveau grijs. Ontwerpen en oude plannen staan er niet in.', 'Tik op een vlak voor de naam zoals de gemeente hem schrijft, het plan, de status en een link naar de regels. De laag verschijnt als je ingezoomd bent.', 'Regels uit omgevingsplannen van na 2024 staan hier nog niet in.']},
  {version: '2.51.0', date: '16 december 2026', title: 'LiDAR Brussel 2021', changes: ['Nieuwe laag LiDAR Brussel 50cm (hillshade) onder Kaartlagen → Hillshade & LiDAR → België. Gemaakt uit de LiDAR-vlucht boven het Brussels Gewest van 9 oktober 2021: nieuwer dan de Vlaamse LiDAR (2013–2015) die daar ook ligt.', 'Een tik op de kaart laat de vliegdatum zien.']},
  {version: '2.50.0', date: '16 december 2026', title: 'Sitemap', changes: ['Op detectapp.nl/?sitemap staat een overzicht van heel Detect: het kaartscherm met genummerde knoppen, en per knop wat hij doet en wat er opent, met een plaatje van elk scherm. Tik op een plaatje om het groot te zien.', 'Bedoeld voor de vormgever, naast de stijlpagina. Licht en donker; in- en uitzoomen mag. De pagina verandert niets aan je instellingen of gegevens.']},
  {version: '2.49.0', date: '16 december 2026', title: 'Stijlpagina voor de huisstijl', changes: ['Op detectapp.nl/?stijl staan alle onderdelen van Detect naast elkaar: kleuren, letters, vensters, knoppen, kaartknoppen, pop-ups, de kleurkiezer en meldingen. Wissel er tussen licht en donker, de vier thema’s en de tekstgrootte.', 'Bedoeld voor de vormgever: hij kan de huisstijl zo in één keer op zijn eigen telefoon beoordelen. De pagina verandert niets aan je instellingen of gegevens.']},
  {version: '2.48.0', date: '16 december 2026', title: 'Eigen kleur voor je lagen', changes: ['Bij een eigen laag kies je nu elke kleur: tik op het bolletje voor de vaste kleuren, lichte en donkere tinten en een kleurvlak met regenboog. Of typ een kleurcode, zoals #2563EB.', 'Met de schuif Vlakken bepaal je hoe vol de percelen van een toestemming en je getekende vlakken gekleurd zijn: van alleen de rand (0%) tot vol gekleurd (100%). Bestaande lagen blijven zoals ze waren (25%).', 'Kleur en vlakken stel je in bij de laaginstellingen, bij Nieuwe laag en in het toestemmingsvenster. Ze gaan mee met je cloud-sync en met een laag die je deelt met je buddy.']},
  {version: '2.47.0', date: '14 december 2026', title: 'Periode, Ondergrond en nieuw: Archis', changes: ['Periode heeft nu twee standen: Metaaldetectie (lichte kaart met AMK, Romeinse wegen en gewaspercelen) en Steentijd (hunebedden, grafheuvels, terpen en alle stuifzandlagen).', 'Ondergrond wisselt tussen Geomorfologie, Reliëf (geomorfologie, hoogtekaart en LiDAR), LiDAR en Hoogte.', 'Nieuw: de knop Archis (amfoor, boven Periode). Per tik: Metaal, Steentijd, Metaal + scherven, en Steentijd + scherven + metaal. Alle ARCHIS-vondsten van Nederland.', 'Aanpassen gaat zoals eerst (lang drukken, potlood), maar blijft pas bewaard met Opslaan. Met Annuleren gaat alles terug. Pijltjes en Terug naar standaard zijn weg; met + maak je nog steeds een nieuwe stand. Je vorige eigen standen zijn bewaard op de achtergrond.']},
  {version: '2.46.2', date: '14 december 2026', title: 'Nieuw icoon', changes: ['Het icoon van Detect is nu de gouden munt op donkere aarde, zoals je hem in de grond vindt. Eerst stond de munt op wit.', 'Staat Detect al op je beginscherm? Zet de app er dan opnieuw op om het nieuwe icoon te zien. Je lagen, presets en inlog blijven bewaard.']},
  {version: '2.46.1', date: '13 december 2026', title: 'Knoppen onderaan verwisseld', changes: ['Reset staat nu linksonder en de locatieknop rechtsonder, op gelijke hoogte. Periode (zandloper) en Ondergrond (berg) staan daar direct boven, ook op gelijke hoogte. De vondstendiamant blijft direct boven Periode.', 'De knop AMK doorzoeken is tijdelijk uit beeld. De functie blijft bestaan.', 'Lang drukken op Periode of Ondergrond selecteert geen tekst meer en toont geen Kopieer-balk van iOS. Zoekvelden werken gewoon.']},
  {version: '2.46.0', date: '13 december 2026', title: 'Eigen carrousels', changes: ['De knoppen Periode (zandloper) en Ondergrond (berg) hebben geen tekst meer, alleen het icoon. Staat de carrousel aan, dan is de knop gekleurd met een wit stipje. Tik, veeg en houd-ingedrukt werken nog zoals je gewend bent.', 'Houd een knop ingedrukt voor het beheervenster: kies een stand of Uit, zet standen in een andere volgorde, geef ze een andere naam, haal ze weg en voeg er met + een toe (leeg, of de kaart zoals hij nu is).', 'Open een stand met het potlood en maak hem zelf: met + voeg je elke Detect-laag toe, ook de ARCHIS-vondstenlagen (met periodefilter) en je eigen imports. Stel per laag de transparantie in, haal een laag weg en kies eventueel een basiskaart bij de stand. Terug naar standaard zet de hele carrousel terug. Alles kun je ongedaan maken.', 'Je eigen carrousels worden bewaard en staan ook op je andere toestellen als je bent ingelogd. Je eigen versies uit 2.44 en 2.45 zijn netjes overgenomen in de nieuwe stand.', 'Periode staat nu linksonder en Ondergrond rechtsonder, op gelijke hoogte. De vondstendiamant staat direct boven Periode.', 'Tijdelijk uit beeld: de presetknop en de monumentenzoeker in de zoekbalk. De carrousels nemen hun taak over. Je presets blijven bewaard.']},
  {version: '2.45.0', date: '13 december 2026', title: 'Ondergrondknop', changes: ['Nieuw: de knop met de berg rechtsonder, boven de transparantieknop. Tik voor de volgende stand van de ondergrond: Reliëf, LiDAR, Hoogte, Geomorf., Bodem, Stuifzand en Veen. De naam staat op de knop.', 'Reliëf is geomorfologie, AHN Multi-Hillshade en hoogtekaart over elkaar, alle half doorzichtig. LiDAR is alleen AHN Multi-Hillshade, Hoogte alleen de hoogtekaart. Geomorf. en Bodem leggen de geomorfologische kaart of de bodemkaart over een lichte hillshade. Stuifzand toont actief, gefixeerd, relict en rond 1900 over de hillshade. Veen toont de veengebieden met de bodemkaart.', 'De knop werkt net als de periodeknop: veeg voor vorige of volgende, houd ingedrukt voor een lijst met Uit en alle standen, en bewaar je eigen versie met Opslaan als mijn ... (met Terug naar standaard). Uit zet terug wat er stond.', 'Ondergrond en Periode hinderen elkaar niet. Ondergrond verandert alleen de lagen onder de vondsten (reliëf, bodem, stuifzand, veen); Periode alleen de vondsten, monumenten en kaarten van een tijd. Een preset kiezen of Reset zet beide knoppen uit.']},
  {version: '2.44.0', date: '13 december 2026', title: 'Periodeknop', changes: ['Nieuw: de knop met het zandlopertje linksonder. Tik en je krijgt de volgende periode: Steentijd, Bronstijd, IJzertijd, Romeins, Vroege ME, Late ME en Nieuwe tijd, en daarna weer Steentijd. De naam van de periode staat op de knop.', 'Per periode zet Detect vanzelf de juiste lagen aan. Dat zijn de ARCHIS-vondsten van die periode (steentijd, metaal, aardewerk en verbrand bot, gefilterd op die periode), de monumenten en een kaart van die tijd: de paleokaart, actief stuifzand, hunebedden, grafheuvels, Romeinse wegen en forten, kastelen of de kaarten van 1850 en 1900.', 'Veeg over de knop naar rechts voor de vorige periode, naar links voor de volgende. Houd de knop ingedrukt voor een lijst, met Uit en alle perioden.', 'Pas je de lagen of de transparantie aan? Kies in de lijst Opslaan als mijn ...: daarna krijg je bij die periode jouw eigen versie. Met Terug naar standaard haal je de oorspronkelijke weer terug. Je eigen versies gaan mee naar je andere toestellen als je bent ingelogd.', 'Uit zet alles terug zoals het stond voordat je de knop gebruikte. Een preset kiezen of Reset zet de knop ook uit.', 'Lagen die de volgende periode niet nodig heeft, gaan uit en geven hun geheugen terug. Je eigen imports en presets blijven ongemoeid.']},
  {version: '2.43.0', date: '13 december 2026', title: 'Nieuwe presets Metaal en Steentijd', changes: ['Nieuwe preset Metaal: alle metaalvondsten uit ARCHIS (heel Nederland) op de luchtfoto, met geomorfologie, monumenten en Romeinse wegen eronder.', 'Nieuwe preset Steentijd: actief stuifzand, steentijdvondsten uit ARCHIS, monumenten en geomorfologie op de lichte kaart. De geomorfologie is wat doorzichtig, zodat het stuifzand en de vondsten goed te zien zijn.', 'De vondstenlagen uit ARCHIS laden pas als je de preset kiest. Kies je daarna een andere preset of Reset, dan gaan ze weer uit en geeft Detect het geheugen terug. Ongedaan maken zet ze ook terug.', 'De presets Frankrijk historie en Vakantie-onderzoek FR staan tijdelijk niet in de lijst. De Franse lagen zelf staan nog gewoon onder Kaartlagen, en je eigen presets blijven zoals ze waren.']},
  {version: '2.42.0', date: '13 december 2026', title: 'Stuifzand en ARCHIS-vondsten als vaste lagen', changes: ['Nieuw onder Kaartlagen → Terrein & Bodem → Stuifzand: actief stuifzand, gefixeerd (vastgelegd of bebost) stuifzand, stuifzandrelict (verdwenen stuifzand) en stuifzand rond 1900. De kleuren zijn dezelfde als in de Steentijdatlas.', 'Tik op een vlak voor de naam, de soort, de grootte, de bewijsstatus en een knop Open in Steentijdatlas. De gegevens komen uit de Steentijdatlas. Is die even niet bereikbaar, dan gebruikt Detect de laatste kopie op je toestel.', 'Nieuw onder Kaartlagen → Archeologische lagen → ARCHIS-vondsten (heel Nederland): steentijd, metaal, aardewerk oud, aardewerk nieuw en verbrand bot. Je hoeft niets meer te importeren.', 'Verbrand bot is nieuw: crematieresten en verbrand bot uit ARCHIS, ook als dat alleen in de toelichting staat.', 'De lagen halen hun gegevens pas op als je ze aanzet. Daarna blijven ze op je toestel bewaard, dus de tweede keer gaat het snel. Staat alles uit, dan kost het niets.', 'Uitgezoomd zie je bollen: hoe groter de bol, hoe meer vindplekken. Vanaf zoomniveau 9 zie je elke vindplek als punt. Zo blijft de kaart soepel op de iPhone.', 'Het filter (edelsteenknop) en de popup werken zoals bij je eigen lagen. Heb je hetzelfde bestand al geïmporteerd, dan telt alleen jouw import mee, zodat er geen dubbele punten staan.']},
  {version: '2.41.0', date: '13 december 2026', title: 'Vondstenlagen op al je toestellen', changes: ['Ben je ingelogd met je Google-account, dan staan je vondstenlagen voortaan op al je toestellen en browsers. Importeer je een laag op de computer, dan verschijnt hij ook op je iPhone (eerst uitgevinkt, zodat de kaart rustig blijft).', 'Lagen die je al had geïmporteerd, gaan vanzelf mee zodra je ingelogd bent. Hetzelfde bestand op twee toestellen geïmporteerd? Dan blijft het één laag.', 'Verwijder je een laag, dan verdwijnt hij op al je toestellen. Het filter stel je per toestel in.', 'Stoppen met delen haalt alleen de anderen weg; op je eigen toestellen blijft de laag staan.']},
  {version: '2.40.0', date: '13 december 2026', title: 'Vondstenlagen delen', changes: ['Grote vondstenlagen kun je nu delen met een Google-account, net als je eigen lagen. Open Kaartlagen → Imports, tik bij de laag op het instellingenknopje en vul bij Delen het adres in.', 'De ander krijgt de laag vanzelf onder Imports, alleen om te bekijken. Het filter stelt ieder zelf in. Werk je de laag bij of stop je met delen, dan zie je dat bij de ander ook.', 'Het bestand gaat gecomprimeerd en afgeschermd naar de cloud van Detect: alleen jij en de mensen met wie je deelt kunnen erbij.']},
  {version: '2.39.0', date: '12 december 2026', title: 'Grote vondstenlagen met filter', changes: ['Je kunt nu grote vondstenlagen importeren, zoals de ARCHIS-vondsten per provincie: tienduizenden vondsten in één laag. Importeren gaat zoals altijd via Kaartlagen → Importeren; de laag staat daarna onder Imports.', 'Met de nieuwe knop met de edelsteen filter je de vondsten: op periode, materiaal en soort voorwerp, of met een zoekwoord. Snelkeuzes zijn er voor munten, gouden munten, tremissen, fibulae, goud, zilver en alle metaal. Bij elke keuze zie je hoeveel vondsten er zijn.', 'Tik op een punt voor alle vondsten op die plek, met periode, materiaal, diepte, beschrijving en hoe precies de plek bekend is. Vondsten die bij je filter passen staan bovenaan.', 'De laag en je filter blijven bewaard op dit toestel, ook na herladen of bijwerken.']},
  {version: '2.38.1', date: '12 december 2026', title: 'RAAP 35 weer uit Vondsten en locaties', changes: ['Versie 2.38.0 zette de vindplaatsen uit RAAP-rapport 35 automatisch in je laag Vondsten en locaties. Die punten worden nu weer weggehaald; je eigen vondsten blijven staan.', 'RAAP 35 is voortaan een los kaartbestand dat je zelf importeert via Kaartlagen → Importeren, en dat je kunt doorsturen.']},
  {version: '2.37.1', date: '7 december 2026', title: 'Wit scherm in Chrome en knoppen onderaan', changes: ['detectapp.nl opent nu altijd beveiligd (https). Via Chrome op de iPhone bleef het scherm wit.', 'In de app op het beginscherm staan de knoppen onderaan weer helemaal in beeld, boven de thuisbalk van de iPhone.']},
  {version: '2.37.0', date: '7 december 2026', title: 'Altijd de nieuwste AHN', changes: ['De AHN-lagen (Hillshade, Multi-Hillshade, Hoogtekaart Kleur en Hillshade Kleur) tonen nu overal de nieuwste LiDAR: AHN6 in het noordoosten (voorjaar 2025), AHN5 in de rest van het land (2022–2024), en AHN4 alleen waar nog niets nieuwers is. Ze heten daarom AHN in plaats van AHN4.', 'Detect laadt per kaartbeeld alleen de versie die er ligt; een oudere alleen waar de nieuwe ophoudt.', 'De popup zegt welke AHN er op die plek ligt en wanneer die gevlogen is. Elke maand kijkt Detect waar nieuwe AHN bij is gekomen.']},
  {version: '2.36.1', date: '7 december 2026', title: 'Bijwerken in één tik', changes: ['Staat er een nieuwe versie online, dan krijgt de menuknop een oranje bolletje. Open het menu en tik bovenaan op Nieuwe versie · bijwerken. Klaar.', 'Detect ziet een nieuwe versie nu ook als de telefoon die nog niet zelf heeft opgehaald.', 'App vernieuwen en Appbestanden opnieuw laden in Instellingen zijn weg. Het blauwe bolletje is ook weg; nieuwe wijzigingen zie je bij Wijzigingen in het menu.']},
  {version: '2.36.0', date: '7 december 2026', title: 'Contact met de maker', changes: ['Onderaan het menu staat Contact met de maker: Bob van Dongen, met e-mail, WhatsApp en bellen. Voor vragen, storingen en verzoeken.', 'De knoppen Meld een bug in Info en Instellingen zijn weg.']},
  {version: '2.35.0', date: '7 december 2026', title: 'Wanneer is de LiDAR gevlogen?', changes: ['Staat een AHN4-laag of een LiDAR-laag van Vlaanderen aan, dan zie je bij een tik op de kaart onderin de popup wanneer die plek gevlogen is.', 'Nederland: per kaartblad van 5 bij 6,25 km, uit de meetgegevens van de AHN4-puntenwolk (2019–2022). Is een deel later opnieuw gevlogen, dan staat er tussen welke maanden.', 'Vlaanderen: de vliegdag per gebied van Digitaal Vlaanderen (2013–2015).']},
  {version: '2.34.0', date: '7 december 2026', title: 'Gemeentelijke verwachtingskaarten', changes: ['Nieuwe laag Gemeentelijke verwachtingen onder Archeologische verwachtingen: de archeologische verwachtingskaarten van gemeenten die ze openbaar maken. Nu: Eindhoven, Ede, Nijmegen, Utrecht, Den Haag, Delft, Hilversum, Assen, Walcheren, Hulst, Sluis en Schouwen-Duiveland.', 'Alle gemeenten in dezelfde kleuren: paars bekende waarde, rood hoog, oranje middelhoog, geel laag, grijs geen verwachting. Tik op een vlak voor de omschrijving van de gemeente en, als die er is, de regel vanaf welke diepte en oppervlakte onderzoek nodig is.', 'De laag verschijnt vanaf stadsniveau en laadt alleen het stuk dat in beeld is. Een landelijke kaart van alle gemeenten bestaat niet; andere gemeenten publiceren hun kaart alleen als pdf.']},
  {version: '2.33.124', date: '6 december 2026', title: 'Namen op de luchtfoto beter leesbaar', changes: ['Plaats-, straat- en waternamen op de luchtfoto en satellietkaart zijn nu witte letters met een scherpe donkere rand. Eerder waren het grijze letters met een vage witte rand, die op de luchtfoto bijna wegvielen.', 'Wegnummers op hun schildje blijven zwart op wit.']},
  {version: '2.33.122', date: '30 november 2026', title: 'Toestemmingen met kadastrale percelen', changes: ['Houd een perceel lang ingedrukt en kies Toestemming toevoegen. Tik alle percelen van dezelfde boer aan en vul naam, telefoon en notitie in.', 'Menu → Toestemmingen toont alle eigenaren met aantal percelen en hectares, een belknop en een knop om percelen aan te passen. Een tik op een eigenaar laat al zijn percelen geel oplichten.', 'Een tik op een perceel opent de toestemming met bellen, Bewerken en Percelen. De perceelgrenzen komen live van het Kadaster; de laag blijft klein, zodat hij gesynchroniseerd en met Linda gedeeld kan worden.']},
  {version: '2.33.121', date: '30 november 2026', title: 'Luchtfoto België', changes: ['Nieuwe basiskaart Luchtfoto (BE): de nieuwste luchtfoto van Vlaanderen en van Wallonië, met straat- en plaatsnamen. Buiten België ligt de wereldsatelliet eronder.']},
  {version: '2.33.120', date: '30 november 2026', title: 'LiDAR voor België, Duitsland en Engeland', changes: ['Onder Kaartlagen → Hillshade & LiDAR staan nu ook België (Vlaanderen 25 cm hillshade en skyview, Wallonië 50 cm), Duitsland (Noordrijn-Westfalen 1 m, Beieren 1 m en een grover reliëf voor heel Duitsland) en Engeland (1 m).', 'Alle lagen komen van de officiële open diensten van die landen en staan in de transparantieregelaar.']},
  {version: '2.33.119', date: '16 november 2026', title: 'iPhone-aanpassing teruggedraaid', changes: ['De aanpassing Zuiniger op de iPhone (2.33.117) is teruggedraaid: hoogtekaart, Hillshade Kleur en LiDAR zijn weer op volle schermscherpte en de kaart draait in rijmodus weer direct mee. Presets en andere wijzigingen blijven zoals ze waren.']},
  {version: '2.33.118', date: '16 november 2026', title: 'Detectie op de luchtfoto, basiskaart uit de regelaar', changes: ['Detectie gebruikt standaard de luchtfoto NL als basiskaart. Je opgeslagen Detectie wordt eenmalig bijgewerkt.', 'Basiskaarten staan niet meer in de transparantieregelaar; ze zijn altijd volledig zichtbaar.']},
  {version: '2.33.117', date: '16 november 2026', title: 'Zuiniger op de iPhone', changes: ['Hoogtekaart, Hillshade Kleur en LiDAR worden op schermresolutie opgehaald in plaats van 3x. Op een iPhone was elk beeld ruim 10 miljoen pixels; nu ongeveer 1 miljoen. Dat moet voorkomen dat Safari Detect in de auto afsluit en de telefoon warm wordt.', 'De kaart tekent op hooguit 2x scherpte en draait in rijmodus alleen mee bij een richtingsverandering van minstens 2 graden, hooguit 4 keer per seconde.']},
  {version: '2.33.116', date: '15 november 2026', title: 'Nieuwe indeling presets', changes: ['Detectie is nu licht: lichte kaart met geomorfologie, monumenten en Romeinse wegen. Geschikt voor onderweg.', 'Nieuwe presets LiDAR (AHN4 Multi-Hillshade 50 cm) en Hoogtekaart (AHN4 Hoogtekaart Kleur), elk op de lichte kaart met monumenten en Romeinse wegen.', 'Nieuwe preset Thuisonderzoek: luchtfoto met hoogtekaart en LiDAR, monumenten en Romeinse wegen.', 'De preset Hoogte & LiDAR is vervangen door deze presets. Je opgeslagen Detectie wordt eenmalig vervangen door de nieuwe versie.']},
  {version: '2.33.115', date: '9 november 2026', title: 'Nieuwe versie zichtbaar in het menu', changes: ['Staat er een nieuwe versie klaar, dan krijgt de menuknop een oranje stipje en staat bovenaan het menu Nieuwe versie klaar. Eén tik vernieuwt Detect.', 'Detect herlaadt nooit vanzelf; tijdens een route-opname of invoer wordt vernieuwen tegengehouden met een melding.', 'Detect controleert ook elk halfuur op een nieuwe versie zolang de app open is.']},
  {version: '2.33.114', date: '7 november 2026', title: 'Onderkant netjes uitgelijnd', changes: ['Het i-knopje voor kaartbronnen is weg. De bronvermelding staat in Info & handleiding onder Databronnen & Licenties.', 'De schaalbalk staat linksonder naast de resetknop, op één lijn met de onderste knoppen. De melding Kaart gereset staat op de hoogte van de presetknop.', 'Romeinse wegen staan niet meer in de transparantieregelaar; die zet je gewoon aan of uit.']},
  {version: '2.33.113', date: '7 november 2026', title: 'Basiskaart in de transparantieregelaar', changes: ['De basiskaart staat onderaan de transparantieregelaar zodra er een laag overheen ligt. Zo maak je bijvoorbeeld de luchtfoto lichter, zodat de lagen erboven beter leesbaar zijn.', 'Presets onthouden de transparantie van de basiskaart. Reset zet de basiskaart weer op 100%.', 'Een laag die je aanzet staat direct in de regelaar, ook als hij nog laadt (zoals de fossielenlagen, die hun gegevens live ophalen).']},
  {version: '2.33.112', date: '7 november 2026', title: 'Dordogne voorbereid: geologie met legenda en Vakantie-onderzoek FR', changes: ['Geologie met eenheid en legenda per tik werkt nu in de hele Dordogne, de Lot en de Lot-et-Garonne. BRGM heeft voor de Dordogne en de Lot-et-Garonne geen geharmoniseerde kaart; Detect tekent daar de officiële BRGM-vlakken zelf (vanaf ingezoomd niveau).', 'Nieuwe laag Geologie kaartbladen FR (origineel) voor de rest van Frankrijk; de kleuren verschillen daar per kaartblad.', 'Nieuwe sjabloon-preset Vakantie-onderzoek FR: geologie, LiDAR HD, waterlopen, oude bossen, monuments historiques, INRAP-sites en Romeinse wegen. Ga naar je bestemming en sla via Preset toevoegen een eigen kopie op met Locatie & zoom onthouden.']},
  {version: '2.33.111', date: '7 november 2026', title: 'Thédirac-preset verwijderd', changes: ['De preset Thédirac 2026 is verwijderd; de vakantie is voorbij. Alle Franse onderzoekslagen blijven beschikbaar in Kaartlagen → Frankrijk.', 'Frankrijk historie springt niet meer naar Thédirac, maar blijft op de plek waar je kijkt.']},
  {version: '2.33.110', date: '7 november 2026', title: 'Hoogte & LiDAR, Frankrijk historie en geologie met legenda', changes: ['Hoogtekaart en LiDAR zijn samengevoegd tot de preset Hoogte & LiDAR op de lichte kaart. Beide lagen zijn apart regelbaar.', 'AMK-monumenten en Romeinse wegen staan in alle Nederlandse presets altijd aan.', 'Nieuwe preset Frankrijk historie: luchtfoto 1950–1965, IGN-kaart 1950, État-major, Carte de Cassini en het Napoleontisch kadaster, met de BRGM-bodemkaart erover.', 'De Franse bodemkaart toont nu de geharmoniseerde BRGM-kaart. Een tik rond Thédirac geeft de geologische eenheid met kleur, omschrijving en de legenda van het hele gebied. Dat werkte eerder niet, omdat de BRGM-dienst geen eenheid teruggeeft.']},
  {version: '2.33.109', date: '7 november 2026', title: 'Vaste laagvolgorde en nieuwe Detectie', changes: ['Lagen liggen altijd in dezelfde volgorde op de kaart, hoe je ze ook aanzet: punten en lijnen bovenop, dan kadaster, geomorfologie, bodem, Hillshade Kleur, LiDAR, hoogtekaart en historische kaarten.', 'De transparantieregelaar toont de lagen in precies die volgorde, de bovenste laag bovenaan.', 'Detectie is teruggebracht tot de basis: luchtfoto, AMK, Romeinse wegen, geomorfologie boven Hillshade Kleur, en LiDAR. UIKAV, parken, speeltuinen en strandjes zijn eruit. Je opgeslagen Detectie wordt eenmalig vervangen; een onthouden kaartbeeld blijft.']},
  {version: '2.33.108', date: '6 november 2026', title: 'Hillshade Kleur zonder blokken', changes: ['AHN4 Hillshade Kleur bouwt niet meer op in blokken met verschillende kleuren. De kleuren lopen nu over het hele kaartbeeld door, met dezelfde schaduwwerking.']},
  {version: '2.33.107', date: '6 november 2026', title: 'Monumenten zoeken vanuit de zoekbalk', changes: ['In de zoekbalk zit nu een monumentknop: je zoekterm gaat direct mee naar Zoek in monumenten. Vind je geen adres, dan staat de link er ook. Het menu-item is daarom vervallen.', 'De knoppen voor transparantie en jaarkeuze hebben dezelfde vorm als de andere kaartknoppen.', 'Nieuwe kaartlagen starten automatisch uit en doen direct mee met reset, zoeken en Actief. Zes lagen die daar nog ontbraken doen nu ook mee.', 'Achter de schermen is de kaartinformatie opgesplitst in kleinere onderdelen; er verandert niets aan wat je ziet.']},
  {version: '2.33.106', date: '6 november 2026', title: 'Overzichtelijker menu, lagen en presets', changes: ['De menuknop heeft nu een menu-icoon. Het menu is ingedeeld in Account, Openen, Knoppen op de kaart en Vensters; het versienummer staat onderaan.', 'Kaartlagen heeft bovenaan een zoekveld en een inklapbaar blok Actief met alle lagen die aan staan. Eigen lagen en imports staan nu onderaan.', 'Bij de basiskaart kies je met rondjes, want er staat er altijd één aan. TMK 1850 en Bonnebladen staan apart als historische kaarten.', 'Het tellertje bij een themagroep zet met één tik alle lagen van die groep uit. Groepen kunnen niet meer per ongeluk in één keer helemaal aan; de Frankrijk-hoofdschakelaar blijft.', 'Presets kies je met één tik op de naam. Opslaan, naam en locatie aanpassen en de lijst zitten achter de knop ⋯.', 'Na Reset kun je een paar seconden lang Ongedaan maken kiezen; je lagen en kaartpositie komen dan terug.']},
  {version: '2.33.105', date: '6 november 2026', title: 'Vaste plek voor elke knop', changes: ['Alle kaartknoppen volgen één vast schema. Staat een knop uit of is hij niet nodig, dan schuiven de andere knoppen netjes door; er blijven geen gaten meer over.', 'De knoppen voor in- en uitzoomen zijn verwijderd. Zoomen gaat met twee vingers of dubbeltikken. GPS staat nu rechtsonder in de hoek.', 'Kaartbronnen zit niet meer over de uitzoomknop heen, maar staat als klein i-knopje naast de resetknop.', 'Bij het opstarten opent hoogstens één venster. Nieuwe wijzigingen zie je aan een blauw stipje op de menuknop en het label Nieuw bij Wijzigingen.', 'De uitleg Hoe werkt Detect? toont weer precies de knoppen die op het scherm staan, per schermhoek.']},
  {version: '2.33.104', date: '13 oktober 2026', title: 'Geologie Frankrijk en versie direct zichtbaar', changes: ['Het actuele versienummer staat onderaan het menu en opent met één tik het wijzigingsoverzicht.', 'BRGM-geologie vraagt nu de geologische eenheid op via twee toegangspunten en biedt de legenda direct in de kaartpopup.', 'Bij een tijdelijke storing wordt de kaartlaag niet uitgezet; bij een nieuwe klik wordt de informatie opnieuw opgehaald.']},
  {version: '2.33.103', date: '22 oktober 2026', title: 'Google-login hersteld op iPhone', changes: ['Google-inloggen werkt weer in iPhone- en iPad-browsers met Safari.']},
  {version: '2.33.102', date: '17 oktober 2026', title: 'Meer historische kaarten voor Frankrijk', changes: ['Luchtfoto’s 1950–1965, IGN-kaart 1950 en État-major 1820–1866 staan bij Frankrijk → Historische kaarten, samen met Cassini.', 'Napoleontisch kadaster Lot geeft klikbare gemeentepunten naar de officiële archiefbladen; het is geen doorlopende kaartoverlay.', 'Alle vier zijn toegevoegd aan Thédirac, ook aan bestaande opgeslagen presets. Opgeslagen wijzigingen daarna blijven behouden.']},
  {version: '2.33.101', date: '16 oktober 2026', title: 'Carte de Cassini toegevoegd', changes: ['De historische Cassini-kaart van IGN/BNF staat bij Frankrijk → Archeologie & historie, met instelbare transparantie.', 'De laag is toegevoegd aan Thédirac 2026, ook aan bestaande opgeslagen presets. Je overige laagkeuzes blijven behouden.']},
  {version: '2.33.100', date: '16 oktober 2026', title: 'Zoekknop weer vrij', changes: ['De zwevende versielink is verwijderd: die lag over het vergrootglas en opende daardoor de wijzigingen in plaats van zoeken.', 'Wijzigingen blijven bereikbaar via de versielink onderaan het menu.']},
  {version: '2.33.99', date: '16 oktober 2026', title: 'Gewone kaartinformatie weer bereikbaar', changes: ['Klikken op vlakken, gewone kaartpunten en kaartdiensten opent weer het vertrouwde informatievenster.', 'Details bekijken werkt weer met echte muisklikken en telefoontikken. Eigen punten behouden hun kleine informatiekaartje. Een tik elders sluit eerst het kaartje; schuiven opent geen pop-up.']},
  {version: '2.33.98', date: '15 oktober 2026', title: 'Kaartinformatie binnen beeld', changes: ['Het kleine informatiekaartje blijft volledig binnen het zichtbare scherm, ook aan de rand en bij draaien of inzoomen op je telefoon.', 'Details bekijken opent direct het vertrouwde detailvenster. Het extra keuzepaneel is verwijderd; bladeren tussen resultaten blijft beschikbaar.']},
  {version: '2.33.97', date: '15 oktober 2026', title: 'Versterkte hoogtes in Lot en Dordogne', changes: ['Twaalf locaties toegevoegd aan de archeologische plekken van Thédirac: heuvelforten, oppida, omwalde plateaus en verlaten middeleeuwse castra.', 'Versterkingen herken je aan een blauwe ronde stip, ook in de lijst. Bij ieder punt staan periode, bron en locatieprecisie; onzeker gedateerde wallen worden niet als bewezen Gallisch voorgesteld. De legenda staat bij Archeologie & historie.']},
  {version: '2.33.95', date: '11 oktober 2026', title: 'Wijzigingen op jouw moment', changes: ['Met Wijzigingen niet meer tonen zet je het automatische wijzigingsscherm uit, ook voor toekomstige versies. Via Menu → Wijzigingen kun je alles teruglezen en automatisch tonen weer aanzetten.']},
  {
    version: '2.33.94', date: '11 oktober 2026', title: 'Rustige, uniforme kaartpunten',
    changes: ['Alle locatiepunten zijn rond met hetzelfde subtiele randje. Kleur onderscheidt de lagen en categorieën, ook in Thédirac.', 'Eigen lagen en imports hebben iets grotere punten. Alle punten verkleinen bij uitzoomen; kleuren, locaties, pop-ups en presets blijven behouden.'],
  },
  {
    version: '2.33.93', date: '7 oktober 2026', title: 'Presets, lijsten en kaartexport verbeterd',
    changes: [
      'Standaardpresets herstellen bewaart je eigen presets. Reset verbergt ook eigen lagen en imports zonder hun gegevens te verwijderen.',
      'Presetknoppen zijn groter. Met het potlood kun je de naam en het onthouden van locatie en zoom aanpassen, ook bij bestaande presets.',
      'Nederlandse presets kunnen nu AMK-monumenten in de lijst tonen, inclusief periodefilters, zoeken en tonen op de kaart.',
      'Kaartafbeeldingen en prints nemen alle tekenlagen en hun transparantie mee. Zoeken sluit bij het openen van een ander venster.',
      'De handleiding beschrijft de juiste presetbediening.',
    ],
  },
  {
    version: '2.33.92', date: '6 oktober 2026', title: 'Scherpere LiDAR voor Nederland',
    changes: ['De Nederlandse hillshade en multidirectionele LiDAR gebruiken nu AHN4 met een resolutie van 50 cm in plaats van 5 meter. Bestaande presets, opgeslagen transparantie en laagkeuzes blijven dezelfde lagen gebruiken.'],
  },
  {
    version: '2.33.91', date: '6 oktober 2026', title: 'Leesbare informatie bij oude bossen',
    changes: ['De kaartinformatie bij oude bossen toont Nederlandse veldnamen en boscategorieën. Oppervlakten staan in hectares en vierkante meters.'],
  },
  {
    version: '2.33.90', date: '6 oktober 2026', title: 'Opgeslagen presetkeuzes behouden',
    changes: [
      'Synchronisatie en terugladen behouden nu wijzigingen aan standaardpresets, inclusief Thédirac. Save bewaart ook toegevoegde lagen, uitgeschakelde lagen, transparantie en kaartpositie.',
      'Sites Classés gebruikt consequent dezelfde laagnamen. Opgeslagen lagen worden bij toepassen ook geladen als ze nog niet in de lagenlijst stonden.',
    ],
  },
  {
    version: '2.33.89', date: '6 oktober 2026', title: 'Eigen lagen en imports inklapbaar',
    changes: [
      'Eigen lagen en Imports beginnen dichtgeklapt. Tik op de kop om iedere groep afzonderlijk te openen of sluiten.',
      'Inklappen verandert de kaartzichtbaarheid niet. Nieuwe laag, Importeren en meldingen over gedeelde opslag blijven bereikbaar.',
    ],
  },
  {
    version: '2.33.88', date: '6 oktober 2026', title: 'Bronlinks en externe kaarten hersteld',
    changes: [
      'Atlas des patrimoines opent via het officiële HTTP-kaartadres. Bronpagina en externe kaart hebben ieder een eigen knop; ook BRGM en IGN bieden nu een directe kaartingang.',
      'Bronnen zonder eigen kaartpunt heten Bron bekijken. De uitgeschakelde kaartknop en de misleidende melding over een ongeldige locatie zijn daar verwijderd.',
      'Thédirac-bronadressen gecontroleerd; de bronlink voor Forêt de Grésigne is bijgewerkt, ook in de lijst van eerdere imports. Eigen locaties en notities blijven behouden.',
    ],
  },
  {
    version: '2.33.87', date: '6 oktober 2026', title: 'Thédirac: meer archeologie en uitgebreidere lijst',
    changes: [
      'Zes gepubliceerde prehistorische vermeldingen toegevoegd. De bestaande vakantieplekken blijven behouden; globale posities zijn herkenbaar als gemeentecentrum.',
      'Landschap & bronnen · Thédirac toont drie schematische oriëntatiekaders en biedt zes broningangen. Dit zijn landschappelijke aanwijzingen, geen officiële verwachtingenkaart of vondstkansen per perceel.',
      'De lijst filtert nu ook op periode, bewijsstatus en locatieprecisie. Periode, bron en precisie staan bij archeologische items; Open bron brengt je naar de publicatie.',
      'Toon op kaart past het kaartbeeld aan een gebied aan. Broningangen zonder kaartlocatie krijgen geen verzonnen marker.',
    ],
  },
  {
    version: '2.33.86', date: '6 oktober 2026', title: 'Dropdowns in lijstweergave hersteld',
    changes: [
      'De keuzelijsten tonen weer één pijltje rechts, ook in donkere modus op iPhone.',
    ],
  },
  {
    version: '2.33.85', date: '5 oktober 2026', title: 'Lijstweergave voor plekken',
    changes: [
      'Open de lijst bij een preset, eigen laag of import, of via Menu → Lijstweergave. De vakantieplekken van Thédirac staan er ook in.',
      'Zoek op naam en notities, filter op laag of categorie en sorteer op naam, afstand vanaf GPS of nieuwste plek.',
      'Bekijk de volledige informatie, toon een plek op de kaart en keer terug naar dezelfde lijst. Eigen en bewerkbare gedeelde punten zijn vanuit de lijst te bewerken.',
      'De lijst gebruikt bestaande gegevens. Bronlagen en imports zijn alleen-lezen; kaartlagen, kleuren, transparantie en presetinstellingen blijven behouden.',
    ],
  },
  {
    version: '2.33.84', date: '5 oktober 2026', title: 'Regenradar eenvoudig sluiten',
    changes: [
      'Regenradar heeft een ruime Sluiten-knop en een extra Radar uit-knop bij het weerwidget.',
      'De radar start na herladen gesloten. Je weersgegevens en opgeslagen locaties blijven behouden.',
    ],
  },
  {
    version: '2.33.83', date: '5 oktober 2026', title: 'App zonder foto-opslag',
    changes: [
      'De fotofunctie is verwijderd bij punten, vondsten en routes. Er zijn geen foto-uploads of uploadmeldingen meer.',
      'De app gebruikt geen Firebase Storage meer. Lagen delen, punten opslaan en routenotities blijven beschikbaar.',
      'Eerder opgeslagen fotogegevens blijven bewaard op dit apparaat. App vernieuwen wist deze gegevens niet.',
    ],
  },
  {
    version: '2.33.82', date: '5 oktober 2026', title: 'Veilige pop-ups en betrouwbare foto’s',
    changes: [
      'Pop-upinhoud en zoekresultaten worden centraal beveiligd. Tabellen, tekst en veilige links blijven bruikbaar.',
      'Nieuwe foto’s bewaren eerst het volledige bestand op dit apparaat. Meerdere foto’s tegelijk kiezen verliest geen foto’s meer.',
      'De fotoviewer opent lokaal bewaarde foto’s en gedeelde foto’s. Uploadstatus, foutmelding en opnieuw proberen zijn zichtbaar bij de lagen en punten.',
      'Offline uploads blijven bewaard. Accountwisseling en verwijdering blokkeren verouderde uploadresultaten; herstel wist geen foto’s.',
    ],
  },
  {
    version:'2.33.81',date:'4 oktober 2026',title:'Betrouwbaar gedeelde lagen bewerken',
    changes:[
      'Gedeelde punten slaan alleen gewijzigde velden op. Gelijktijdige wijzigingen aan verschillende velden blijven beide behouden.',
      'Toegang geven en intrekken gebruiken transacties, zodat gelijktijdig beheer geen andere buddies overschrijft.',
      'Offline bewerkingen blijven per account op dit apparaat bewaard en worden opnieuw opgeslagen zodra er verbinding is. De lagenlijst toont opslagstatus en fouten.',
      'Bij verloren bewerkrechten kun je niet opgeslagen puntwijzigingen als privélaag bewaren. Opnieuw proberen wist geen lokale gegevens.',
    ],
  },
  {
    version: '2.33.80', date: '4 oktober 2026', title: 'Rustig opstarten en veilig vernieuwen',
    changes: [
      'Opstartvensters wachten op het laden van account en instellingen. Het wijzigingsscherm verschijnt eenmaal per versie.',
      'Een nieuwe appversie wordt klaargezet zonder onverwacht herladen tijdens gebruik.',
      'Instellingen bevat App vernieuwen en Appbestanden opnieuw laden. Herstel behoudt je gegevens en offlinekaarten en wordt geblokkeerd tijdens opname of bewerken.',
    ],
  },
  {
    version: '2.33.79',
    date: '4 oktober 2026',
    title: 'Logische en overzichtelijke kaartlagen',
    changes: [
      'Eigen lagen en imports hebben elk een aparte sectie. Eigen lagen tonen duidelijk of ze privé of gedeeld zijn.',
      'Oude kleurcodes en het achtervoegsel eigen punten worden hersteld naar leesbare namen, zonder punten te verwijderen.',
      'Privélagen kunnen via de instellingen worden samengevoegd. Verschillende versies van punten blijven behouden en de bronlaag komt niet terug uit een oude cloudkopie.',
      'Nieuwe laag en Importeren gebruiken consequent de gekozen appkleur.',
    ],
  },
  {
    version: '2.33.78',
    date: '4 oktober 2026',
    title: 'Privégegevens veilig synchroniseren',
    changes: [
      'Offline wijzigingen blijven behouden. Synchronisatie voegt wijzigingen per veld en per punt samen; gelijktijdige opslag gebruikt een transactie.',
      'Verwijderde punten, vondsten en routes komen niet terug uit een oudere cloudkopie.',
      'Privégegevens, imports en instellingen worden per account bewaard. Uitloggen opent een aparte lokale werkruimte; terug inloggen herstelt je eigen gegevens.',
      'Oude opslagverzoeken en gedeelde-laagverbindingen kunnen na een accountwisseling geen gegevens meer in de nieuwe werkruimte zetten.',
    ],
  },
  {
    version: '2.33.77',
    date: '4 oktober 2026',
    title: 'Eigen puntenlagen eenvoudig delen',
    changes: [
      'Nieuwe puntenlagen beginnen privé. Via Delen geef je toegang om te bekijken of samen te bewerken; bestaande punten gaan mee.',
      'Imports blijven zelfstandige imports. Eerder toegevoegde punten blijven behouden in een eigen puntenlaag, los van de import.',
      'Transparantie werkt ook voor zichtbare imports. TypeScript-fouten zijn hersteld en publicatie controleert types en regressies.',
    ],
  },
  {
    version: '2.33.76',
    date: '3 oktober 2026',
    title: 'Delen op mobiel en één gekozen accentkleur',
    changes: [
      'Buddy delen heeft een volledig breed adresveld met e-mailtoetsenbord, duidelijke labels en een aparte rechtenkeuze.',
      'Een geslaagde deelactie toont direct de buddy en een bevestiging. Ongeldige adressen, ontbrekende aanmelding en opslagfouten worden zichtbaar gemeld.',
      'Bediening en vensters volgen de gekozen accentkleur in lichte en donkere modus. Instellingen zijn neutraal; laagkleuren staan achter Laagkleur kiezen.'
    ]
  },
  {
    version: '2.33.75',
    date: '3 oktober 2026',
    title: 'Buddy-lagen verschijnen na aanmaken',
    changes: [
      'Een succesvol aangemaakte buddy-laag verschijnt direct onder Mijn lagen; de cloudverbinding wordt opnieuw gestart.',
      'Een mislukte buddyverbinding toont een melding met Opnieuw proberen en herstelt bij terugkeer naar de app.',
      'Handmatig synchroniseren behoudt buddy-lagen. Buddy-lagen met alleen kijkrechten zijn ook zichtbaar in Mijn lagen.'
    ]
  },
  {
    version: '2.33.74',
    date: '3 oktober 2026',
    title: 'Firebase-regels voortaan automatisch',
    changes: [
      'GitHub heeft nu een aparte workflow die Firestore Security Rules automatisch naar Firebase publiceert.',
      'Na een eenmalige serviceaccount-koppeling hoeft Firebase niet meer handmatig bijgewerkt te worden bij wijzigingen aan firestore.rules.',
      'Een buddy-laag geeft bij een rechtenfout voortaan een duidelijke melding dat de Firestore-regels niet zijn gepubliceerd.'
    ]
  },
  {
    version: '2.33.73',
    date: '3 oktober 2026',
    title: 'Presets opgeschoond en Thédirac terug',
    changes: [
      'Detectie Basis en Terreinanalyse zijn verwijderd; Detectie Uitgebreid heet voortaan Detectie en is de vaste detectie-preset.',
      'Nieuwe en gewijzigde vaste presets verschijnen na een update automatisch; Reset is daarvoor niet meer nodig.',
      'Hoogtekaart en LiDAR gebruiken één ArcGIS kaartbeeld in plaats van los gestretchte tegels, zodat de zichtbare kleurblokken en naden verdwijnen.',
      'AMK Monumenten staat in de Nederlandse veldpresets standaard op 60%.',
      'Thédirac 2026 is terug met de volledige vaste onderzoeksset: archeologie, bezienswaardigheden, mineralen, fossielen, wandelroutes en de relevante terreinlagen.'
    ]
  },
  {
    version: '2.33.72',
    date: '3 oktober 2026',
    title: '1850 en 1900 als combineerbare historische lagen',
    changes: [
      'TMK 1850 en Bonnebladen 1900 zijn niet langer exclusieve basiskaarten en kunnen tegelijk met Luchtfoto NL worden gebruikt.',
      'Beide historische lagen hebben een eigen transparantieslider en kunnen desgewenst ook tegelijk zichtbaar zijn.',
      'De presets 1850 en 1900 gebruiken Luchtfoto NL als onderlaag en houden AMK Monumenten actief.'
    ]
  },
  {
    version: '2.33.71',
    date: '3 oktober 2026',
    title: 'AMK altijd zichtbaar in veldpresets',
    changes: [
      'Hoogtekaart, LiDAR, Geomorfologie, 1850 en 1900 tonen altijd ook AMK Monumenten.',
      'De gekozen terrein- of historische laag staat op 100%; AMK blijft als leidende referentielaag actief.',
      'Wisselen tussen presets houdt dezelfde locatie en zoom vast.'
    ]
  },
  {
    version: '2.33.70',
    date: '3 oktober 2026',
    title: 'Snelle veldpresets voor akkerniveau',
    changes: [
      'Nieuwe presets Hoogtekaart, LiDAR en Geomorfologie schakelen direct naar één analysebeeld op 100% dekking.',
      'Elke veldpreset zet andere overlays uit, zodat wisselen geen handmatig laagbeheer meer vraagt.',
      'De huidige kaartpositie en zoom blijven staan; de presets zijn bedoeld om op dezelfde akker snel tussen terreinbeelden te wisselen.'
    ]
  },
  {
    version: '2.33.69',
    date: '3 oktober 2026',
    title: 'Eigen presets kunnen weg',
    changes: [
      'Zelfgemaakte presets hebben nu een verwijderknop in het presetvenster.',
      'Na bevestiging wordt alleen die eigen preset verwijderd; de drie standaardpresets blijven beschermd.'
    ]
  },
  {
    version: '2.33.68',
    date: '3 oktober 2026',
    title: 'Frankrijk 2026 krijgt de al uitgezochte punten terug',
    changes: [
      'De bestaande laag Frankrijk 2026 wordt éénmalig automatisch gevuld met de eerder samengestelde Thédirac/Quercy-set.',
      'De set bevat archeologische plekken, bezienswaardigheden, mineralen/geologie, fossielen en startpunten van wandelroutes uit de al aanwezige Detect-data.',
      'Bestaande eigen objecten blijven staan; alleen ontbrekende vaste punten worden toegevoegd en broninformatie blijft in de popup beschikbaar.'
    ]
  },
  {
    version: '2.33.67',
    date: '3 oktober 2026',
    title: 'Transparantie alleen voor kaartlagen',
    changes: [
      'Eigen lagen onder Mijn lagen verschijnen niet meer in Transparantie.',
      'Mijn Vondsten en geïmporteerde lagen zoals Frankrijk 2026 houden hun normale zichtbaarheid zonder overbodige transparantieschuif.',
      'Transparantie blijft bedoeld voor actieve kaart- en analyselagen zoals LiDAR, geomorfologie en hoogtekaarten.'
    ]
  },
  {
    version: '2.33.66',
    date: '2 oktober 2026',
    title: 'Mijn lagen eenvoudiger beheren',
    changes: [
      'Eigen puntlagen en buddy-lagen kunnen nu direct onder Mijn lagen worden hernoemd en van kleur veranderd.',
      'Buddybeheer staat voortaan direct bij de buddy-laag; alleen de eigenaar kan naam, kleur, leden en verwijderen beheren.',
      'Geïmporteerde lagen kunnen nu direct onder Mijn lagen worden hernoemd; gekoppelde handmatige punten volgen dezelfde naam.',
      'Gedeelde importlagen van iemand anders blijven lokaal beschermd tegen hernoemen of verwijderen.'
    ]
  },
  {
    version: '2.33.65',
    date: '30 september 2026',
    title: 'Rustige kaartbediening en complete transparantie',
    changes: [
      'Luchtfoto en satelliet beginnen met een vaste vierkante tijdreisknop. De smalle jaarkeuze opent omhoog naast de kaartknoppen.',
      'Transparantie toont alle actieve regelbare lagen, inclusief eigen importlagen; lange lijsten scrollen binnen het paneel.',
      'Alle schuiven, ook tekstgrootte, gebruiken grotere afgeronde vierkante grepen en een ruimer aanraakgebied in de gekozen huisstijl.',
      'Jaarkeuze en transparantie volgen de één-venster-regel en ondersteunen lichte en donkere modus.',
      'Zoomen overschrijft de ingestelde AHN/LiDAR-transparantie niet meer.'
    ]
  },
  {
    version: '2.33.64',
    date: '30 september 2026',
    title: 'Buddy-laag blijft echt staan',
    changes: [
      'Buddy-lagen blijven nu ook lokaal behouden wanneer de oude import-deelsynchronisatie ververst.',
      'De buddy-laag blijft volledig buiten de privé users-sync en gebruikt alleen de eigen buddyLayers-collectie.',
      'Hiermee is de route voor één gezamenlijke laag met meerdere gebruikers technisch gescheiden van de oude importdeling.'
    ]
  },
  {
    version: '2.33.63',
    date: '30 september 2026',
    title: 'Buddy-laag veilig afgerond',
    changes: [
      'Buddy-lagen gebruiken één gedeelde Firestore-bron voor alle deelnemers; eindgebruikers hoeven zelf geen Firebase-project in te richten.',
      'Alleen de eigenaar beheert naam, kleur en leden; bewerk-buddies mogen punten toevoegen, wijzigen en verwijderen en kijkers zijn echt read-only.',
      'Buddy-lagen blijven volledig buiten de oude privé- en importlaag-sync.',
      'De Firestore-regels beschermen het eigenaarschap en geven puntrechten alleen aan eigenaar en expliciete bewerkers.'
    ]
  },
  {
    version: '2.33.62',
    date: '30 september 2026',
    title: 'Buddy-laag klaar voor de eerste test',
    changes: [
      'Read-only buddies krijgen nergens bewerk- of verwijderknoppen voor gedeelde punten.',
      'Foto’s zijn in de eerste buddy-versie bewust uitgeschakeld totdat gedeelde foto-opslag apart is geregeld.',
      'Buddy-lagen blijven behouden wanneer de oude import-deelsynchronisatie ververst.',
      'Verwijderen van grote buddy-lagen heeft geen Firestore batchlimiet meer.'
    ]
  },
  {
    version: '2.33.61',
    date: '30 september 2026',
    title: 'Buddy-lagen',
    changes: [
      'Nieuwe eigen lagen kunnen nu als privélaag of als buddy-laag worden aangemaakt.',
      'Buddy-lagen zijn één gezamenlijke Firestore-laag: punten worden per punt realtime gedeeld en overschrijven niet de hele laag.',
      'De eigenaar kan buddies via Google-e-mailadres toevoegen met bekijken- of bewerkrechten.',
      'Naam en kleur van een buddy-laag worden gedeeld; read-only buddies kunnen geen punten toevoegen, wijzigen of verwijderen.',
      'Buddy-lagen blijven buiten de oude users-sync en de bestaande import-deelfunctie.',
      'Presets onthouden nu ook gewone puntlagen en buddy-lagen.'
    ]
  },
  {
    version: '2.33.60',
    date: '29 september 2026',
    title: 'Kaartpositie alleen als je dat wilt',
    changes: [
      'Een nieuwe preset bewaart standaard geen kaartpositie of zoom.',
      'Bij het toevoegen van een preset kun je nu bewust Locatie & zoom onthouden aanvinken.',
      'Zonder vinkje werkt de preset zoals de normale Detect-presets en blijft de kaart staan waar je bent.'
    ]
  },
  {
    version: '2.33.59',
    date: '29 september 2026',
    title: 'Eigen presets onthouden ook de plek',
    changes: [
      'Een nieuw aangemaakte preset bewaart voortaan automatisch de huidige kaartpositie en zoom.',
      'Daardoor kan een vakantie- of projectpreset met één tik zowel de juiste lagen als de juiste regio openen.'
    ]
  },
  {
    version: '2.33.58',
    date: '29 september 2026',
    title: 'LiDAR blijft op zijn plek',
    changes: [
      'De Nederlandse AHN/LiDAR-lagen gebruiken voortaan tegelweergave in plaats van één groot ArcGIS-beeld.',
      'Daardoor schiet LiDAR bij in- en uitzoomen niet meer terug naar de vorige beeldpositie.',
      'Dezelfde fix geldt voor AHN hoogtekaart, hillshade, multi-hillshade, shaded relief en helling.'
    ]
  },
  {
    version: '2.33.57',
    date: '29 september 2026',
    title: 'Presets en gedeelde lagen',
    changes: [
      'De standaardpresets zijn teruggebracht tot Detectie Basis, Detectie Uitgebreid en Terreinanalyse.',
      'Presets bewaren voortaan de volledige kaartstatus, inclusief Mijn lagen en transparantie-instellingen.',
      'Een laag uit Mijn lagen kan nu via een Google-e-mailadres worden gedeeld als alleen bekijken of samen bewerken.',
      'De ontvanger krijgt de volledige gedeelde laag automatisch onder Mijn lagen na synchronisatie; opnieuw importeren is niet meer nodig.'
    ]
  },
  {
    version: '2.33.56',
    date: '29 september 2026',
    title: 'AMK verfijnen zonder gedoe',
    changes: [
      'Monumentfilter heet voortaan AMK doorzoeken en filtert direct tijdens typen; de overbodige aan/uit-schakelaar is verwijderd.',
      'Het venster opent niet meer automatisch het toetsenbord, waardoor iOS geen onnodige plak- en foto-opties meer over de kaart legt.',
      'De teller laat direct zien hoeveel monumenten van het totaal zichtbaar blijven en wissen staat op een logische plek.',
      'Het trefwoordfilter werkt nu ook echt op AMK Romeins, Steentijd, Vroege ME, Late ME en Overig; voorheen verscheen de knop daar wel maar werd alleen AMK Monumenten gefilterd.'
    ]
  },
  {
    version: '2.33.55',
    date: '29 september 2026',
    title: 'Rustige updates en betrouwbare presets',
    changes: [
      'Detect neemt een nieuwe PWA-versie niet meer tijdens gebruik over; een update wordt pas actief na een normale volgende start.',
      'Preset opslaan bewaart nu ook de transparantie van de actieve lagen.',
      'Presets met een vaste kaartstand, zoals Frankrijk, bewaren bij overschrijven ook hun actuele kaartpositie en zoom.'
    ]
  },
  {
    version: '2.33.54',
    date: '19 september 2026',
    title: 'Frankrijk-preset blijft staan en krijgt gedeelde eigen laag',
    changes: [
      'Wijzigingen aan Frankrijk · Thédirac krijgen nu een lokale wijzigingstijd. Bij synchroniseren wint de nieuwste versie in plaats van dat een oudere cloudkopie de preset bij herstart terugzet.',
      'Bij het openen van de Frankrijk-preset wordt onder Mijn lagen automatisch de vaste laag Frankrijk · Thédirac aangemaakt.',
      'Die laag gebruikt op ieder apparaat dezelfde inhoudshash en kan via Laaginstellingen met Bewerken worden gedeeld. Daardoor kunnen jij en Linda punten aan dezelfde Frankrijk-laag toevoegen en synchroniseren zonder de ingebouwde onderzoeks­lagen zelf te wijzigen.'
    ]
  },
  {
    version: '2.33.53',
    date: '19 september 2026',
    title: 'Meten, tekenen en weer hersteld op mobiel',
    changes: [
      'Meten en Tekenen laten kaarttikken weer door naar OpenLayers; het transparante zijvenster legde onzichtbaar een schermvullende kliklaag over de kaart.',
      'Tijdens meten en tekenen worden gewone kaartklikken niet meer tegelijk als popupklik afgehandeld, zodat touchbediening op Safari en Chrome voorspelbaar blijft.',
      'De weerwidget gebruikt bij GPS-locaties weer de juiste lengtegraad. GPS bewaart lng; de widget las per ongeluk lon en stuurde daardoor op telefoons een ongeldige longitude naar de weerbron.'
    ]
  },
  {
    version: '2.33.52',
    date: '19 september 2026',
    title: 'Cloudsync blokkeert niet meer op lege optionele velden',
    changes: [
      'Firestore negeert voortaan optionele velden met waarde undefined in plaats van de volledige synchronisatie af te keuren.',
      'Hiermee wordt de fout “Function setDoc() called with invalid data” bij cloudsync opgelost.',
      'Deze aanpassing geldt centraal voor alle Detect-cloudwrites, zodat hetzelfde probleem niet op een ander optioneel veld terugkomt.'
    ]
  },
  {
    version: '2.33.51',
    date: '19 september 2026',
    title: 'Basislagen lokaal, nieuwe punten samen',
    changes: [
      'Geïmporteerde basislagen blijven voortaan volledig lokaal; Detect synchroniseert de zware importbestanden niet meer naar de cloud.',
      'Dezelfde basislaag kan je gewoon per mail delen en op ieder apparaat apart importeren.',
      'Detect herkent twee imports van hetzelfde bestand aan dezelfde inhoudshash en koppelt daar automatisch dezelfde gedeelde puntenlaag aan.',
      'Alleen punten die je later aan zo’n laag toevoegt worden met de gekozen medebewerker gesynchroniseerd.',
      'Jij en Linda kunnen daardoor dezelfde Toestemmingen- en Vondstenlaag lokaal hebben terwijl nieuwe punten na synchroniseren bij allebei verschijnen.'
    ]
  },
  {
    version: '2.33.50',
    date: '19 september 2026',
    title: 'Cloudsync zonder Firebase Storage',
    changes: [
      'Geïmporteerde en gedeelde lagen gebruiken voortaan alleen Firestore; een Blaze-betaalaccount voor Firebase Storage is niet meer nodig.',
      'Grote lagen worden automatisch opgesplitst in kleine Firestore-documenten, zodat synchronisatie binnen de documentlimieten blijft.',
      'Gedeelde lagen met Linda blijven inclusief handmatig toegevoegde punten synchroniseerbaar met alleen Firestore-regels.',
      'De Firebase-configuratie gebruikt weer uitsluitend Firestore, passend bij de huidige kleine gebruikersgroep.'
    ]
  },
  {
    version: '2.33.49',
    date: '19 september 2026',
    title: 'Gedeelde lagen blijven echt gelijk',
    changes: [
      'Handmatig toegevoegde punten bij een gedeelde geïmporteerde laag worden nu samen met die laag gesynchroniseerd.',
      'Als jij bijvoorbeeld een nieuwe toestemming toevoegt, ziet een medebewerker die na synchroniseren ook; andersom werkt hetzelfde.',
      'Ontvangen gedeelde puntenlagen worden niet meer als eigen persoonlijke cloudlaag opgeslagen, zodat er geen dubbele kopieën ontstaan.',
      'Eigen lagen van andere gebruikers blijven volledig gescheiden en worden alleen gedeeld wanneer de eigenaar dat expliciet instelt.'
    ]
  },
  {
    version: '2.33.48',
    date: '19 september 2026',
    title: 'Geïmporteerde lagen delen met andere accounts',
    changes: [
      'Bij de instellingen van een geïmporteerde laag staat nu Laag delen met een Google-e-mailadres.',
      'Per ontvanger kun je kiezen tussen Alleen lezen en Bewerken; delen kan later ook weer worden ingetrokken.',
      'Ontvangen lagen verschijnen via cloud-synchronisatie op het andere Google-account en blijven herkenbaar als gedeelde laag met eigenaar en rechten.',
      'Bewerkbare gedeelde lagen kunnen door de ontvanger worden aangepast; wijzigingen worden teruggekoppeld naar dezelfde centrale laag.',
      'Eigen en ontvangen imports blijven technisch gescheiden zodat gedeelde lagen niet per ongeluk als dubbele eigen import worden opgeslagen.'
    ]
  },
  {
    version: '2.33.47',
    date: '19 september 2026',
    title: 'Geïmporteerde lagen nu echt in de cloud',
    changes: [
      'Geïmporteerde lagen synchroniseren voortaan met hun volledige GeoJSON-inhoud via Firebase Storage; Firestore bewaart alleen lichte metadata en instellingen.',
      'Een bestaand apparaat met de volledige laag, zoals je oude telefoon, uploadt die inhoud automatisch zodra Detect met Google is ingelogd.',
      'Andere apparaten downloaden dezelfde laag daarna automatisch en tonen weer alle punten, vlakken en popupinformatie zonder opnieuw te importeren.',
      'Dezelfde import wordt voortaan herkend aan een inhoudshash en bijgewerkt in plaats van als tweede, dubbele laag toegevoegd.',
      'Verwijderingen van geïmporteerde lagen worden apart bijgehouden zodat een oude cloudkopie niet opnieuw kan terugkomen.'
    ]
  },
  {
    version: '2.33.46',
    date: '18 september 2026',
    title: 'Echte donkere modus',
    changes: [
      'Onder Instellingen → Algemeen → Weergave staat nu Kleurmodus met Systeem, Licht en Donker. Systeem volgt automatisch de iPhone- of browserinstelling.',
      'Vensters, zoekfunctie, popups, kaartknoppen, schaalbalk en overige Detect-bediening krijgen een eigen donkere vormgeving zonder kaartlagen, luchtfoto’s of themakleuren te vervormen.',
      'Detect past in donkere modus ook de browser theme-color en color-scheme aan, zodat Safari waar mogelijk beter aansluit op de donkere app.',
      'De gekozen kleurmodus wordt lokaal opgeslagen en meegenomen in de bestaande cloudinstellingen.'
    ]
  },
  {
    version: '2.33.45',
    date: '18 september 2026',
    title: 'iPhone-GPS en navigatiemodus hersteld',
    changes: [
      'Bij het openen toont Detect weer de passieve actuele locatie als blauwe stip en ververst die locatie wanneer de app opnieuw zichtbaar wordt.',
      'De eerste GPS-stand toont de blauwe richtingspijl op een noord-boven kaart; GPS start op iPhone direct en kan niet meer vastlopen op toestemming voor Beweging en Richting.',
      'De tweede GPS-stand is weer echte navigatiemodus: een groene pijl blijft gecentreerd en recht omhoog terwijl de kaart eronder meedraait met kompasrichting bij lage snelheid en GPS-koers tijdens het rijden.',
      'Functionele wijzigingen krijgen voortaan altijd een nieuw versienummer en een wijzigingsbericht dat na de update één keer automatisch verschijnt.'
    ]
  },
  {
    version: '2.33.43',
    date: '14 september 2026',
    title: 'Rustiger tikken en betrouwbare perceelhoogte',
    changes: [
      'Een kleine schuifbeweging, dubbel tikken of een kaart die nog beweegt opent niet langer onbedoeld een popup; gewone tikken en de ruime raakzone van punten blijven behouden.',
      'De knop Hoogtekaart tonen blijft beschikbaar wanneer Gewaspercelen actief is, ook als de live perceelinformatie vertraagd of tijdelijk onbereikbaar is.',
      'Recent gebruikte perceelgrenzen worden lokaal hergebruikt. PDOK- en AHN-opvragen krijgen één automatische herkansing en een duidelijke melding met Opnieuw proberen als laden niet lukt.',
      'Detect meldt de hoogtekaart pas als zichtbaar nadat het AHN-beeld werkelijk is geladen.'
    ]
  },
  {
    version: '2.33.42',
    date: '14 september 2026',
    title: 'Mijn lagen opgeschoond',
    changes: [
      'De vier oude puntlagen Mijn vondsten, Vakantie Frankrijk 2026, Haaientanden zoeken en Testlaag om te archiveren worden eenmalig verwijderd; Toestemming en Vondsten en locaties blijven staan.',
      'Iedere eigen of geïmporteerde laag houdt een directe aan/uit-schakelaar. Het tandwiel bevat voortaan alleen Laag verwijderen, met een duidelijke bevestiging tegen per ongeluk wissen.',
      'Verwijderde puntlagen krijgen een synchronisatiemarkering, zodat cloud-sync ze niet bij een volgende start opnieuw terugzet.',
      'De tremissis uit de profielfoto is nu het vrijstaande, transparante favicon en PWA-icoon van Detect.'
    ]
  },
  {
    version: '2.33.41',
    date: '13 september 2026',
    title: 'Detect op zijn eigen adres',
    changes: [
      'Detect is voorbereid op https://detectapp.nl, zodat dit adres in de browser blijft staan terwijl de app rechtstreeks uit dezelfde GitHub-repository komt.',
      'Bestanden, kaartlagen, PWA-startadres en offline-cache gebruiken voortaan relatieve paden en werken daardoor zowel op het nieuwe domein als tijdens de overgang via GitHub Pages.'
    ]
  },
  {
    version: '2.33.40',
    date: '13 september 2026',
    title: 'Mijn lagen terug naar de basis',
    changes: [
      'Bij eigen en geïmporteerde lagen staat voortaan de laagnaam in de blauwe popupkop en de naam van het kaartobject in de inhoud.',
      'Zelfgemaakte puntlagen en geïmporteerde GeoJSON-, KML- en GPX-lagen staan samen onder Kaartlagen → Mijn lagen en zijn daar afzonderlijk aan of uit te zetten.',
      'Houd de kaart ingedrukt, kies Punt toevoegen en selecteer daarna iedere eigen laag, inclusief een geïmporteerde laag.',
      'Nieuwe punten ondersteunen naam, telefoonnummer, notities, link en foto; handmatig toegevoegde punten zijn vanuit hun popup te bewerken of verwijderen.',
      'Geïmporteerde geometrie blijft onaangeraakt. Extra punten bij een import worden apart en veilig in de bestaande laag-sync bewaard.'
    ]
  },
  {
    version: '2.33.39',
    date: '13 september 2026',
    title: 'Eigen imports teruggebracht tot de bedoeling',
    changes: [
      'Geïmporteerde punten gebruiken automatisch een sobere zoomafhankelijke grootte van 2 tot 5 pixels. De grote genummerde clusterbollen zijn verwijderd.',
      'Per geometriesoort blijven alleen zichtbaar aan/uit en kleur over; grootte, dekking, dikte, wissen en standaardknoppen zijn uit dit paneel verwijderd.',
      'Popupinstellingen blijven beschikbaar voor titel, technische velden en de selectie van getoonde velden.',
      'Bestaande en nieuwe imports volgen automatisch dezelfde puntweergave; opnieuw importeren is niet nodig.'
    ]
  },
  {
    version: '2.33.38',
    date: '12 september 2026',
    title: 'Eigen imports zonder kaartsoep',
    changes: [
      'Bestaande geïmporteerde lagen worden automatisch naar het nieuwe systeem overgezet. Objecten en attributen blijven behouden; opnieuw importeren is niet nodig.',
      'Punten, lijnen en vlakken zijn voortaan onafhankelijk zichtbaar en instelbaar. Bij een gemengde import blijven punten aan en staan vlakken standaard uit.',
      'Geïmporteerde punten zijn kleiner en worden bij uitzoomen geclusterd. Een tik op een cluster zoomt in; vanaf zoomniveau 12 verschijnen de losse punten.',
      'De nieuwe groep Eigen imports biedt kleur, grootte, dikte, transparantie, popupvelden en herbruikbare standaardinstellingen voor volgende imports.',
      'Popups kiezen een bruikbare titel, verbergen technische velden en tonen ArcGIS alleen nog als bron.'
    ]
  },
  {
    version: '2.33.37',
    date: '9 september 2026',
    title: 'Dubbele Google Lucht-knop verwijderd',
    changes: [
      'De losse knop Google Lucht is uit het contextmenu verwijderd, omdat die exact dezelfde Google Maps-viewer opende als Street View.',
      'Street View blijft de herstelde officiële panoramalink gebruiken. Vanuit die viewer kun je linksonder naar Luchtfoto schakelen.'
    ]
  },
  {
    version: '2.33.36',
    date: '9 september 2026',
    title: 'Google Lucht en Street View op de juiste plek',
    changes: [
      'Het contextmenu bevat nu Google Lucht. De gekozen kaartplek opent rechtstreeks in de gecombineerde Street View- en Immersive View-viewer; tik daar linksonder op Luchtfoto voor de droneachtige 3D-weergave.',
      'Street View gebruikt voortaan Googles officiële panoramalink met het aangeklikte coördinaat als viewpoint. Google zoekt daarmee het dichtstbijzijnde beschikbare panorama en valt niet meer terug op je huidige locatie.',
      'Ook de gewone Google Maps-link in het contextmenu gebruikt nu de officiële locatiezoekopdracht en houdt de gekozen plek exact vast.'
    ]
  },
  {
    version: '2.33.35',
    date: '9 september 2026',
    title: 'Wayback en preset-sync hersteld',
    changes: [
      'Esri Wayback wordt weer ingelezen nadat Esri de WMTS-namespace-URI’s van http naar https wijzigde; de wereldsatelliettijdreis toont opnieuw de beschikbare archiefjaren.',
      'Een aangepaste Frankrijk · Thédirac-preset wordt bij herstart niet meer met de ingebouwde standaardlagen aangevuld. Opgeslagen wijzigingen blijven daardoor lokaal én via Google-sync gelijk op andere apparaten.',
      'De handleiding vermeldt nu correct dat presets en algemene instellingen onderdeel zijn van Google-sync.'
    ]
  },
  {
    version: '2.33.34',
    date: '9 september 2026',
    title: 'Android herkent het nieuwe icoon',
    changes: [
      'De favicon- en PWA-iconen hebben nieuwe versiegebonden bestandsnamen, zodat Android de wijziging niet langer als hetzelfde oude icoon behandelt.',
      'Lokale kaart-, laag- en siteopslag blijft bij deze update volledig onaangeraakt en hoeft niet te worden gewist.'
    ]
  },
  {
    version: '2.33.33',
    date: '9 september 2026',
    title: 'Nieuw Detect-icoon',
    changes: [
      'Het generieke vizier maakt plaats voor een eigen Detect-icoon: een witte detectorspoel op donkerpaars, met één goudgele vondststip.',
      'Het nieuwe ontwerp wordt gebruikt als browserfavicon, Apple-aanraakicoon en PWA-snelkoppeling en blijft ook op klein formaat herkenbaar.'
    ]
  },
  {
    version: '2.33.32',
    date: '9 september 2026',
    title: 'Transparantie weer compact',
    changes: [
      'Bij meer dan drie zichtbare lagen toont Transparantie standaard drie schuifregelaars, met de vertrouwde knoppen Meer tonen en Minder tonen.',
      'De ingeklapte tijdreisknop en de grote tijdreisbalk verdwijnen tijdelijk wanneer het transparantievenster openstaat en keren na sluiten in dezelfde stand terug.'
    ]
  },
  {
    version: '2.33.31',
    date: '8 september 2026',
    title: 'Schaalbalk echt boven de knoppen',
    changes: [
      'De schaalbalk gebruikt nu dezelfde vaste schermonderrand als GPS en zoom. Daardoor kan de Android-app hem niet meer vanuit een afwijkende kaartcontainer onder de GPS-knop schuiven.'
    ]
  },
  {
    version: '2.33.30',
    date: '8 september 2026',
    title: 'Wijzigingsvenster toont de juiste release',
    changes: [
      'Het wijzigingsvenster zet voortaan altijd de werkelijk actieve Detect-versie bovenaan en geeft alleen die versie het label Nieuw.',
      'Oudere handmatig samengestelde releaseberichten blijven in de juiste volgorde beschikbaar zonder de actuele update naar halverwege de geschiedenis te duwen.'
    ]
  },
  {
    version: '2.33.29',
    date: '8 september 2026',
    title: 'Tijdreis uit de weg wanneer jij dat wilt',
    changes: [
      'De luchtfoto- en satelliettijdreis blijft bij het openen volledig boven de kaart zweven, maar kan voortaan met de handgreep worden aangetikt of omlaag geveegd.',
      'Ingeklapt blijft alleen een compact jaartalknopje rechts boven Transparantie staan. Het gekozen jaar en de ingeklapte stand blijven behouden wanneer GPS of een preset wordt gebruikt.',
      'De gewone mobiele browser en de geïnstalleerde snelkoppeling gebruiken nu dezelfde dynamische schermhoogte. De schaalbalk heeft nog maar één positie en blijft daardoor netjes boven de onderste kaartknoppen staan.'
    ]
  },
  {
    version: '2.33.28',
    date: '5 september 2026',
    title: 'Referentielijnen onder de punten',
    changes: [
      'De lichte gele en witte lijnen op de hybride luchtfoto zijn wegen uit de OpenFreeMap/OpenStreetMap-referentielaag; het zijn geen onderzoeksroutes of verbindingen tussen vindplaatsen.',
      'De referentielaag verhuist van z-index 110 naar 17, zodat kaartpunten en thematische lijnen er voortaan boven worden getekend.',
      'Wegen en overige referentielijnen zijn 28 procent dunner gemaakt. De blauwe BD TOPAGE-waterlopen blijven ongewijzigd.'
    ]
  },
  {
    version: '2.33.27',
    date: '5 september 2026',
    title: 'Brede regioscan toegevoegd',
    changes: [
      'De brede regioscan voegt 6 bewezen fossiellocaties, 2 archeologische contextsites en 8 officiële bezienswaardigheden of geosites toe. De mineralenlaag blijft bewust ongewijzigd omdat extra BRGM-indices geen betrouwbare publieks- of oppervlakteplekken opleverden.',
      'Spectaculaire wandelroutes groeit van 11 naar 15 officiële GPX-lijnen met Ouysse–Alzou, À Vercinge(to)ry, Pierre-Levée langs Vieux Sauliac en Monteils langs de Célé-kliffen.',
      'Privéterrein, groeve- en weggevaar, beschermde no-detectsites en tijdelijke sluiting worden expliciet gemeld. Roucadour blijft zichtbaar voor het archeologische beeld, maar is niet bezoekbaar.'
    ]
  },
  {
    version: '2.33.26',
    date: '4 september 2026',
    title: 'Mineralen en fossielen met bewijs',
    changes: [
      'Twee aparte puntlagen voegen 12 mineralogische locaties en 22 fossielvindplaatsen toe, geselecteerd uit de officieel gevalideerde INPG-inventaris en officiële bezoekersbronnen.',
      'Alle mineralenlocaties liggen binnen circa 1½ uur, met twee expliciete OSRM-randgevallen van 92 en 95 minuten. Twintig fossielplekken liggen binnen circa 90 minuten; alleen de uitzonderlijk rijke publieksvindplaatsen Béon en Sansan staan als langere dagtocht op de kaart.',
      'Iedere popup vermeldt terreintype, bewijs, zichtbaarheid aan het oppervlak, rijtijd, bron, markerprecisie, toegang en verzamelregels. Beschermd of privé blijft zichtbaar, maar wordt nooit als toestemming gepresenteerd.'
    ]
  },
  {
    version: '2.33.25',
    date: '4 september 2026',
    title: 'Officiële wandelroutes als lijnen',
    changes: [
      'Een aparte laag Spectaculaire wandelroutes toont elf echte routegeometrieën uit officiële GPX-downloads; geen punten en geen met de hand getekende benaderingen.',
      'De selectie loopt van de kliffen en watervallen van Lot en Dordogne via de kloven van Aveyron tot de vulkaanruggen van de Cantal. Makkelijk, gemiddeld en zwaar hebben herkenbare groene, oranje en rode lijnen.',
      'Een tik op een route toont afstand, D+, duur, markering, landschap en wildlife, klim- of klauterwerk, knie- en terreinwaarschuwingen, route naar de start, officiële website en officiële GPX.'
    ]
  },
  {
    version: '2.33.24',
    date: '4 september 2026',
    title: 'Bestemming bepaalt de rit',
    changes: [
      'Bezienswaardigheden groeit van 37 naar 69 gecontroleerde plekken. De 32 aanvullingen leggen de nadruk op authentieke grotkunst, prehistorische en Romeinse sites, ruïnes, oud bos en uitzonderlijk landschap.',
      'Prehistorie & archeologie is een eigen zevende categorie. Nieuwe popups leggen uit waarom een langere rit de moeite waard is en vermelden eerlijk replica’s, reservering, sluiting, trappen en zware toegang.',
      'De reistijd is geen harde uurgrens meer: 66 bestemmingen liggen binnen circa drie uur. Niaux, Gargas en Pair-non-Pair blijven als expliciete uitzonderingen zichtbaar op circa 3 uur 02 tot 3 uur 13.'
    ]
  },
  {
    version: '2.33.23',
    date: '4 september 2026',
    title: 'Bezienswaardigheden rond Thédirac',
    changes: [
      'Een aparte laag Bezienswaardigheden toont 37 echte bestemmingen rond Thédirac: grotten, kastelen en ruïnes, historische dorpen, natuur en oude bossen, uitzichtpunten en waterlandschap.',
      'Ieder punt heeft een eigen categoriesymbool, een label bij verder inzoomen en een tweetalige popup met bezoekinformatie, openbare coördinaten, bron en een directe autoroute vanaf Thédirac.',
      'De routeberekening vermeldt afstand en richttijd zonder verkeersdrukte. 34 plekken liggen binnen circa 63 minuten; Saint-Cirq-Lapopie, Padirac en Barrières staan eerlijk als randgebied op 67–71 minuten.'
    ]
  },
  {
    version: '2.33.22',
    date: '3 september 2026',
    title: 'Archeologische regio uitgebreid',
    changes: [
      'De bronlaag groeit van 22 naar 38 plekken. Nieuw zijn onder meer Le Piage, Cougnac, Combe Nègre, Roc de la Cave, zes dolmens, de oppida van l’Impernal en Murcens, het aquaduct van Vers, Cazals, Abbaye Nouvelle en het oude kasteelterrein van Luzech.',
      'Het onderzoekskader is verruimd tot circa 35 × 40 kilometer rond Thédirac; de Frankrijk-preset opent iets ruimer zodat ook Gourdon, Luzech en Murcens direct in beeld passen.',
      'De lokale BD TOPAGE-dekking volgt die verruiming met 150 klikbare waterlopen, waarvan 75 met een gepubliceerde naam. Beschermde en no-detectplekken blijven zichtbaar als archeologische context.'
    ]
  },
  {
    version: '2.33.21',
    date: '3 september 2026',
    title: 'Water, landbedekking en archeologie hersteld',
    changes: [
      'BD TOPAGE-waterlopen worden rond Thédirac op dorpsniveau duidelijk dikker getekend. De 59 lokale waterobjecten zijn klikbaar; bij 33 daarvan publiceert de bron een naam.',
      'OCS GE vertaalt de officiële CS- en US-codes voortaan naar gewone Nederlandse bodembedekking en grondgebruik, met peiljaar en oppervlakte in hectare.',
      'De lege lokale ArcheOcc-laag is verwijderd: de officiële publieksdataset bevat nul objecten in de zeven onderzoeksgemeenten. De 22 echte bronlocaties staan voortaan herkenbaar als Archeologische plekken · Thédirac (22) in de preset.'
    ]
  },
  {
    version: '2.33.20',
    date: '3 september 2026',
    title: 'Bekende archeologische plekken op de kaart',
    changes: [
      'De Frankrijk · Thédirac-preset toont nu een aparte kaartlaag met 22 nader onderzochte steentijd-, Keltische, Romeinse en middeleeuwse locaties.',
      'Beschermd of no-detect betekent voortaan alleen een duidelijke waarschuwing in de popup: het punt blijft zichtbaar voor het archeologische totaalbeeld.',
      'Exacte bronpunten, lieu-ditcentra en globale gemeenteposities krijgen verschillende symbolen en iedere popup vermeldt de locatieprecisie en bron.'
    ]
  },
  {
    version: '2.33.19',
    date: '3 september 2026',
    title: 'Frankrijk · Thédirac-preset hersteld',
    changes: [
      'Frankrijk · Thédirac staat voortaan altijd onderaan Presets, ook wanneer een oudere lokale of cloudlijst deze preset nog niet bevatte.',
      'De preset kiest Hybride wereld, activeert de zes bewezen Franse veldlagen en verplaatst de kaart naar de onderzoeksregio Thédirac.',
      'Een verouderde cloudlijst wordt na het laden automatisch met de ontbrekende preset gerepareerd.'
    ]
  },
  {
    version: '2.33.10',
    date: '2 september 2026',
    title: 'Vensters en transparantie opgeschoond',
    changes: [
      'Zijvensters liggen voortaan boven alle kaartbediening, zodat onder meer de GPS-knop niet meer door Kaartlagen of het menu heen kan komen.',
      'Transparantie opent compact rechtsonder en toont direct alle zichtbare lagen waarvoor een opacity-instelling bestaat; er worden geen sliders meer kunstmatig na drie regels verborgen.',
      'Het presetvenster is compacter gemaakt, het versienummer in het hamburgermenu staat op dezelfde regel als Instellingen en presets behandelen Hybride wereld voortaan correct als basiskaart.'
    ]
  },
  {
    version: '2.33.9',
    date: '2 september 2026',
    title: 'GPS rustiger en opnieuw inzoomen hersteld',
    changes: [
      'De eerste GPS-stand toont voortaan alleen een duidelijke blauwe locatiepunt; de richtingpijl en meedraaiende kaart verschijnen pas in de tweede GPS-stand.',
      'Na GPS uit- en weer aanzetten wacht Detect op de eerste nieuwe actieve GPS-meting en zoomt daarna opnieuw betrouwbaar naar straatniveau.',
      'In de meedraaiende GPS-stand worden positie, koers en kaartrotatie bij stilstand bevroren. Met aparte stop- en startdrempels voorkomt Detect dat kleine snelheids- en GPS-schommelingen het scherm nerveus maken.'
    ]
  },
  {
    version: '2.33.8',
    date: '2 september 2026',
    title: 'Terugknop en sluiten beveiligd',
    changes: [
      'De Android-terugknop sluit Detect niet meer direct: een open venster sluit eerst, en vanaf de kaart vraagt Detect daarna expliciet of je echt wilt afsluiten.',
      'Dezelfde beveiliging werkt wanneer Detect gewoon in een browsertab draait; sluiten, verversen of de pagina verlaten krijgt waar de browser dat toestaat een extra waarschuwing.',
      'Automatische herstarts na een Detect-update blijven zonder onnodige sluitwaarschuwing werken.'
    ]
  },
  {
    version: '2.33.7',
    date: '2 september 2026',
    title: 'Wayback en dubbele kaartlabels hersteld',
    changes: [
      'Esri World Imagery Wayback gebruikt nu de officiële WMTS-route met MapServer in het pad, zodat het wereldarchief weer bereikbaar is.',
      'De rijke referentielaag wordt na het laden opnieuw met de actieve basiskaart gesynchroniseerd en kan daardoor niet meer op Esri licht blijven hangen.',
      'Hybride wereld is expliciet opgenomen in de beginstatus van de laagwinkel, zodat schakelen tussen basiskaarten voorspelbaar blijft.'
    ]
  },
  {
    version: '2.33.6',
    date: '2 september 2026',
    title: 'Betere hybride kaart en luchtfoto-tijdreis',
    changes: [
      'Satelliet- en luchtfotokaarten krijgen voortaan een rijkere referentielaag met straat-, water-, plaats- en gebiedsnamen uit OpenFreeMap/OpenStreetMap; als die bron niet bereikbaar is valt Detect terug op Esri.',
      'Luchtfoto NL heeft een tijdschuif met de officiële PDOK-jaargangen vanaf 2016, waarbij automatisch de beste beschikbare resolutie per jaar wordt gekozen.',
      'Satelliet wereld heeft een tijdschuif op basis van Esri World Imagery Wayback vanaf 2014. Het getoonde jaar is het archief- of publicatiejaar; de lokale opname kan ouder zijn.',
      'OpenFreeMap, PDOK en Esri Wayback worden meegenomen in de veldcache en kaartbronvermeldingen zijn weer zichtbaar via de inklapbare bronknop.'
    ]
  },
  {
    version: '2.33.5',
    date: '2 september 2026',
    title: 'Hybride wereldkaart toegevoegd',
    changes: [
      'Nieuwe basislaag Hybride (wereld) combineert Esri World Imagery met de actuele Hybrid Reference Layer voor dynamische wegen, plaatsen en gebiedsnamen.',
      'De bestaande Satelliet (wereld)-laag blijft apart beschikbaar voor een schoon satellietbeeld zonder automatische referentielaag.',
      'Hybride (wereld) kan ook als standaardkaart worden gekozen in Instellingen.'
    ]
  },
  {
    version: '2.33.4',
    date: '2 september 2026',
    title: 'Vierkleurige Detect-huisstijl en betrouwbare publicatie',
    changes: [
      'De gekozen Detect-kleur (blauw, bosgroen, aarde of paars) loopt nu ook door in venstertabs, primaire acties en de belangrijkste kaartknoppen.',
      'De centrale vensterlogica blijft leidend: een nieuw appvenster vervangt het bestaande venster direct, zonder overlappende uitstapanimatie.',
      'De ontbrekende runtime-afhankelijkheden zijn hersteld, zodat de echte productiebuild en GitHub Pages-publicatie weer volledig slagen.'
    ]
  },
  {
    version: '2.33.1',
    date: '1 september 2026',
    title: 'Vensterwissel sluit het oude venster direct',
    changes: [
      'Bij het wisselen verdwijnt het oude venster nu vóór het nieuwe opent; ook op tragere telefoons kunnen menu en kaartlagen niet kort over elkaar heen staan.'
    ]
  },
  {
    version: '2.33.0',
    date: '1 september 2026',
    title: 'Eén huisstijl en nog maar één venster tegelijk',
    changes: [
      'Menu, kaartlagen, presets, instellingen, handleiding, wijzigingen en gereedschappen gebruiken voortaan hetzelfde venstersjabloon.',
      'Een nieuw venster sluit automatisch het venster dat al openstond; menu en kaartlagen kunnen dus niet meer over elkaar heen staan.',
      'Kop en voet blijven vast staan en alleen het middendeel scrolt, zodat knoppen en versienummer bereikbaar blijven.',
      'De algemene tekstgrootte schaalt nu ook regelafstand en verticale ruimte mee in alle nieuwe vensters.',
      'In Instellingen kun je een blauw, groen, aarde- of paars kleurenschema voor alle vensters kiezen.'
    ]
  },
  {
    version: '2.32.71',
    date: '1 september 2026',
    title: 'Hamburgermenu werkt weer op kleinere schermen',
    changes: [
      'De kop en onderkant van het menu blijven zichtbaar, terwijl de opties ertussen soepel kunnen scrollen.',
      'Instellingen en het versienummer blijven altijd bereikbaar en de footer gebruikt nu de naam Detect.',
      'De verticale ruimte tussen menu-opties groeit en krimpt voortaan mee met de gekozen tekstgrootte.'
    ]
  },
  {
    version: '2.32.70',
    date: '31 augustus 2026',
    title: 'Detect is voortaan volledig persoonlijk',
    changes: [
      'De commerciële abonnements- en premiumlogica is verwijderd; alle aanwezige lagen zijn direct beschikbaar.',
      'De vaste koers en ontwikkelvolgorde zijn vastgelegd rond metaaldetectie, steentijd, landschap, bodem, hoogte en LiDAR.',
      'Nieuwe prioriteiten voor hybride kaart, Android-terugknop en betrouwbaardere GPS zijn aan de planning toegevoegd.',
      'GitHub bouwt en publiceert Detect voortaan automatisch na een broncode-update.'
    ]
  },
  {
    version: '2.32.69',
    date: '29 augustus 2026',
    title: 'Updates direct zichtbaar',
    changes: [
      'Detect controleert bij openen en terugkeren naar de app direct op een nieuwe versie.',
      'Een nieuwe serviceworker neemt de app automatisch over zodat een oude versie minder lang blijft hangen.'
    ]
  },
  {
    version: '2.32.68',
    date: '27 augustus 2026',
    title: 'Onderzoek en synchronisatie',
    changes: [
      'Na iedere update verschijnt één keer een overzicht in gewone taal. Via Menu > Wijzigingen kun je het later opnieuw bekijken.',
      'Nieuwe onderzoeks-presets maken snel schakelen mogelijk tussen LiDAR en hoogte, bodem en landschap, en percelen en historie.',
      'Instellingen en presets gaan voortaan mee met de cloud-synchronisatie wanneer je met Google bent ingelogd.',
      'De cloudstatus meldt nu eerlijk of synchronisatie werkt of door Firebase wordt geweigerd.'
    ]
  },
  {
    version: '2.32.67',
    date: '27 augustus 2026',
    title: 'Nieuwe kaart en beter zoeken',
    changes: [
      'De defecte CARTO-basiskaart is vervangen door een stabiele, lichte wereldkaart van Esri zonder API-sleutelmelding.',
      'Adreszoeken werkt niet meer alleen in Nederland: ook plaatsen en adressen in Frankrijk en de rest van Europa worden gevonden.',
      'Het zoekvenster gebruikt op een telefoon meer ruimte en lange resultaten blijven leesbaar.'
    ]
  }
]

const LAST_SEEN_VERSION_KEY = 'detect-last-seen-version'
const seenThisSession = new Set<string>()

export function hasSeenChangeLog(version: string): boolean {
  if (seenThisSession.has(version) || typeof window === 'undefined') return true

  try {
    return window.localStorage.getItem(`detect-changelog-seen:${version}`) === 'yes'
      || window.localStorage.getItem(LAST_SEEN_VERSION_KEY) === version
  } catch {
    return false
  }
}

export function markChangeLogSeen(version: string): void {
  seenThisSession.add(version)
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(`detect-changelog-seen:${version}`, 'yes')
  } catch {
    // A full store can still allow updating the existing acknowledgement key.
  }
  try {
    window.localStorage.setItem(LAST_SEEN_VERSION_KEY, version)
  } catch {
    // Session memory prevents repeats when all browser writes are blocked.
  }
}

const HIDE_AUTOMATIC_CHANGES_KEY = 'detect-hide-automatic-changes'
let hideAutomaticChangesFallback: boolean | null = null

export function areAutomaticChangesHidden(): boolean {
  if (hideAutomaticChangesFallback !== null) return hideAutomaticChangesFallback
  try { return window.localStorage.getItem(HIDE_AUTOMATIC_CHANGES_KEY) === 'yes' }
  catch { return false }
}

export function setAutomaticChangesHidden(hidden: boolean): boolean {
  hideAutomaticChangesFallback = hidden
  try { window.localStorage.setItem(HIDE_AUTOMATIC_CHANGES_KEY, hidden ? 'yes' : 'no'); hideAutomaticChangesFallback = null; return true }
  catch { return false }
}

export function shouldShowAutomaticChangeLog(version: string): boolean {
  return !areAutomaticChangesHidden() && !hasSeenChangeLog(version)
}
