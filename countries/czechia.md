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
- robots.txt of motis.obehy.cz allows all clients, but names AI crawlers as unwanted and says "ai-train=no". The two published files and the page with the licences were fetched on 22 December 2026 by an automated client named "transit-map-builder". Nothing more is fetched automatically until the owner has decided.

Walking paths and outline: OpenStreetMap (ODbL). Residents: Kontur Population (CC BY 4.0).

## Days

| Kind of day | Buses, trams, metro | Trains | Trips |
|---|---|---|---:|
| Monday–Thursday | Thursday 7 January 2027 | the same | 160,536 |
| Friday | 8 January 2027 | the same | 160,726 |
| Saturday | 9 January 2027 | 2 January 2027 | 74,547 |
| Sunday | 10 January 2027 | 3 January 2027 | 74,856 |

2 and 3 January are the project's dates for trains. Czech school holidays last until 3 January, so buses, trams and the metro are taken a week later. The replacement buses of the rail file follow the trains.

**Closures** (`prep/check_closures.py` on the whole year of the rail file, public holidays named): missing train calls 0.88 % on 7, 0.51 % on 8, **1.32 % on 2 and 1.22 % on 3 January**. The last two are above the check's limit of 1 % and were taken all the same: 9 and 10 January miss 1.22 % and 1.18 %, 16 and 17 January 1.06 % each. The usual state is measured over the year and includes summer trains (Adršpach, Teplice nad Metují). Really short: Praha Masarykovo nádraží (97 of 194 S trains on Saturday, 167 of 267 on Thursday), Horní Lideč (0 to 1 of about 50), Vsetín (38 of 72).

## What the merging did

- 1,195 pairs of trips a passenger stays seated between became one trip; 85 double trips went.
- 38,132 stations. Stops of one name within 200 m (400 m for train stations) are one station. Every platform stays a stop of its own with `parent_station`.

## Change times

- **Largest:** Praha hlavní nádraží (995 trains, 14 platforms).
- **Large:** Brno, Kolín, Olomouc, Pardubice, Ostrava-Svinov, Plzeň, Kralupy nad Vltavou, Hradec Králové, České Budějovice, Liberec, Česká Třebová, Přerov, Břeclav, Beroun, Havlíčkův Brod, Bohumín, Zábřeh na Moravě.
- Platforms are named in the rail file. Praha-Libeň (417 trains, 3 platforms), Praha-Vršovice (7) and Ústí nad Labem (6) stay below the limit of 8 platforms.
- "S" plus a number is an ordinary local train here, also around Prague and Brno: it uses the normal platforms and counts as a train, as in the Netherlands.
- The files give no change time for a whole station. 651 general entries of "0 seconds" for pairs of platforms were left out: taken as the change time of the station they would have made changes at 287 stations instant. 25,678 entries for certain pairs of trips are kept in `change-times.bin`, but not used.

## Tiles

The country stands in 111,715 larger tiles and 288,953 finer ones (where at least 20 people live in the larger tile); 74 tiles of open water left out, 1,401 larger tiles have no residents, stop or path. 10,495,372 residents; 53,079 people of the population grid lie outside the tiles. The whole country fitted into memory, so there is no split.

## Checks

- **Trips against the published files:** 60 trains and 60 other trips each of the weekday, Saturday and Sunday, drawn at random and read by a separate script that shares no code with ours: all 360 are in the merged file with the same times at every stop, within 600 m.
- **Walking tables against a plain search:** 40 tiles, 197 entries, no difference; 20 tiles skipped, because their lists reach further than that search looks.
- **Rules of the walking tables** (`walking/check_tables.py`): the only complaint is "centre of tile", because that check expects the larger tiles and the finer ones are smaller.
- **Service days** (`prep/verify_outputs.py`): times and numbers agree with the database on all four days. Its comparison of the German ticket was left out, because it does not apply to another country.
- **Trip facts:** one row per trip on all four days. **Border strip:** unpacks again (6.0 million nodes, 6.3 million edges).
- **D-Ticket stops**, read in the tariff on 23 December 2026: the conditions of the Deutschlandtarifverbund (June 2025, section 3.2, the edition the page of Deutsche Bahn links on that day) name Zittau – Hradek nad Nisou, Bärenstein – Vejprty and Seifhennersdorf – Varnsdorf – Zittau, regional trains, and nothing else in Czechia. For the last two sections the column with the operator is empty.
- **Joined border trains** (`checks/countries_seams.py germany czechia`): all of the final links read, four days; no two different trains joined. The night train Berlin–Wien stands 117 minutes at Břeclav; the German timetable says so itself.

