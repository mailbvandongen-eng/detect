import { useRouteRecordingStore } from '../../store/routeRecordingStore'
import { BESTEMMINGSPLAN_LAGEN, BESTEMMINGSPLAN_LAAGNAMEN } from '../../utils/archeologieBestemming'
import { LayerColorSettings } from '../UI/LayerColorSettings'
import { layerDisplayName } from '../../config/layerDisplayNames'
import { Children, isValidElement, useEffect, useId, useState, type ReactNode } from 'react'
import { Layers, Check, Upload, Plus, ExternalLink, Globe, ChevronDown, ChevronRight, Settings2, Trash2, List, Search, X } from 'lucide-react'
import { useLayerStore, useUIStore } from '../../store'
import { useCustomPointLayerStore, type CustomPointLayer } from '../../store/customPointLayerStore'
import { BuddyWriteStatus } from '../CustomPoints/BuddyWriteStatus'
import { BuddyLayerPanel } from '../CustomPoints/BuddyLayerPanel'
import { DatasetLayerItem } from '../Datasets/DatasetLayerItem'
import { VasteLaagItem } from '../Datasets/VasteLaagItem'
import { vasteLaagInfo } from '../../datasets/vasteLagen'
import { useDatasetStore } from '../../store/datasetStore'
import { useCustomLayerStore } from '../../store/customLayerStore'
import { LayerGroup } from './LayerGroup'
import { LayerItem } from './LayerItem'
import { FranceResearchRow, FRANCE_GROUP_TITLES } from './FranceResearchLayers'
import { FRANCE_RESEARCH_LAYER_DEFINITIONS } from '../../config/franceResearchLayers'
import { CustomLayerItem } from '../CustomLayers/CustomLayerItem'
import { isThemeVisible, isSpecialSectionVisible } from '../../config/buildMode'
import { AppWindow } from '../UI/AppWindow'
import { getStandalonePointLayers } from '../../utils/userLayerCatalog'
import { isPermissionLayer } from '../../utils/permissions'
import { useBuddySyncStore } from '../../store/buddySyncStore'

// Speciale archeologische 3D projecten - externe links
const SPECIAL_PROJECTS = [
  { name: 'Rapa Nui - Moai Productie', url: 'https://arcg.is/qu59O1', desc: 'Paaseiland steengroeve in 3D' },
  { name: 'Digital Giza - Piramides', url: 'http://giza.fas.harvard.edu/giza3d/', desc: 'Harvard 3D reconstructie' },
  { name: 'Stonehenge 360°', url: 'https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/stonehenge360/', desc: 'English Heritage virtuele tour' },
  { name: 'Pompeii 3D Explorer', url: 'https://www.cyark.org/projects/pompeii/3D-Explorer', desc: 'CyArk LiDAR scans' },
  { name: 'Virtual Angkor Wat', url: 'https://www.virtualangkor.com/', desc: '3D reconstructie 1300 n.Chr.' },
  { name: 'Petra Virtuele Tour', url: 'https://www.zamaniproject.org/site-jordan-petra.html', desc: 'Zamani Project 3D' },
]

const HERITAGE_PLATFORMS = [
  { name: 'CyArk (200+ sites)', url: 'https://www.cyark.org/projects/', desc: 'Wereldwijd erfgoed archief' },
  { name: 'Google Open Heritage', url: 'https://artsandculture.google.com/project/openheritage', desc: '26+ UNESCO sites in 3D' },
]

