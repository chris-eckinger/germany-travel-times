# Switzerland and Liechtenstein: the data

Stands alone; prepared completely, **not published**. Built by `./build_country_alone.sh switzerland`. Files fetched on 23 December 2026.

## May it be published?

Terms of use of opentransportdata.swiss, read on 23 December 2026 (https://opentransportdata.swiss/en/terms-of-use/; the German version is binding):

- **Allowed:** processing, combining and publishing the data, as part of an application or as a file (clause 1). No registration for files (2).
- **Duties:** name opentransportdata.swiss as the source (5.1). Publish processed data under the name of whoever uses it (5.3).
- **Open question:** "ODMCH data must be updated regularly and at the same frequency as the underlying raw data" (5.2). The file is renewed about twice a week. A map of four fixed sample days does not follow that. The question to opendata@sbb.ch has no answer yet.
- **Consequence:** misuse leads to a ban from further data (8). No penalty is named. The terms can change at any time (9).

Until the answer is there, only scripts and notes are in the repository: no timetable, no stations, no walking tables (they hold the stations).

## Sources

| What | From | Licence |
|---|---|---|
| Timetable 2027, all operators of Switzerland and Liechtenstein, 460 names, 13 December 2026 to 11 December 2027, version of 19 December 2026, 139.5 MB | https://data.opentransportdata.swiss/en/dataset/timetable-2027-gtfs2020 | see above |
| Residents per 100 m, end of 2025, Federal Statistical Office (STATPOP) | https://data.geo.admin.ch, collection `ch.bfs.statistik-bevoelkerung_haushalte` | open use, source must be named |
| Residents of Liechtenstein | Kontur Population | CC BY 4.0 |
| Walking paths, outline, lakes | OpenStreetMap, https://download.openstreetmap.fr/extracts/europe/switzerland-latest.osm.pbf | ODbL |
| Heights every 30 m | Copernicus GLO-30, https://copernicus-dem-30m.s3.amazonaws.com (N45 to N48, E005 to E011) | free of charge, with the two sentences below |

**Copernicus heights, duties** (licence read on 23 December 2026: https://documentation.dataspace.copernicus.eu/APIs/SentinelHub/Data/DEM/resources/license/License-COPDEM-30.pdf, article 6). Whoever publishes the heights or something changed from them must add:

> produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved

> The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.

The second may be translated. Nothing may suggest that the programme endorses the site. Whether walking times count as "modified" data is not said; naming both is the safe way.

Into `data/switzerland/raw`: `ch-gtfs.zip`, `ch.osm.pbf` (linked as `openstreetmap.osm.pbf`), `residents_100m.csv` (the file `..._2025_ha_2056.csv`), `kontur_LI.gpkg`, and the height tiles in `heights/`. `walking/add_slopes.py` needs `rasterio`.

## Days

| Kind of day | Everything but trains | Trains | Trips |
|---|---|---|---:|
| Monday–Thursday | Thursday 7 January 2027 | the same | 265,783 |
| Friday | 8 January | the same | 270,457 |
| Saturday | 9 January | 9 January; **with a stop abroad: 2 January** | 234,287 |
| Sunday | 10 January | 3 January | 205,235 |

- **2 January is a public holiday in many cantons** (Berchtold's Day): 3.7 % of the train calls are missing, 151 stations are short. So only trains with a station abroad come from that day, as the joining needs. All others come from 9 January.
- **Missing train calls** (`prep/check_closures.py`): 7 January 0.94 %, 8 January 0.94 %, 3 January 0.48 %, 9 January 0.76 %. All below the limit of 1 %.
- **Short on all days:** Tavannes (no trains), Biel Mett, Bözingenfeld, Lengnau, Pieterlen, Moutier, the Pilatus railway (closed in winter). On 9 January also Olten (S-Bahn 275 of 390) and Basel SBB (386 of 490).
- Replacement buses ("EV") follow the trains.

Cable cars and funiculars make up 101,891 to 102,908 of the trips.

## What was done to the timetable

- **Cable cars and funiculars given as "every minute"** are written out every 2 minutes. It keeps the files small and adds at most a minute of waiting.
- **39,701 chains of trips a passenger stays seated between** became one trip each, on the days the file names. The longest has 931 stops (a town bus all day). `trip-facts` names line and train number of the first part only; that matters for joining trains across borders.
- 420 double trips left out. Two stations at the same place with the same name are one.
- Extended vehicle types became basic ones; the original number stands in `trip-facts`. Lifts (1303) count as cable cars, taxis on demand (1500) as buses.
- **Buses on demand** are in the file like any other and need a booking.
- 2,075 of the 32,409 stations are train stations and the like outside Switzerland, as far as Paris and Milan. Nothing was cut. Stations far abroad have only some of their trains in this file.

## Change times

The file has its own for 7,647 stations, and they are used: Zürich HB 7 minutes, Bern and Basel SBB 6, Lausanne, Olten and Luzern 5, Genève 4.

- Not used: values below a minute (Winterthur has 30 seconds) and one of 99 minutes at the bus stop Roveredo GR, CRS. These stations follow the general scheme: Winterthur 7 minutes from train to train.
- 107,489 entries for certain pairs of trips are kept in `change-times.bin`, but not used.
- "S" plus a number counts as a train.

## Tiles and walks

- 57,456 larger tiles and 127,064 finer ones; 580 left out as open water. 6,691 larger tiles have no residents, stop or path.
- 9.18 million residents. The finer tiles have real counts, not an even share. The office publishes 1 to 3 residents as 3, so the sum is about 1 % too high. 62,000 residents live in tiles whose centre lies abroad.
- Walks only on mapped ways.
- **Steep ways are slower** (`walking/add_slopes.py`): 10 % slope takes 1.2 times as long, 20 % 1.7 times, 30 % 2.4 times. It is the mean of up and down, because the network has one time per way. Zürich's centre takes 1.01 times as long, Bern 1.07, St. Gallen 1.11, Pilatus 2.2. Bridges and tunnels count as flat.
- **Compared with the official Swiss hiking times:** on nine mountain routes ours are 10 % shorter on average (5 to 15 %), taken as the mean of both directions. Nearly all of it is the speed on the flat: 4.8 km/h here, 4.2 there. The effect of slope alone agrees within about 10 % up to 35 % slope. Uphill alone is slower than our mean, downhill faster (Rigi Kulm–Vitznau: ours 181 minutes, official 161 down, 246 up). The formula's constants come from the federal map's own program code (`ProfileService.js` in geoadmin/mf-geoadmin3); no signpost was read.
- **What the slopes change:** the walk to the nearest stop gets more than 5 minutes longer in 15,999 of the 127,064 finer tiles (12.6 %), home to 69,000 people (0.8 %), and in 31,273 of the 57,456 larger tiles (54 %), mostly mountains far from any stop.
- The straight-line walk the page allows between two tiles knows no slopes.

## Checks

- **Trips against the published file:** all 6.7 million stop events of the trips that were not joined have the same stop and times. The other way round, 206 of 9.5 million published rides between two stops have no twin; they were not looked at one by one (double trips and the one merged pair of stations explain such cases).
- **Planner** (transport.opendata.ch, open to automated use): 8 connections with 15 rides, 13 found. The other two are Basel–Zürich–Lugano on Sunday 10 January, where our trains come from the 3rd.
- **Walking tables:** a plain search agrees in 123 of 123 entries; 18 of 25 tiles skipped, because their lists reach further than that search looks. `walking/check_tables.py`: no problem.
- **Service days** (`prep/verify_outputs.py`): agree with the database on all four days. The German-ticket comparison was left out.

## Gaps and limits

- Some stop positions are wrong: St. Anton a. A., Hotel Alpenhof (Austria), lies 40 km from its neighbours on the line. A full list was not made.
- Not checked: the page with this data; overlap of border tiles with Germany.
- The finished package (129 MB, largest file 63 MB) is kept outside the repository. It has to be built again if the machine is gone; that takes about ten minutes after the downloads.