## Gaps and limits

- **Every tile knows its nearest train station**, however far (400,668 of 400,668; the first package stopped at 10 km and left 37,218 tiles without one).

- **The rail file itself ends every train at or near the border station.** Nothing was cut here, but trains to Berlin, Vienna or Bratislava have no stops abroad. They can only be joined at the border station, by train number and time.
- Many bus trips run only when ordered in advance; they count as normal trips.
- Some German lines near the border are in the bus file (from DELFI). When Germany is joined they are there twice, and one copy has to go.

## Not checked

- No trip was compared with an official journey planner, only with the published timetable files.
- Whether tiles at the border overlap with Germany's.
- How complete the national bus file is for small operators.

## Wrong stops, repaired on 23 December 2026

`countries/czechia-repairs.json` holds four repairs (one coach arrival an hour early at Jihlava; PZ Rudná on lines 44 and 79 in Ostrava; Mikulovice near Znojmo). 61 trips on a workday and 30 at the weekend change; station and trip numbers stay. The files in `country-data/czechia/built` have them, the page gets them with the next common rebuild. `change-times.bin` is smaller because entries of 0 seconds inside one station are no longer kept.

The fourth, added the same day: Česká Lípa, U Hřbitova (town bus 207) had the place of the stop U Lesního hřbitova, 4 km away; OpenStreetMap has it between its neighbours.

## Lines carried on past New Year, 23 December 2026

`lines_that_end.py` (branch of the ideas on lines that end) listed 64 lines without a trip in January. City networks whose timetable the file holds only up to 31 December 2026 take the ordinary days 17 to 20 December (school days before the holidays) instead: 39 lines, 1,376 trips on Thursday and Friday, 690 on Saturday and Sunday. They stand under `carried_on` in `czechia-sources.json`.

| Network | Lines | Why |
|---|---|---|
| Žďár nad Sázavou | 1–9 | The town and the operator ZDAR have published timetables for 2027 for all nine. |
| Nové Město na Moravě | 1–5 | Same operator; nothing about an end found. No timetable for 2027 found either. |
| Kladno | 601–606, 608–610, 612–614 | The operator's page announces no end; a notice on works that changes five of the lines runs until 2029. |
| Hranice | 1–8, 12, 13 | The town's draft contract with Transdev names 2027 as its first year; two lines belong to Arriva. |
| Plzeň | 26 | Ends on 3 January; a report on the changes of January 2027 still names it at its stops. |
| Milevsko | 850 | The town's only bus line. Nothing about 2027 found: an assumption. |

The times are those of December. Where a 2027 timetable changes something, that is missing until the file has it.

**Left out:** Karlovy Vary 20 (from a car park, two stops), Ligneta 705 and 706 (all lines of this operator end, no sign that they go on), Plzeň N12 (partly replaced), replacement buses, special trains.

Stations keep their numbers; 126 new ones follow at the end. No carried-on trip repeats another one, except two on Saturday beside line 42 in Plzeň.

## Missing stops, 23 December 2026

`walking/missing_stops.sh` added 510,246 walks; then 2,944 walks of the published version were put back. Residents in tiles 10 minutes or more too slow, mean of the day, 12 places: 769,000 → 35,000 for an average place, 3,073,000 → 442,000 for at least one place.
