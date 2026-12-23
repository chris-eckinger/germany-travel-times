# Switzerland and Liechtenstein: the data

**Map data of Liechtenstein:** the OpenStreetMap extract of Switzerland cuts Liechtenstein off in the east; its border does not close, and the step `tiles` stops. The rest is in the extract of Vorarlberg from the same server. Only Liechtenstein, with its paths across the border, is taken from it, the file is deleted afterwards:

    python3 -I walking/cut_area.py data/switzerland/raw/ch.osm.pbf <vorarlberg-latest.osm.pbf> 1155955 data/switzerland/raw/ch-li.osm.pbf

`openstreetmap.osm.pbf` is then a link to `ch-li.osm.pbf`.

Prepared completely, **not published**. Files fetched on 23 December 2026.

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
| Timetable 2027, all operators of Switzerland and Liechtenstein, 13 December 2026 to 11 December 2027, version of 19 December 2026 | https://data.opentransportdata.swiss/en/dataset/timetable-2027-gtfs2020 | see above |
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

Thursday 7, Friday 8, Saturday 9 and Sunday 10 January 2027. Sunday's trains come from 3 January. 2 January is a public holiday in many cantons (Berchtold's Day), so only trains with a stop abroad come from that day, as the joining needs; the rest of Saturday is 9 January. All were checked with `prep/check_closures.py`.

## What is done to the timetable

- **Cable cars and funiculars given as "every minute"** are written out every 2 minutes.
- **Trips a passenger stays seated between** (`transfers.txt`) become one trip each, on the days the file names. `trip-facts` names line and train number of the first part only.
- Double trips are left out, extended vehicle types become basic ones, lifts count as cable cars, taxis on demand as buses. Buses on demand need a booking.
- Nothing is cut at the border. "EV" lines are replacement buses and follow the trains.
- **Change times:** the file's own, except those below a minute or above an hour. "S" plus a number is S-Bahn.

## Tiles and walks

- The finer tiles have real resident counts, not an even share. The office publishes 1 to 3 residents as 3.
- Walks only on mapped ways.
- **Steep ways are slower** (`walking/add_slopes.py`): 10 % slope takes 1.2 times as long, 20 % 1.7 times, 30 % 2.4 times. It is the mean of up and down, because the network has one time per way. Bridges and tunnels count as flat.
- **Compared with the official Swiss hiking times:** on nine mountain routes ours are 10 % shorter on average (5 to 15 %), taken as the mean of both directions. Nearly all of it is the speed on the flat: 4.8 km/h here, 4.2 there. The formula's constants come from the federal map's own program code (`ProfileService.js` in geoadmin/mf-geoadmin3); no signpost was read.
- The straight-line walk the page allows between two tiles knows no slopes.

## Joining

- With Germany and with France, by the general rules. `countries_lost.py` finds no lost ride.
- **Basel Bad Bf** stands twice in the German timetable. The one where the trains stop is used, not the FlixTrain one.
- **An error in the German timetable shows here:** its stop "Rheinfelden (CH) Bahnhof SBB" belongs to the station "Stein am Rhein Bahnhof", 81 km away. Buses of line 7312 therefore cover that distance in a minute, and Germany alone shows times on the upper Rhine that are too short. With Switzerland on they become right, that is slower. Without that stop no German tile gets slower (checked from Singen, Konstanz, Waldshut, Büsingen, Weil am Rhein and Lörrach).
- The railway along the upper Rhine (Basel to Waldshut) has no trains on the German sample days.

## The finished data

Prepared and checked, kept outside this repository with its figures and check results until the question above is answered. Built by `./build_country_alone.sh switzerland tiles merge timetable`, then `./build_country.sh switzerland joining walking ticket`.
