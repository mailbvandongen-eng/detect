#!/usr/bin/env node
/**
 * Maakt de vaste ARCHIS-lagen voor Detect: gzip-bestanden in public/data/archis/ en
 * de catalogus src/datasets/vasteLagenCatalogus.json (naam, aantallen, versie).
 *
 * De bronbestanden maakt /root/server/tools/archis-detect.py uit ARCHIS 2 (CC0).
 * Gebruik:  node scripts/build-archis-vaste-lagen.mjs [bronmap]
 * Bronmap standaard: /root/apps/bobvindt/public/p-31dmxgfvnor0/lagen
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { schoonDataset } from './contactgegevens.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const bron = process.argv[2] || '/root/apps/bobvindt/public/p-31dmxgfvnor0/lagen'
const uit = join(root, 'public/data/archis')
mkdirSync(uit, { recursive: true })

// id, bronbestand, kleur, korte naam voor de kaartlagenlijst
const LAGEN = [
  ['steentijd', 'archis-steentijd-nederland.json', '#d97706', 'Steentijd', 'Alle vondsten uit de steentijd: Paleolithicum, Mesolithicum en Neolithicum.'],
  ['metaal', 'archis-metaal-nederland.json', '#0e7490', 'Metaal', 'Alle metaalvondsten: goud, zilver, brons, koper, ijzer, lood, tin en meer.'],
  ['aardewerk-vroeg', 'archis-aardewerk-prehistorie-romeins-nederland.json', '#c2410c', 'Aardewerk oud', 'Aardewerk uit de steentijd, bronstijd, ijzertijd en Romeinse tijd (zonder baksteen en dakpan).'],
  ['aardewerk-laat', 'archis-aardewerk-middeleeuwen-nieuwe-tijd-nederland.json', '#7c3aed', 'Aardewerk nieuw', 'Aardewerk vanaf de vroege middeleeuwen, plus aardewerk zonder bekende periode (zonder baksteen en dakpan).'],
  ['verbrand-bot', 'archis-verbrand-bot-nederland.json', '#be123c', 'Verbrand bot', 'Crematieresten en verbrand bot (dierlijk, menselijk of onbekend).'],
  // Noorwegen (22-12-2026): bron is een volledig pad (gemaakt met /root/server/tools/noorwegen-steentijd.py)
  ['no-steentijd-telemark', '/root/data/noorwegen/no-steentijd-telemark.json', '#b45309', 'Steentijd Telemark', 'Steentijd in Telemark (Noorwegen): woonplaatsen, activiteitsgebieden en losse vondsten zoals geslepen bijlen, schachtgatbijlen, pijlpunten en vuursteen. Uit de Noorse monumentenregistratie (Riksantikvaren).'],
  ['overig', 'archis-overig-nederland.json', '#4d7c0f', 'Overig', 'Alles wat niet in de andere ARCHIS-lagen staat: graven, bot, glas, natuursteen, schepen, sporen zoals funderingen en grachten, plus vindplaatsen die alleen in ARCHIS 1 staan.'],
]

const catalogus = []
for (const [id, bestand, kleur, kort, uitleg] of LAGEN) {
  let tekst = readFileSync(bestand.startsWith('/') ? bestand : join(bron, bestand))
  const data = JSON.parse(tekst.toString('utf8'))
  if (data.detectDataset !== 1) throw new Error(`${bestand}: geen detectDataset`)
  // Telefoonnummers, adressen, mail en vindernamen gaan eruit voordat het bestand openbaar wordt.
  const geschoond = schoonDataset(data)
  if (geschoond) tekst = Buffer.from(JSON.stringify(data), 'utf8')
  const gz = gzipSync(tekst, { level: 9 })
  const gzNaam = `${bestand.split('/').pop()}.gz`
  writeFileSync(join(uit, gzNaam), gz)
  catalogus.push({
    id: id.startsWith('no-') ? `vast:${id}` : `vast:archis-${id}`, naam: data.naam, kort, uitleg, kleur, bestand: gzNaam, bestandsnaam: bestand.split('/').pop(),
    plekken: data.plekken.lon.length, vondsten: data.vondsten.p.length,
    rev: `${data.gemaakt}-${createHash('sha1').update(gz).digest('hex').slice(0, 8)}`,
    bron: data.bron, bronUrl: data.bronUrl, licentie: data.licentie,
    mb: +(gz.length / 1048576).toFixed(1),
  })
  console.log(`${data.naam}: ${catalogus.at(-1).plekken} plekken, ${catalogus.at(-1).vondsten} vondsten, ${catalogus.at(-1).mb} MB gz, ${geschoond} teksten zonder contactgegevens`)
}
writeFileSync(join(root, 'src/datasets/vasteLagenCatalogus.json'), JSON.stringify(catalogus, null, 1) + '\n')