function PointLayerItem({ layer, onToggle, onDelete, onRename, onChangeColor, onChangeFill }: {
  layer: CustomPointLayer
  onToggle: () => void
  onDelete: () => void
  onRename: (name: string) => void
  onChangeColor: (color: string) => void
  onChangeFill: (fillOpacity: number) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [nameDraft, setNameDraft] = useState(layer.name)
  useEffect(() => setNameDraft(layer.name), [layer.name])
  const [mergeTarget, setMergeTarget] = useState('')
  const mergePrivateLayers = useCustomPointLayerStore(state => state.mergePrivateLayers)
  const allPointLayers = useCustomPointLayerStore(state => state.layers)
  const mergeTargets = allPointLayers.filter(other => other.id !== layer.id && !other.buddyLayerId && !other.shareId && !other.archived)

  const editableMetadata = !layer.buddyLayerId || layer.buddyRole === 'owner'
  const canDelete = !layer.buddyLayerId || layer.buddyRole === 'owner'

  const saveName = () => {
    const nextName = nameDraft.trim()
    if (!editableMetadata || !nextName) {
      setNameDraft(layer.name)
      return
    }
    if (nextName !== layer.name) onRename(nextName)
  }

  const handleDelete = () => {
    const pointLabel = layer.points.length === 1 ? '1 punt' : `${layer.points.length} punten`
    if (!window.confirm(
      `Laag “${layer.name}” met ${pointLabel} verwijderen? Dit kan niet ongedaan worden gemaakt.`
    )) return

    onDelete()
    setExpanded(false)
  }

  return (
    <div className="border-b border-gray-100 py-0.5">
      <div className="detect-layer-row flex items-center gap-2 rounded px-1 py-1">
        <button
          onClick={(event) => { event.stopPropagation(); onToggle() }}
          className="detect-layer-visibility rounded flex items-center justify-center flex-shrink-0"
          style={{
            backgroundColor: layer.visible ? 'var(--detect-accent)' : 'transparent',
            border: `2px solid ${layer.visible ? 'var(--detect-accent)' : 'var(--detect-window-muted)'}`,
          }}
          title={layer.visible ? 'Laag verbergen' : 'Laag tonen'}
        >
          {layer.visible && <Check size={11} strokeWidth={3} color="white" />}
        </button>
        <button
          onClick={(event) => { event.stopPropagation(); onToggle() }}
          className="detect-layer-name min-w-0 flex-1 truncate text-left text-gray-700"
          style={{ fontSize: '0.9em' }}
          title={layer.name}
        >
          <span className="block truncate">{layer.name}</span>
          <span className="block text-[10px]" style={{ color: 'var(--detect-window-muted)' }}>{layer.buddyLayerId ? (layer.buddyRole === 'read' ? 'Gedeeld · alleen bekijken' : 'Gedeeld') : 'Privé'}</span>
        </button>
        <span className="flex-shrink-0 text-[10px] text-gray-400">{layer.points.length}</span>
        <button type="button" className="detect-window-icon-button shrink-0" style={{minWidth:44,minHeight:44}} aria-label={`Lijst van ${layer.name}`} onClick={() => isPermissionLayer(layer) ? useUIStore.getState().openWindow('permissionOwners') : useUIStore.getState().openPlaceList(`point:${layer.id}`)}><List size={18}/></button>
        <button
          onClick={(event) => { event.stopPropagation(); setExpanded(value => !value) }}
          className="detect-window-icon-button shrink-0"
          title="Laaginstellingen"
          aria-expanded={expanded}
        >
          <Settings2 size={14} />
        </button>
      </div>

      {expanded && (
        <div className="mx-1 mb-2 mt-1 space-y-2 rounded-lg border border-gray-200 bg-white p-2 shadow-sm">
          {editableMetadata && (
            <>
              <div className="space-y-1">
                <div className="text-[11px] font-medium text-gray-600">Naam</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nameDraft}
                    onChange={event => setNameDraft(event.target.value)}
                    onKeyDown={event => {
                      if (event.key === 'Enter') saveName()
                      if (event.key === 'Escape') setNameDraft(layer.name)
                    }}
                    className="detect-form-field min-w-0 flex-1"
                    aria-label="Laagnaam"
                  />
                  <button
                    onClick={saveName}
                    disabled={!nameDraft.trim() || nameDraft.trim() === layer.name}
                    className="detect-window-primary-button disabled:opacity-40"
                  >
                    Opslaan
                  </button>
                </div>
              </div>

              <LayerColorSettings color={layer.color} fillOpacity={layer.fillOpacity} onColor={onChangeColor} onFillOpacity={onChangeFill} />
            </>
          )}

          <BuddyLayerPanel layer={layer} />

          {!layer.buddyLayerId && !layer.shareId && mergeTargets.length > 0 && (
            <div className="space-y-1">
              <label className="block text-[11px]" htmlFor={`merge-${layer.id}`}>Samenvoegen met een privélaag</label>
              <select id={`merge-${layer.id}`} value={mergeTarget} onChange={event => setMergeTarget(event.target.value)} className="detect-form-field w-full">
                <option value="">Kies een laag</option>
                {mergeTargets.map(target => <option key={target.id} value={target.id}>{target.name}</option>)}
              </select>
              <button disabled={!mergeTarget} className="detect-window-secondary-button w-full disabled:opacity-40" onClick={() => {
                const target = mergeTargets.find(item => item.id === mergeTarget)
                if (!target || !window.confirm(`Alle ${layer.points.length} punten uit “${layer.name}” verplaatsen naar “${target.name}”? De lege bronlaag verdwijnt. Beide blijven privé.`)) return
                mergePrivateLayers(layer.id, target.id)
              }}>Punten samenvoegen</button>
            </div>
          )}

          {canDelete && (
            <button
              onClick={handleDelete}
              className="detect-danger-button flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium"
            >
              <Trash2 size={15} />
              Laag verwijderen
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function UserLayerSection({ title, count, children }: { title: string; count: number; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false)
  const contentId = useId()
  return <section>
    <button type="button" aria-label={title} aria-expanded={expanded} aria-controls={contentId}
      onClick={() => setExpanded(value => !value)}
      className="flex w-full min-h-[44px] items-center gap-2 rounded px-1 py-1 text-left font-medium"
      style={{ color: 'var(--detect-accent)', fontSize: '0.9em' }}>
      {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
      {title === 'Imports' ? <Upload size={14} /> : <Layers size={14} />}
      <span>{title}</span><span className="ml-auto text-xs" style={{ color: 'var(--detect-window-muted)' }}>{count}</span>
    </button>
    <div id={contentId} hidden={!expanded}>{children}</div>
  </section>
}

/** De themaboom van Kaartlagen. Zuivere JSX zonder toestand: ook bruikbaar om de laagcatalogus uit te lezen. */
export function themeLayerTree(): ReactNode {
  return (
    <>
              {/* Steentijd (Stone Age) */}
              {isThemeVisible('Steentijd & Prehistorie') && (
                <LayerGroup title="Steentijd & Prehistorie" defaultExpanded={false} layerNames={['Hunebedden', 'Grafheuvels', 'Terpen', 'FAMKE Steentijd', 'FAMKE IJzertijd']}>
                  <LayerItem name="Hunebedden" type="overlay" />
                  <LayerItem name="Grafheuvels" type="overlay" />
                  <LayerItem name="Terpen" type="overlay" />
                  <LayerItem name="FAMKE Steentijd" type="overlay" />
                  <LayerItem name="FAMKE IJzertijd" type="overlay" />
                </LayerGroup>
              )}

              {/* Paleogeografische kaarten - eigen groep */}
              {isThemeVisible('Paleokaarten') && (
                <LayerGroup title="Paleokaarten" defaultExpanded={false} layerNames={['Paleokaart 9000 v.Chr.', 'Paleokaart 5500 v.Chr.', 'Paleokaart 2750 v.Chr.', 'Paleokaart 1500 v.Chr.', 'Paleokaart 500 v.Chr.', 'Paleokaart 100 n.Chr.', 'Paleokaart 800 n.Chr.']}>
                  <LayerItem name="Paleokaart 9000 v.Chr." type="overlay" />
                  <LayerItem name="Paleokaart 5500 v.Chr." type="overlay" />
                  <LayerItem name="Paleokaart 2750 v.Chr." type="overlay" />
                  <LayerItem name="Paleokaart 1500 v.Chr." type="overlay" />
                  <LayerItem name="Paleokaart 500 v.Chr." type="overlay" />
                  <LayerItem name="Paleokaart 100 n.Chr." type="overlay" />
                  <LayerItem name="Paleokaart 800 n.Chr." type="overlay" />
                </LayerGroup>
              )}

              {/* Archaeological Layers */}
              {isThemeVisible('Archeologische lagen') && (
                <LayerGroup title="Archeologische lagen" defaultExpanded={false} layerNames={['AMK Monumenten', 'AMK Romeins', 'AMK Steentijd', 'AMK Vroege ME', 'AMK Late ME', 'AMK Overig', 'Archeo Onderzoeken', 'Romeinse wegen (regio)', 'Romeinse wegen (Wereld)', 'Romeinse Forten']}>
                  <LayerItem name="AMK Monumenten" type="overlay" />
                  {/* AMK per periode */}
                  <LayerGroup title="Per periode" defaultExpanded={false} layerNames={['AMK Romeins', 'AMK Steentijd', 'AMK Vroege ME', 'AMK Late ME', 'AMK Overig']}>
                    <LayerItem name="AMK Romeins" type="overlay" />
                    <LayerItem name="AMK Steentijd" type="overlay" />
                    <LayerItem name="AMK Vroege ME" type="overlay" />
                    <LayerItem name="AMK Late ME" type="overlay" />
                    <LayerItem name="AMK Overig" type="overlay" />
                  </LayerGroup>
                  <LayerItem name="Archeo Onderzoeken" type="overlay" />
                  {/* Romeinse tijd - wegen en forten */}
                  <LayerGroup title="Romeinse tijd" defaultExpanded={false} layerNames={['Romeinse wegen (regio)', 'Romeinse wegen (Wereld)', 'Romeinse Forten']}>
                    <LayerItem name="Romeinse wegen (regio)" type="overlay" />
                    <LayerItem name="Romeinse wegen (Wereld)" type="overlay" />
                    <LayerItem name="Romeinse Forten" type="overlay" />
                  </LayerGroup>
                  {/* Vaste ARCHIS-vondstenlagen: laden pas als je ze aanzet */}
                  <LayerGroup title="ARCHIS-vondsten (heel Nederland)" defaultExpanded={false}>
                    <VasteLaagItem id="vast:archis-steentijd" />
                    <VasteLaagItem id="vast:archis-metaal" />
                    <VasteLaagItem id="vast:archis-aardewerk-vroeg" />
                    <VasteLaagItem id="vast:archis-aardewerk-laat" />
                    <VasteLaagItem id="vast:archis-verbrand-bot" />
                    <VasteLaagItem id="vast:archis-overig" />
                  </LayerGroup>
                </LayerGroup>
              )}

              {/* Archeologische verwachtingen */}
              {isThemeVisible('Archeologische verwachtingen') && (
                <LayerGroup title="Archeologische verwachtingen" defaultExpanded={false} layerNames={['Kansenkaart', 'Gemeentelijke verwachtingen', ...BESTEMMINGSPLAN_LAAGNAMEN, 'IKAW', 'UIKAV Punten', 'UIKAV Vlakken', 'UIKAV Expert', 'UIKAV Buffer', 'UIKAV Indeling']}>
                  <LayerItem name="Kansenkaart" type="overlay" />
                  <LayerItem name="Gemeentelijke verwachtingen" type="overlay" />
                  <LayerGroup title="Bestemmingsplannen" defaultExpanded={false} layerNames={BESTEMMINGSPLAN_LAAGNAMEN}>
                    {BESTEMMINGSPLAN_LAGEN.map(l => <LayerItem key={l.laag} name={l.laag} type="overlay" swatch={l.kleur} />)}
                  </LayerGroup>
                  <LayerItem name="IKAW" type="overlay" />
                  <LayerItem name="UIKAV Punten" type="overlay" />
                  <LayerItem name="UIKAV Vlakken" type="overlay" />
                  <LayerItem name="UIKAV Expert" type="overlay" />
                  <LayerItem name="UIKAV Buffer" type="overlay" />
                  <LayerItem name="UIKAV Indeling" type="overlay" />
                </LayerGroup>
              )}

              {/* Erfgoed & Monumenten */}
              {isThemeVisible('Erfgoed & Monumenten') && (
                <LayerGroup title="Erfgoed & Monumenten" defaultExpanded={false} layerNames={['Rijksmonumenten', 'Werelderfgoed', 'Religieus Erfgoed', 'Kastelen', 'Ruïnes']}>
                  <LayerItem name="Rijksmonumenten" type="overlay" />
                  <LayerItem name="Werelderfgoed" type="overlay" />
                  <LayerItem name="Religieus Erfgoed" type="overlay" />
                  <LayerItem name="Kastelen" type="overlay" />
                  <LayerItem name="Ruïnes" type="overlay" />
                </LayerGroup>
              )}

              {/* WOII & Militair */}
              {isThemeVisible('WOII & Militair') && (
                <LayerGroup title="WOII & Militair" defaultExpanded={false} layerNames={['WWII Bunkers', 'Slagvelden', 'Militaire Vliegvelden', 'Verdedigingslinies', 'Militaire Objecten', 'Inundatiegebieden']}>
                  <LayerItem name="WWII Bunkers" type="overlay" />
                  <LayerItem name="Slagvelden" type="overlay" />
                  <LayerItem name="Militaire Vliegvelden" type="overlay" />
                  <LayerItem name="Verdedigingslinies" type="overlay" />
                  <LayerItem name="Militaire Objecten" type="overlay" />
                  <LayerItem name="Inundatiegebieden" type="overlay" />
                </LayerGroup>
              )}

              {/* Hillshade & LiDAR Layers - via ArcGIS SDK */}
              {isThemeVisible('Hillshade & LiDAR') && (
                <LayerGroup title="Hillshade & LiDAR" defaultExpanded={false} layerNames={['AHN4 Hoogtekaart Kleur', 'AHN4 Hillshade NL', 'AHN4 Multi-Hillshade NL', 'AHN4 Hillshade Kleur', 'AHN 0.5m', 'AHN2 Multi-Hillshade (2007–2012)', 'LiDAR Vlaanderen 25cm (hillshade)', 'LiDAR Vlaanderen 25cm (skyview)', 'LiDAR Brussel 50cm (hillshade)', 'LiDAR Wallonië 50cm', 'LiDAR Noordrijn-Westfalen 1m', 'LiDAR Beieren 1m', 'Reliëf Duitsland (basemap.de)', 'LiDAR Engeland 1m']}>
                  <LayerItem name="AHN4 Hoogtekaart Kleur" type="overlay" />
                  <LayerItem name="AHN4 Hillshade NL" type="overlay" />
                  <LayerItem name="AHN4 Multi-Hillshade NL" type="overlay" />
                  <LayerItem name="AHN4 Hillshade Kleur" type="overlay" />
                  <LayerItem name="AHN 0.5m" type="overlay" />
                  <LayerItem name="AHN2 Multi-Hillshade (2007–2012)" type="overlay" />
                  <LayerGroup title="België" defaultExpanded={false} layerNames={['LiDAR Vlaanderen 25cm (hillshade)', 'LiDAR Vlaanderen 25cm (skyview)', 'LiDAR Brussel 50cm (hillshade)', 'LiDAR Wallonië 50cm']}>
                    <LayerItem name="LiDAR Vlaanderen 25cm (hillshade)" type="overlay" />
                    <LayerItem name="LiDAR Vlaanderen 25cm (skyview)" type="overlay" />
                    <LayerItem name="LiDAR Brussel 50cm (hillshade)" type="overlay" />
                    <LayerItem name="LiDAR Wallonië 50cm" type="overlay" />
                  </LayerGroup>
                  <LayerGroup title="Duitsland" defaultExpanded={false} layerNames={['LiDAR Noordrijn-Westfalen 1m', 'LiDAR Beieren 1m', 'Reliëf Duitsland (basemap.de)']}>
                    <LayerItem name="LiDAR Noordrijn-Westfalen 1m" type="overlay" />
                    <LayerItem name="LiDAR Beieren 1m" type="overlay" />
                    <LayerItem name="Reliëf Duitsland (basemap.de)" type="overlay" />
                  </LayerGroup>
                  <LayerGroup title="Engeland" defaultExpanded={false} layerNames={['LiDAR Engeland 1m']}>
                    <LayerItem name="LiDAR Engeland 1m" type="overlay" />
                  </LayerGroup>
                </LayerGroup>
              )}

              {/* Terrain Layers */}
              {isThemeVisible('Terrein & Bodem') && (
                <LayerGroup title="Terrein & Bodem" defaultExpanded={false} layerNames={['Veengebieden', 'Geomorfologie', 'Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900', 'Bodemkaart', 'Essen']}>
                  <LayerItem name="Veengebieden" type="overlay" />
                  <LayerItem name="Geomorfologie" type="overlay" />
                  <LayerGroup title="Stuifzand" defaultExpanded={false} layerNames={['Stuifzand actief', 'Stuifzand gefixeerd', 'Stuifzandrelict', 'Stuifzand rond 1900']}>
                    <LayerItem name="Stuifzand actief" type="overlay" />
                    <LayerItem name="Stuifzand gefixeerd" type="overlay" />
                    <LayerItem name="Stuifzandrelict" type="overlay" />
                    <LayerItem name="Stuifzand rond 1900" type="overlay" />
                  </LayerGroup>
                  <LayerItem name="Bodemkaart" type="overlay" />
                  <LayerItem name="Essen" type="overlay" />
                </LayerGroup>
              )}

              {/* Percelen - Kadaster & Landbouw */}
              {isThemeVisible('Percelen') && (
                <LayerGroup title="Percelen" defaultExpanded={false} layerNames={['Gewaspercelen', 'Kadastrale Grenzen']}>
                  <LayerItem name="Gewaspercelen" type="overlay" />
                  <LayerItem name="Kadastrale Grenzen" type="overlay" />
                </LayerGroup>
              )}

              {/* Provinciale Thema's */}
              {isThemeVisible("Provinciale Thema's") && (
                <LayerGroup title="Provinciale Thema's" defaultExpanded={false} layerNames={['Scheepswrakken', 'Woonheuvels ZH', 'Windmolens', 'Erfgoedlijnen', 'Oude Kernen', 'Relictenkaart Punten', 'Relictenkaart Lijnen', 'Relictenkaart Vlakken', 'Verdronken Dorpen']}>
                  {/* Zuid-Holland */}
                  <LayerGroup title="Zuid-Holland" defaultExpanded={false} layerNames={['Scheepswrakken', 'Woonheuvels ZH', 'Windmolens', 'Erfgoedlijnen', 'Oude Kernen']}>
                    <LayerItem name="Scheepswrakken" type="overlay" />
                    <LayerItem name="Woonheuvels ZH" type="overlay" />
                    <LayerItem name="Windmolens" type="overlay" />
                    <LayerItem name="Erfgoedlijnen" type="overlay" />
                    <LayerItem name="Oude Kernen" type="overlay" />
                  </LayerGroup>
                  {/* Gelderland */}
                  <LayerGroup title="Gelderland" defaultExpanded={false} layerNames={['Relictenkaart Punten', 'Relictenkaart Lijnen', 'Relictenkaart Vlakken']}>
                    <LayerItem name="Relictenkaart Punten" type="overlay" />
                    <LayerItem name="Relictenkaart Lijnen" type="overlay" />
                    <LayerItem name="Relictenkaart Vlakken" type="overlay" />
                  </LayerGroup>
                  {/* Zeeland */}
                  <LayerGroup title="Zeeland" defaultExpanded={false} layerNames={['Verdronken Dorpen']}>
                    <LayerItem name="Verdronken Dorpen" type="overlay" />
                  </LayerGroup>
                </LayerGroup>
              )}

              {/* Fossils, Minerals & Gold */}
              {isThemeVisible('Fossielen, Mineralen & Goud') && (
                <LayerGroup title="Fossielen, Mineralen & Goud" defaultExpanded={false} layerNames={['Fossiel Hotspots', 'Mineralen Hotspots', 'Goudrivieren', 'Fossielen Nederland', 'Fossielen België', 'Fossielen Duitsland', 'Fossielen Frankrijk']}>
                  <LayerItem name="Fossiel Hotspots" type="overlay" />
                  <LayerItem name="Mineralen Hotspots" type="overlay" />
                  <LayerItem name="Goudrivieren" type="overlay" />
                  <LayerItem name="Fossielen Nederland" type="overlay" />
                  <LayerItem name="Fossielen België" type="overlay" />
                  <LayerItem name="Fossielen Duitsland" type="overlay" />
                  <LayerItem name="Fossielen Frankrijk" type="overlay" />
                </LayerGroup>
              )}

              {/* België */}
              <LayerGroup title="België" defaultExpanded={false} layerNames={['Monumenten BE', 'Archeo Zones BE', 'Arch Sites BE', 'Erfgoed Landschap BE', 'CAI Elementen']}>
                <LayerItem name="Monumenten BE" type="overlay" />
                <LayerItem name="Archeo Zones BE" type="overlay" />
                <LayerItem name="Arch Sites BE" type="overlay" />
                <LayerItem name="Erfgoed Landschap BE" type="overlay" />
                <LayerItem name="CAI Elementen" type="overlay" />
              </LayerGroup>

              {/* Noorwegen (22-12-2026) */}
              <LayerGroup title="Noorwegen" defaultExpanded={false} layerNames={['Topokaart NO', 'LiDAR NO (hillshade)', 'LiDAR NO (lokaal reliëf)', 'Kulturminner NO', 'Beschermingszones NO', 'Løsmasser NO']}>
                <LayerItem name="Topokaart NO" type="overlay" />
                <LayerItem name="LiDAR NO (hillshade)" type="overlay" />
                <LayerItem name="LiDAR NO (lokaal reliëf)" type="overlay" />
                <LayerItem name="Kulturminner NO" type="overlay" />
                <LayerItem name="Beschermingszones NO" type="overlay" />
                <LayerItem name="Løsmasser NO" type="overlay" />
                <VasteLaagItem id="vast:no-steentijd-telemark" />
              </LayerGroup>

              {/* Frankrijk */}
              <LayerGroup title="Frankrijk" defaultExpanded={false} layerNames={[
                'Sites Classés Bretagne', 'Sites Classés Normandie', 'Sites Classés Hauts-de-France',
                'Sites Classés Grand Est', 'Sites Classés Île-de-France', 'Sites Classés Centre-Val de Loire',
                'Sites Classés Bourgogne-FC', 'Sites Classés Pays de la Loire', 'Sites Classés Nouvelle-Aquitaine',
                'Sites Classés Auvergne-RA', 'Sites Classés Occitanie', 'Sites Classés PACA', 'Sites Classés Corse',
                'Monumenten IDF', 'Hist. Gebouwen FR', 'INRAP Sites FR', 'Archeo Sites Bretagne',
                'Operaties Bretagne', 'Archeo Parijs', 'Sites Patrimoine Occitanie', 'Sites Patrimoine PACA',
                'Sites Patrimoine Normandie', 'Maginotlinie'
              ]}>
                {/* Sites Classés per regio */}
                <LayerGroup title="Sites Classés (13 regio's)" defaultExpanded={false} layerNames={[
                  'Sites Classés Bretagne', 'Sites Classés Normandie', 'Sites Classés Hauts-de-France',
                  'Sites Classés Grand Est', 'Sites Classés Île-de-France', 'Sites Classés Centre-Val de Loire',
                  'Sites Classés Bourgogne-FC', 'Sites Classés Pays de la Loire', 'Sites Classés Nouvelle-Aquitaine',
                  'Sites Classés Auvergne-RA', 'Sites Classés Occitanie', 'Sites Classés PACA', 'Sites Classés Corse'
                ]}>
                  <LayerItem name="Sites Classés Bretagne" type="overlay" />
                  <LayerItem name="Sites Classés Normandie" type="overlay" />
                  <LayerItem name="Sites Classés Pays de la Loire" type="overlay" />
                  <LayerItem name="Sites Classés Centre-Val de Loire" type="overlay" />
                  <LayerItem name="Sites Classés Île-de-France" type="overlay" />
                  <LayerItem name="Sites Classés Hauts-de-France" type="overlay" />
                  <LayerItem name="Sites Classés Grand Est" type="overlay" />
                  <LayerItem name="Sites Classés Bourgogne-FC" type="overlay" />
                  <LayerItem name="Sites Classés Nouvelle-Aquitaine" type="overlay" />
                  <LayerItem name="Sites Classés Auvergne-RA" type="overlay" />
                  <LayerItem name="Sites Classés Occitanie" type="overlay" />
                  <LayerItem name="Sites Classés PACA" type="overlay" />
                  <LayerItem name="Sites Classés Corse" type="overlay" />
                </LayerGroup>
                <LayerItem name="Monumenten IDF" type="overlay" />
                <LayerItem name="Hist. Gebouwen FR" type="overlay" />
                <LayerItem name="INRAP Sites FR" type="overlay" />
                <LayerItem name="Archeo Sites Bretagne" type="overlay" />
                <LayerItem name="Operaties Bretagne" type="overlay" />
                <LayerItem name="Archeo Parijs" type="overlay" />
                <LayerItem name="Sites Patrimoine Occitanie" type="overlay" />
                <LayerItem name="Sites Patrimoine PACA" type="overlay" />
                <LayerItem name="Sites Patrimoine Normandie" type="overlay" />
                <LayerItem name="Maginotlinie" type="overlay" />
              </LayerGroup>

              {/* Recreation */}
              {isThemeVisible('Recreatie') && (
                <LayerGroup title="Recreatie" defaultExpanded={false} layerNames={['Parken', 'Speeltuinen', 'Strandjes']}>
                  <LayerItem name="Parken" type="overlay" />
                  <LayerItem name="Speeltuinen" type="overlay" />
                  <LayerItem name="Strandjes" type="overlay" />
                </LayerGroup>
              )}

    </>
  )
}

/** Opgenomen routes als eigen laag (22-12-2026): aan = de nieuwste route, de lijst opent Mijn routes. */
function RoutesLayerItem() {
  const savedRoutes = useRouteRecordingStore(state => state.savedRoutes)
  const visibleRouteIds = useRouteRecordingStore(state => state.visibleRouteIds)
  if (!savedRoutes.length) return null
  const aan = savedRoutes.some(r => visibleRouteIds.has(r.id))
  const wissel = () => {
    const st = useRouteRecordingStore.getState()
    if (aan) st.hideAllRoutes(); else st.showRoute(savedRoutes[0].id)
  }
  return (
    <div className="border-b border-gray-100 py-0.5">
      <div className="detect-layer-row flex items-center gap-2 rounded px-1 py-1">
        <button onClick={wissel} className="detect-layer-visibility rounded flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: aan ? 'var(--detect-accent)' : 'transparent', border: `2px solid ${aan ? 'var(--detect-accent)' : 'var(--detect-window-muted)'}` }}
          title={aan ? 'Routes verbergen' : 'Nieuwste route tonen'} aria-label={aan ? 'Routes verbergen' : 'Nieuwste route tonen'}>
          {aan && <Check size={11} strokeWidth={3} color="white" />}
        </button>
        <button onClick={wissel} className="detect-layer-name min-w-0 flex-1 truncate text-left text-gray-700" style={{ fontSize: '0.9em' }}>
          <span className="block truncate">Routes</span>
          <span className="block text-[10px]" style={{ color: 'var(--detect-window-muted)' }}>Privé</span>
        </button>
        <span className="flex-shrink-0 text-[10px] text-gray-400">{savedRoutes.length}</span>
        <button type="button" className="detect-window-icon-button shrink-0" style={{ minWidth: 44, minHeight: 44 }} aria-label="Mijn routes" title="Mijn routes"
          onClick={() => useUIStore.getState().openWindow('routeDashboard')}><List size={18} /></button>
      </div>
    </div>
  )
}

export function ThemesPanel() {
  const themesPanelOpen = useUIStore(state => state.activeWindow === 'layers')
  const toggleThemesPanel = useUIStore(state => state.toggleThemesPanel)
  const openWindow = useUIStore(state => state.openWindow)
  const { layers: customLayers, toggleVisibility, removeLayer, updateLayer } = useCustomPointLayerStore()
  const importedLayers = useCustomLayerStore(state => state.layers)
  const alleDatasets = useDatasetStore(state => state.datasets)
  const datasetLayers = alleDatasets.filter(d => !d.vast)
  const standalonePointLayers = getStandalonePointLayers(customLayers, importedLayers, { includeReadOnly: true })
  const buddyError = useBuddySyncStore(state => state.error)
  const refreshBuddies = useBuddySyncStore(state => state.refresh)
  const visible = useLayerStore(state => state.visible)
  const [query, setQuery] = useState('')
  const [activeOpen, setActiveOpen] = useState(false)

  // State for special projects section
  const [specialProjectsOpen, setSpecialProjectsOpen] = useState(false)

  useEffect(() => {
    if (!themesPanelOpen) setQuery('')
  }, [themesPanelOpen])

  const themeTree = themeLayerTree()

  const catalog = buildCatalog(themeTree)
  const activeEntries = catalog.filter(entry => entry.kind !== 'base' && (entry.kind === 'vast' ? alleDatasets.some(d => d.id === entry.name && d.zichtbaar) : visible[entry.name]))
  const searchTerm = normalize(query.trim())
  const results = searchTerm.length >= 2
    ? catalog.filter(entry => normalize(`${entry.label} ${entry.name} ${entry.path}`).includes(searchTerm))
    : null

  return (
    <AppWindow
      isOpen={themesPanelOpen}
      title="Kaartlagen"
      icon={<Layers size={18} />}
      placement="right"
      onClose={toggleThemesPanel}
    >
      <div className="p-2">
            <div className="relative mb-2">
              <Search size={15} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              <input
                type="text"
                enterKeyHint="search"
                value={query}
                onChange={event => setQuery(event.target.value)}
                onClick={event => event.stopPropagation()}
                placeholder="Zoek een laag"
                aria-label="Zoek een laag"
                className="w-full pl-8 pr-8 py-2 bg-gray-100 rounded-lg border-0 outline-none focus:ring-2 focus:ring-blue-500"
                style={{ fontSize: '1em' }}
              />
              {query && (
                <button type="button" aria-label="Zoekterm wissen" onClick={(event) => { event.stopPropagation(); setQuery('') }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 border-0 outline-none bg-transparent text-gray-400 hover:text-gray-600">
                  <X size={15} />
                </button>
              )}
            </div>

            {results ? (
              <div className="mb-2">
                <SectionTitle>{results.length === 0 ? 'Geen lagen gevonden' : `${results.length} ${results.length === 1 ? 'laag' : 'lagen'} gevonden`}</SectionTitle>
                {results.map(entry => <CatalogRow key={entry.key} entry={entry} />)}
              </div>
            ) : (
              <>
            {activeEntries.length > 0 && (
              <div className="mb-2">
                <button
                  type="button"
                  onClick={(event) => { event.stopPropagation(); setActiveOpen(open => !open) }}
                  aria-expanded={activeOpen}
                  className="w-full flex items-center gap-1 py-1 px-1 mb-1 border-0 outline-none bg-transparent text-left"
                >
                  <ChevronRight size={14} className={`text-blue-500 transition-transform ${activeOpen ? 'rotate-90' : ''}`} />
                  <span className="text-blue-600 font-medium" style={{ fontSize: '0.95em' }}>Actief ({activeEntries.length})</span>
                  {!activeOpen && (
                    <span className="ml-1 min-w-0 flex-1 truncate text-gray-400" style={{ fontSize: '0.8em' }}>
                      {activeEntries.map(entry => entry.label).join(', ')}
                    </span>
                  )}
                </button>
                {activeOpen && activeEntries.map(entry => <CatalogRow key={entry.key} entry={entry} />)}
              </div>
            )}

            {/* Basiskaart: precies één keuze */}
            <div className="mb-2">
              <SectionTitle border={activeEntries.length > 0}>Basiskaart</SectionTitle>
              <div role="radiogroup" aria-label="Basiskaart" className="space-y-0">
                {BASE_ENTRIES.map(entry => (
                  <LayerItem key={entry.name} name={entry.name} type="base" hasOverlay={entry.hasOverlay} displayName={entry.label} />
                ))}
              </div>
              <h4 className="px-1 pt-2 pb-0.5 text-gray-500" style={{ fontSize: '0.8em' }}>Historische kaarten NL (over de basiskaart)</h4>
              <div className="space-y-0">
                {HISTORIC_OVERLAY_ENTRIES.map(entry => (
                  <LayerItem key={entry.name} name={entry.name} type="overlay" hasOverlay />
                ))}
              </div>
            </div>

            {/* Thema's - inklapbare groepen */}
            <div className="mb-2">
              <SectionTitle border>Thema&apos;s</SectionTitle>
              {themeTree}

              {/* Specials (3D) - externe 3D archeologische sites */}
              {isSpecialSectionVisible('Specials (3D)') && (
                <div className="mb-2">
                  <button
                    onClick={(e) => { e.stopPropagation(); setSpecialProjectsOpen(!specialProjectsOpen) }}
                    className="w-full flex items-center gap-1 py-1 px-1 hover:bg-purple-50 rounded transition-colors border-0 outline-none bg-transparent"
                  >
                    {specialProjectsOpen ? (
                      <ChevronDown size={14} className="text-purple-500" />
                    ) : (
                      <ChevronRight size={14} className="text-purple-500" />
                    )}
                    <Globe size={12} className="text-purple-500" />
                    <span className="text-purple-600 font-medium" style={{ fontSize: '0.95em' }}>Specials (3D)</span>
                    <ExternalLink size={10} className="text-purple-400 ml-auto" />
                  </button>

                  {specialProjectsOpen && (
                    <div className="mt-1" onClick={(e) => e.stopPropagation()}>
                      {/* Individuele sites */}
                      {SPECIAL_PROJECTS.map((project) => (
                        <a
                          key={project.name}
                          href={project.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="w-full flex items-center justify-between py-1.5 pl-6 pr-2 hover:bg-purple-50 rounded transition-colors text-left"
                          style={{ fontSize: 'inherit' }}
                        >
                          <div className="flex flex-col">
                            <span className="text-gray-700">{project.name}</span>
                            <span className="text-gray-400" style={{ fontSize: '0.8em' }}>{project.desc}</span>
                          </div>
                          <ExternalLink size={12} className="text-purple-400 flex-shrink-0 ml-2" />
                        </a>
                      ))}

                      {/* Divider */}
                      <div className="border-t border-gray-200 my-1.5 mx-2" />

                      {/* Platforms */}
                      {HERITAGE_PLATFORMS.map((platform) => (
                        <a
                          key={platform.name}
                          href={platform.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="w-full flex items-center justify-between py-1.5 pl-6 pr-2 hover:bg-purple-50 rounded transition-colors text-left"
                          style={{ fontSize: 'inherit' }}
                        >
                          <div className="flex flex-col">
                            <span className="text-gray-700 font-medium">{platform.name}</span>
                            <span className="text-gray-400" style={{ fontSize: '0.8em' }}>{platform.desc}</span>
                          </div>
                          <ExternalLink size={12} className="text-purple-400 flex-shrink-0 ml-2" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Inklappen verandert alleen de lijst, nooit de kaartzichtbaarheid. */}
            <div className="mb-2 border-t border-gray-100 pt-2">
              <SectionTitle>Eigen lagen &amp; imports</SectionTitle>
              <UserLayerSection title="Eigen lagen" count={standalonePointLayers.length}>
              <p className="px-1 text-[11px] mb-1" style={{ color: 'var(--detect-window-muted)' }}>Nieuwe lagen zijn privé. Delen stel je in via de laaginstellingen.</p>
              {standalonePointLayers.map(layer => (
                <PointLayerItem
                  key={layer.id}
                  layer={layer}
                  onToggle={() => toggleVisibility(layer.id)}
                  onDelete={() => removeLayer(layer.id)}
                  onRename={(name) => updateLayer(layer.id, { name })}
                  onChangeColor={(color) => updateLayer(layer.id, { color })}
                  onChangeFill={(fillOpacity) => updateLayer(layer.id, { fillOpacity })}
                />
              ))}
              <RoutesLayerItem />
              </UserLayerSection>
              <BuddyWriteStatus />
              {buddyError && (
                <div role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-700">
                  <p>{buddyError}</p>
                  <button onClick={refreshBuddies} className="mt-1 underline">Opnieuw proberen</button>
                </div>
              )}
              <UserLayerSection title="Imports" count={importedLayers.length + datasetLayers.length}>
              <p className="px-1 text-[11px] mb-1" style={{ color: 'var(--detect-window-muted)' }}>Geïmporteerde kaarten. Eigen lagen leg je hier overheen.</p>
              {importedLayers.length === 0 && datasetLayers.length === 0 && <p className="px-1 text-[11px]">Nog geen imports</p>}
              {datasetLayers.map(meta => <DatasetLayerItem key={meta.id} meta={meta} />)}
              {importedLayers.map(layer => (
                <CustomLayerItem key={layer.id} layer={layer} compact />
              ))}
              </UserLayerSection>
              <div className="grid grid-cols-2 gap-2 px-1 pt-2">
                <button
                  onClick={(event) => { event.stopPropagation(); openWindow('createLayer', 'layers') }}
                  className="detect-window-primary-button flex items-center justify-center gap-1 px-2 py-2 text-xs"
                >
                  <Plus size={14} /> Nieuwe laag
                </button>
                <button
                  onClick={(event) => { event.stopPropagation(); openWindow('importLayer', 'layers') }}
                  className="detect-window-secondary-button flex items-center justify-center gap-1 px-2 py-2 text-xs"
                >
                  <Upload size={14} /> Importeren
                </button>
              </div>
            </div>

              </>
            )}
      </div>
    </AppWindow>
  )
}

export interface CatalogEntry {
  key: string
  name: string
  label: string
  path: string
  kind: 'base' | 'overlay' | 'france' | 'vast'
  hasOverlay?: boolean
}

const BASE_ENTRIES = [
  { name: 'Esri (licht)', label: 'Lichtgrijs (wereld)', hasOverlay: false },
  { name: 'OpenStreetMap', label: 'OpenStreetMap', hasOverlay: false },
  { name: 'Luchtfoto', label: 'Luchtfoto (NL)', hasOverlay: true },
  { name: 'Luchtfoto (BE)', label: 'Luchtfoto (BE)', hasOverlay: true },
  { name: 'Satelliet (wereld)', label: 'Satelliet (wereld)', hasOverlay: true },
]

const HISTORIC_OVERLAY_ENTRIES = [
  { name: 'TMK 1850' },
  { name: 'Bonnebladen 1900' },
  { name: 'Topotijdreis' },
]

export function normalize(value: string) {
  return value.toLocaleLowerCase('nl').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/** Leest alle lagen uit de themaboom, zodat zoeken en Actief altijd gelijk lopen met de boom. */
export function buildCatalog(themeTree: ReactNode): CatalogEntry[] {
  const entries: CatalogEntry[] = [
    ...BASE_ENTRIES.map(entry => ({ key: `base:${entry.name}`, name: entry.name, label: entry.label, path: 'Basiskaart', kind: 'base' as const, hasOverlay: entry.hasOverlay })),
    { key: 'base:Hybride (wereld)', name: 'Hybride (wereld)', label: 'Hybride (wereld)', path: 'Basiskaart', kind: 'base' },
    ...HISTORIC_OVERLAY_ENTRIES.map(entry => ({ key: `overlay:${entry.name}`, name: entry.name, label: layerDisplayName(entry.name), path: 'Historische kaarten NL', kind: 'overlay' as const, hasOverlay: true })),
  ]
  const walk = (node: ReactNode, path: string[]) => {
    Children.forEach(node, child => {
      if (!isValidElement(child)) return
      const props = child.props as { children?: ReactNode, title?: string, name?: string, displayName?: string }
      if (child.type === VasteLaagItem && (props as { id?: string }).id) {
        const id = (props as { id: string }).id
        const info = vasteLaagInfo(id)
        if (info) entries.push({ key: `vast:${id}`, name: id, label: info.naam, path: path.join(' › '), kind: 'vast' })
        return
      }
      if (child.type === LayerItem && props.name) {
        entries.push({ key: `overlay:${props.name}`, name: props.name, label: props.displayName || layerDisplayName(props.name), path: path.join(' › '), kind: 'overlay' })
        return
      }
      if (child.type === LayerGroup && props.title) {
        if (props.title === 'Frankrijk') {
          FRANCE_RESEARCH_LAYER_DEFINITIONS.forEach(layer => entries.push({
            key: `france:${layer.name}`, name: layer.name, label: layer.name,
            path: [...path, 'Frankrijk', FRANCE_GROUP_TITLES[layer.group]].join(' › '), kind: 'france',
          }))
        }
        walk(props.children, [...path, props.title])
        return
      }
      if (props.children) walk(props.children, path)
    })
  }
  walk(themeTree, [])
  const seen = new Set<string>()
  return entries.filter(entry => !seen.has(entry.key) && seen.add(entry.key))
}

function CatalogRow({ entry }: { entry: CatalogEntry }) {
  if (entry.kind === 'france') {
    const layer = FRANCE_RESEARCH_LAYER_DEFINITIONS.find(definition => definition.name === entry.name)
    return layer ? <FranceResearchRow layer={layer} note={entry.path} /> : null
  }
  if (entry.kind === 'vast') return <VasteLaagItem id={entry.name} note={entry.path} />
  if (entry.name === 'Hybride (wereld)') {
    return <LayerItem name="Satelliet (wereld)" type="base" hasOverlay note="Basiskaart · met Hybride als variant" />
  }
  return <LayerItem name={entry.name} type={entry.kind === 'base' ? 'base' : 'overlay'} hasOverlay={entry.hasOverlay} displayName={entry.label} note={entry.path} />
}

function SectionTitle({ children, border = false }: { children: ReactNode, border?: boolean }) {
  return (
    <div className={`flex items-center gap-1 py-1 px-1 mb-1 ${border ? 'border-t border-gray-100 pt-2' : ''}`}>
      <span className="text-blue-600 font-medium" style={{ fontSize: '0.95em' }}>{children}</span>
    </div>
  )
}
