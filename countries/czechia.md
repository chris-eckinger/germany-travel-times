# Czechia: the data

Stands alone; not joined to a neighbour yet. Built by `./build_country_alone.sh czechia` from the files of `countries/czechia-sources.json`; the finished files are in `country-data/czechia/`. Files fetched on 22 December 2026.

## Timetables

| File | What | Licence, read at the source | Credit |
|---|---|---|---|
| `cz-czptt-gtfs.zip` | all passenger trains of the country | CC0 1.0 | none required |
| `cz-jdf-gtfs.zip` | all buses, trams, trolleybuses and the metro of the country | CC BY 4.0 | Oběhy; PID (ROPID); IDS JMK (KORDIS JMK); DELFI e.V. |

- Source page of both, with the licences: https://motis.obehy.cz/get-feeds/. It asks to credit the names above when a file is used, and Oběhy too for the CC BY file; both files also need the credit "© OpenStreetMap contributors" (ODbL).
- The bus file is made from the official national timetable (https://portal.cisjr.cz/pub/) and the files of PID (https://pid.cz/o-systemu/opendata/, CC BY 4.0) and IDS JMK (CC BY).
- Both cover 13 December 2026 to 11 December 2027.
- robots.txt of motis.obehy.cz allows all clients, but names AI crawlers as unwanted and says "ai-train=no". Only the published files were fetched, with the client name "transit-map-builder". Whether that is acceptable is a question for the owner.

Walking paths and outline: OpenStreetMap (ODbL). Residents: Kontur Population (CC BY 4.0).

## Days

| Kind of day | Date | Trips in the merged file |
|---|---|---:|
| Monday–Thursday | Thursday 7 January 2027 | 159,160 |
| Friday | 8 January 2027 | 159,350 |
| Saturday | 9 January 2027 | 74,022 |
| Sunday | 10 January 2027 | 74,209 |

No school or public holiday; the Christmas holidays end on 3 January.

## What the merging did

- 1,199 pairs of trips a passenger stays seated between became one trip; 85 double trips went.
- 38,118 stations. Stops of one name within 200 m (400 m for train stations) are one station.

## Tiles

111,715 larger tiles and 288,953 finer ones (where at least 20 people live in the larger tile); 74 tiles of open water left out. 10,495,372 residents; 53,079 people of the population grid lie outside the tiles. The whole country fitted into memory, so there is no split.

## Checks

- **Closures:** departures of trains at the 60 largest stations on the four days against 13–24 January and 4 February: all within 10 %. Largest differences: Ústí nad Labem 275 against 289, Hradec Králové on Sunday 203 against 219. Metro and trams run the same number of trips.
- **Trips against the published files:** 60 trains and 60 other trips of 7 January drawn at random, read by a separate script that shares no code with ours: all 120 are in the merged file with the same times at every stop, within 600 m.
- **Walking tables against a plain search:** 40 tiles, 203 entries, no difference (8 more could not be compared).
- **Rules of the walking tables** (`walking/check_tables.py`): the only complaint is "centre of tile", because that check expects the larger tiles and the finer ones are smaller.
- **Service days** (`prep/verify_outputs.py`): times and numbers agree with the database on all four days. Its comparison of the German ticket was left out, because it does not apply to another country.

## Gaps and limits

- Trains end at or near the border stations. That matters when the country is joined to its neighbours.
- Many bus trips run only when ordered in advance; they count as normal trips.
- Some German lines near the border are in the bus file (from DELFI). When Germany is joined they are there twice, and one copy has to go.

## Not checked

- No trip was compared with an official journey planner, only with the published timetable files.
- Whether tiles at the border overlap with Germany's.
- How complete the national bus file is for small operators.
- "D-Ticket only" (Hrádek nad Nisou, Varnsdorf, Vejprty) comes from COUNTRY-RESEARCH.md; it was not read again in the tariff.
