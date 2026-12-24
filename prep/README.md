# Preparation: from the timetable feed to the files the engine reads

These scripts turn the national timetable feed into four service-day tables (Monday–Thursday, Friday, Saturday, Sunday), one stations file and one footpaths file. Station numbers are the same in every file.

`SPEC.md` ranks above this file. Words such as hop, trip, station and service day are used as in `TECHNICAL-NOTES.md`, section 1.

## Commands

Run in the repository folder. Needs Python 3 with `duckdb` and `numpy`, about 3 GB of disk for the feed and its database, and 2 GB for the built files. DuckDB is held to 5 GB of memory and 2 threads. The whole sequence takes a few minutes after the download.

```
mkdir -p data/raw/feed data/work/tmp data/built/native data/built/site
curl -L -o data/raw/latest.zip https://download.gtfs.de/germany/free/latest.zip
unzip -o -q data/raw/latest.zip -d data/raw/feed

python3 -I prep/load_feed.py data/raw/feed data/work/feed.duckdb data/work/tmp
python3 -I prep/repair_stops.py data/work/feed.duckdb countries/germany-repairs.json
python3 -I prep/inspect_dates.py data/work/feed.duckdb 20270113 20261222
python3 -I prep/check_closures.py data/work/feed.duckdb 20270107 20270108 20270102 20270103 --holidays 20261224,20261225,20261226,20261231,20270101,20270106
python3 -I prep/select_service_days.py data/work/feed.duckdb data/work/tmp \
    weekday=20270113+20261222/20270107 friday=20270115+20261222/20270108 "saturday=20270116+20261219+20270102:Sylter Verkehrsgesellschaft/20270102" \
    "sunday=20270117+20261220+20270103:Sylter Verkehrsgesellschaft/20270103"
python3 -I prep/build_stations.py data/work/feed.duckdb data/work/tmp data/built/native
python3 -I prep/set_change_times.py germany data/work/feed.duckdb data/built/native
python3 -I prep/build_footpaths.py data/work/feed.duckdb data/work/tmp data/built/native
python3 -I prep/ticket_coverage.py data/work/feed.duckdb
for kind in weekday friday saturday sunday; do
    python3 -I prep/build_service_day.py data/work/feed.duckdb data/work/tmp $kind data/built/native
done
python3 -I prep/verify_outputs.py data/work/feed.duckdb data/built/native
python3 -I prep/write_manifest.py data/work/feed.duckdb data/raw/latest.zip data/built/native data/built/site data/manifest.json
```

After changing the dates in `select_service_days.py`, run every later command again: the station numbers depend on the chosen days. With the `station-ids.txt` of the build before as a fourth argument, `build_stations.py` keeps the numbers (same feed only) and puts new stations at the end.

| Script | What it does |
|---|---|
| `load_feed.py` | Loads the feed into a DuckDB file and works out which service runs on which date. |
| `add_lines.py` | On finished days: lines that a transport association's file has and the country's file lacks, for the districts or lines in `countries/<country>-lines-<name>.json`. Without an output folder it only prints the table of lines. Also a way back that has ended in the country's own file while the way there goes on (`germany-lines-landsberg.json`, `-t51.json`, `-433.json`). The page has to show the credit named there. Run it with the newest `wrong_places.py` and `spread_times.py` (at the time of writing those of the common rebuild). |
| `cut_feed.py` | Cuts the lines named in a settings file of `add_lines.py` out of a large timetable file, so that it fits into memory (the VRR's file of 423 MB: 18 seconds). |
| `ferries_by_hand.py` | Ferries that no timetable file has: makes a small timetable file from the hours in `countries/<country>-ferries.json`, which `add_lines.py` then adds. Afterwards `harbour_walks.py` gives the landings their walks. |
| `missing_trips.py` | On finished days: single trips that the open file of a whole state has and ours lacks, compared by stops, times and line; unsure ones stay out and are counted. Settings `countries/<country>-trips-<name>.json`. |
| `check_added_trips.py` | Compares trips added by `missing_trips.py` with their source, reading it on its own, and looks for doubles. |
| `side_villages.py` | Not used at present: side villages of on-demand buses as runs of their own; what a later step needs stands in `countries/germany-more-buses/README.md`. |
| `lost_service.py` | Right after `select_service_days.py`: areas whose buses the chosen dates lose, against every ordinary day in the file. |
| `check_update.py` | Before publishing: the new days against the published ones, by area and likely cause. |
| `lines_that_end.py` | Before the days are chosen: lines of a timetable file that end at New Year although the file goes on. Also those whose stops keep other buses, if no single January trip has 60% of a trip's places within an hour. |
| `coach_days.py` | On finished days: the real Wednesday's coaches, and a coach for places that have none on Wednesday but on two of the days Monday to Thursday. With `--land` and `--neighbours` also every connection over a border that runs on three days a week, and inside the country two towns that no coach links on our day though one does on three days a week. Last step before walks, links and groups. |
| `drivable_lines.py` | The last step on finished days: the lines on demand in `countries/<country>-drivable.json` get times that can be driven. Changes only times inside trips, so links stay valid, and writes the new fingerprints of the days into the links' `built-for.json`. Run it after every change of Germany's days, and again when links made for the days before it have come. `checks/links_fit.py` fails without it. |
| `built_trips.py` | Part of the two above: reads finished days and a timetable file, places and corrects the new trips, writes the days anew. |
| `repair_stops.py` | Repairs of single stops by hand, from `countries/<country>-repairs.json`. What `wrong_places.py` finds by itself needs no entry. |
| `inspect_dates.py` | Trips, hops and operators per date, and the operators that differ strongly between two dates. Used to choose the dates. |
| `merge_feeds.py` | Countries with many timetable files (Spain, Portugal): one database out of the list `countries/<country>-feeds.json`; `--cleared-only` takes only files that may be published. |
| `drop_double_trips.py` | Takes out trips that several of those files hold. |
| `write_timetable.py` | Writes the merged database as `timetable.zip`, which `build_country.sh` then takes. |
| `check_closures.py` | Finds dates on which closures or works take trains away; run it before choosing dates (TECHNICAL-NOTES 14.7). |
| `select_service_days.py` | Chooses the trips of the four kinds of day and cuts them into hops. |
| `line_days.py` | Part of `select_service_days.py`: single lines that take trips of another date, for places that have no way out on ours. The list is `line_days` of the country in `countries.json`; `build_country.sh` hands it on by itself (`line_days=<country>`), Germany's command above needs `line_days=germany` once there is a list. |
| `add_line_days.py` | The same on a country's finished files: adds the trips of `line_days` behind the others, so no trip or station gets another number. Needs the country's `feed.duckdb` after `select_service_days.py`. For countries without the Deutschlandticket |
| `add_ended_lines.py` | Carries on single lines whose calendar ends before our days (`ended_lines` in `countries.json`), also on finished files; before the walks |
| `add_own_timetable.py` | Adds lines written by hand from the operators' pages (`countries/<country>-own-timetable.json`) to finished files, with the check-in of ships; before the walks |
| `check_update.py` | Compares a country's new days with the published ones: stop calls lost by area and by cause |
| `thinned_lines.py` | Part of `select_service_days.py`: which lines take their trips from the fill day. Prints every line in question and what decided it; read the list. |
| `cut_trips.py` | Part of `select_service_days.py`: joins trips that the feed cuts in two at a border point. |
| `wrong_places.py` | Part of `select_service_days.py`: stops that the feed puts in a wrong place. Prints every correction and every jump it could not explain; read them. |
| `build_stations.py` | Numbers the stations and writes the stations file. |
| `set_change_times.py`, `change_scheme.py` | How long changes take: writes the change times of every station into the stations file (TECHNICAL-NOTES 14.7). |
| `build_footpaths.py` | Writes stand-in footpaths from straight-line distances. |
| `ticket_coverage.py` | The rule for the Deutschlandticket marker; run by itself it prints the tables of the section below. |
| `build_service_day.py` | Packs one kind of day, for the website and for native programs. |
| `verify_outputs.py` | Unpacks every file again and compares it with the full tables and the database. |
| `write_manifest.py` | Copies the website files under names with a content hash and writes the manifest. |
| `container.py` | Reads and writes the container format below. |
| `examples/read_service_day.c`, `examples/read_service_day.mjs` | Read a service day from C and from JavaScript and print the same checksum as `verify_outputs.py`. |

## What is built

In `data/built/site/`, for the website (none above 25 MB):

| File | Contents |
|---|---|
| `service-day-<kind>.<hash>.bin` | One kind of day, deflated streams. `<kind>` is `weekday`, `friday`, `saturday` or `sunday`. |
| `stations.<hash>.bin` | Coordinates, names, train-station flag, days served. |
| `footpaths.<hash>.bin` | Stand-in footpaths between stations on straight lines. Not served: the site ships the real-path footpaths file of `walking/` (`package_site.py`). |
| `manifest.json` | Feed version, dates, counts, and the current file names and sizes. |

In `data/built/native/`, under fixed names:

| File | Contents |
|---|---|
| `service-day-<kind>.bin`, `stations.bin`, `footpaths.bin` | The website files before they get their hash. |
| `service-day-<kind>.raw.bin`, `stations.raw.bin`, `footpaths.raw.bin` | The same streams without compression, so a C program needs no inflate. |
| `hops-<kind>.bin` | Every hop written out in full as six 32-bit numbers. |
| `trip-ids-<kind>.txt` | Per trip, in trip order: the feed's trip id, its route type, 1 if it came from the fill date, and 1 if the Deutschlandticket covers it. For debugging. |
| `station-ids.txt` | Per station, in station order: the feed's stop id. For debugging; stop ids change between feed versions. |

`data/manifest.json` is the site manifest plus the native files.

## Rules applied to the feed

- **Station:** a stop's parent station, or the stop itself if it has none. Platforms are merged into their station.
- **Numbered stations:** every station that at least one hop of any of the four days leaves from or arrives at. Numbers run from 0 along a space-filling curve (Morton order of longitude and latitude), so stations near each other on the map have numbers near each other.
- **Hop:** two consecutive stops of a trip, by `stop_sequence`. Dropped: hops between two platforms of one station, hops that arrive before they leave, hops leaving at 72:00:00 or later.
- **Boarding and alighting:** `pickup_type` 1 at the departure forbids boarding. `drop_off_type` 1 at the arrival forbids alighting.
- **Train station:** a station touched by at least one hop of a route with `route_type` 2 on any of the four days. The feed uses only the basic route types 0, 1, 2, 3, 4, 6 and 7, no extended types.
- **Fill date:** a kind of day written `<date>+<fill_date>` takes all trips of `<date>`. A line (a part of a route that hangs together: some feeds give one route to the lines "1" of ten towns) with no trip there, or at most half as many as on `<fill_date>`, takes its trips from `<fill_date>` INSTEAD, when its pairs of neighbouring stops have at most half of their rides left, all lines together. Otherwise the network changed and nothing is filled. All conditions are in `thinned_lines.py`; they hold for every country with a fill date. A filled trip that repeats a trip of `<date>` hop for hop is left out. With `+<fill_date>:<operator>` all routes of that operator without a trip are filled, and no others (Luxembourg's TICE: Saturday 2 January for Monday to Friday). A second `+<other_date>:<operator>` after the fill date fills one operator from a date of its own (Sylt at the weekend). A line that is missing on the service date alone takes a date close by (`thinned_lines.py`).
- **A country without a fill day** (its file has one ordinary week that holds everything) gives plain dates, `weekday=20270113`; then no line is filled, and the rules for places, times, on-demand lists and cut trips run all the same. A country whose file loses lines on another day than New Year names an ordinary day before the loss as the fill date; if its trains need no date of their own, leave `/<train_date>` out: then lost trains are filled too. The rule against Christmas specials only acts on weekend fill dates from 1 to 24 December, and only for operators that still run on the service date.
- **Cut trips:** a trip that ends where nobody may get off and one of the same line that starts there within 15 minutes, where nobody may get on, become one, unless the second turns back (`cut_trips.py`).
- **Repairs by hand:** `countries/germany-repairs.json` holds five stops whose right position is known from OpenStreetMap, and the times of seven on-demand trips (line 9840). `repair_built.py` does the same on finished files, except positions.
- **Wrong places and times:** a stop 5 km or more from its parent station is a station of its own (or the one that stands there). A visit that no vehicle can reach moves to the station of the same name on the way, or is left out: nobody gets on or off there. A trip on demand that lists a whole area at one minute gets times that can be driven, and is split where it would take more than 90 minutes. Two distant stops at one minute get the time the way takes, and what follows is late until the timetable catches up. All limits are in `wrong_places.py`; the rules hold for every country. Afterwards `checks/wrong_stations_live.py` must end with nothing open; single stops the rules cannot settle go into `countries/<country>-repairs.json`.
- **Footpaths (stand-in):** two stations are joined when straight-line distance × 1.25 is at most 500 m. Walking seconds = straight-line metres × 1.25 ÷ (4.8 km/h), rounded up. Every footpath is stored in both directions.

## Deutschlandticket marker

Every trip carries a marker that says whether the Deutschlandticket (D-Ticket) covers it. The website's switch "D-Ticket only" leaves out the trips that are not covered. The rule is in `ticket_coverage.py`; the tables below are its output:

```
python3 -I prep/ticket_coverage.py data/work/feed.duckdb
```

The feed has no fares and only the basic route types, no trip names. So the rule goes by operator (`agency_name`) and train category (the letters `route_short_name` starts with). A trip is **not covered** when one of these holds; everything else is covered:

1. Its operator runs long-distance services only: DB Fernverkehr AG, Flixtrain, Flixbus, WESTbahn, EUROSTAR, European Sleeper, BahnTouristikExpress, AUTOZUG Sylt, LEO Express, PKP Intercity, Trenitalia, HZZP, ZSSK, MAV, Dänische Staatsbahnen, Nederlandse Spoorwegen.
2. It is a rail trip of a long-distance category (ICE, IC, EC, ECE, RJ, RJX, NJ, EN, TGD, TGV, THA, FLX, ES, WS, D), whoever runs it. Two operators are exempt, because the feed lists under them the Intercity sections that carry local tickets: "DB Fernverkehr (Codesharing)" (Stuttgart/Böblingen–Singen–Konstanz, Bremen–Emden–Norddeich, Leer–Emden–Norddeich, Dresden–Chemnitz) and SÜWEX ("IC RE1" Koblenz–Düsseldorf).
3. It is a rail trip of SBB that is not an S-Bahn, or of SNCF that is not a TER or RS: these two name long-distance lines by number only (SBB 75 Konstanz–Zürich, SNCF 82 to 84 to Paris).

Per kind of day (output of `verify_outputs.py`): Monday–Thursday 1,959 trips with 15,679 hops are not covered, Friday 2,127 with 17,092, Saturday 2,117 with 17,694, Sunday 2,114 with 17,627. That is 0.24% to 0.58% of the trips.

**Known limits.** The rule cannot see these, and does not try:
- Covered by the rule, but the ticket is not valid or only partly: some tourist and heritage railways (for example the Brocken section of the Harzer Schmalspurbahnen, Wendelsteinbahn, the upper Zugspitzbahn, steam trains with a surcharge), some ferries (island ferries), cable cars and on-demand services with a surcharge, and the sections abroad of regional lines and of foreign regional operators (ÖBB, Ceske Drahy, SNCB, CFL, THURBO, TER).
- Not covered by the rule, but the ticket is valid: Intercity sections released for local tickets that the feed does not list under an operator of their own.
- Look-alikes that are covered and stay covered: RE, RB, RS, MEX, FEX, HBX, the Czech categories Os, Sp, R and RR, the rail-replacement buses of "Nahreisezug".
- Flixbus is the only long-distance coach operator found in the feed.

Rail, by train category (trips of the four service days together):

| Category | Covered | Trips | Operators | Operators (up to four) |
|---|---|---|---|---|
| ICE | no | 2,814 | 5 | DB Fernverkehr AG, Nederlandse Spoorwegen, SBB, SNCF |
| IC | no | 756 | 5 | Ceske Drahy, DB Fernverkehr AG, PKP Intercity, SBB |
| EC | no | 424 | 7 | Ceske Drahy, DB Fernverkehr AG, HZZP, PKP Intercity |
| RJ | no | 384 | 6 | Ceske Drahy, DB Fernverkehr AG, Dänische Staatsbahnen, MAV |
| (a number only) | no | 294 | 3 | DB Fernverkehr AG, SBB, SNCF |
| ECE | no | 158 | 2 | DB Fernverkehr AG, Dänische Staatsbahnen |
| LEO | no | 112 | 1 | LEO Express |
| NJ | no | 112 | 2 | SBB, ÖBB |
| Sylt | no | 106 | 1 | DB Fernverkehr AG |
| RJX | no | 88 | 2 | MAV, ÖBB |
| FLX | no | 85 | 1 | Flixtrain |
| EN | no | 83 | 5 | Ceske Drahy, HZZP, MAV, PKP Intercity |
| AUTOZUG | no | 81 | 1 | AUTOZUG Sylt |
| WS | no | 48 | 1 | WESTbahn |
| THA | no | 34 | 1 | EUROSTAR |
| ES | no | 9 | 1 | European Sleeper |
| BTE | no | 3 | 1 | BahnTouristikExpress |
| TGD | no | 3 | 1 | SNCF |
| S | yes | 57,273 | 25 | Albtal-Verkehrs-Gesellschaft, Bayerische Regionalbahn, DB Regio AG Baden-Württemberg, DB Regio AG Bayern |
| RB | yes | 57,134 | 73 | ABELLIO Rail Mitteldeutschland GmbH, Bayerische Regiobahn, Bayerische Regionalbahn, Bayerische Zugspitzbahn |
| RE | yes | 26,588 | 49 | ABELLIO Rail Mitteldeutschland GmbH, Arverio Baden-Württemberg GmbH, Bayerische Regionalbahn, CFL |
| CD | yes | 4,785 | 1 | ZVON Oberlausitz-Niederschlesien |
| RS | yes | 3,130 | 5 | DB Regio AG Baden-Württemberg, DB Regio AG Bayern, NordWestBahn, SNCF |
| MEX | yes | 1,412 | 3 | Arverio Baden-Württemberg GmbH, DB Regio AG Baden-Württemberg, Südwestdeutsche Verkehrs-AG |
| A | yes | 1,164 | 1 | AKN Eisenbahn GmbH |
| C | yes | 677 | 1 | MittelSachsen |
| FEX | yes | 668 | 2 | Albtal-Verkehrs-Gesellschaft, DB Regio AG Nordost |
| (a number only) | yes | 593 | 4 | Gesellschaft zur Förderung des ÖPNV Regensburg, Kurt Geis GmbH, Rombs Touristik GmbH & Co, ÖBB |
| R | yes | 280 | 2 | SNCB, ÖBB |
| HSB | yes | 260 | 2 | Harzer Schmalspurbahn, Harzer Schmalspurbahnen |
| U | yes | 232 | 2 | Ceske Drahy, DB Regio AG Südost |
| IC | yes | 227 | 2 | DB Fernverkehr (Codesharing), SÜWEX |
| DRB | yes | 170 | 4 | NBRB27 NEB Niederbarnimer Eisenbahn, Pressnitztalbahn, SDG Sächsische Dampfeisenbahngesellschaft mbH, Sächsisch-Oberlausitzer Eisenbahngesellschaft |
| L | yes | 131 | 1 | trilex - Die Länderbahn GmbH DLB |
| Os | yes | 108 | 1 | Ceske Drahy |
| TER | yes | 95 | 1 | SNCF |
| Zugspitzbahn | yes | 88 | 1 | Nichtbundeseigene Eisenbahnen |
| SAB | yes | 57 | 1 | Schwäbische Alb-Bahn |
| Wendelsteinbahn | yes | 52 | 1 | Nichtbundeseigene Eisenbahnen |
| RT | yes | 44 | 1 | KVG M |
| P | yes | 36 | 1 | Kasbachtalbahn |
| MBB | yes | 36 | 1 | Mecklenburgische Bäderbahn Molli |
| E | yes | 24 | 2 | Albtal-Verkehrs-Gesellschaft, kvv22E KVV |
| Wei | yes | 18 | 1 | Verkehrsverbund Oberelbe |
| RR | yes | 16 | 1 | Ceske Drahy |
| N | yes | 16 | 1 | THURBO |
| HBX | yes | 12 | 1 | DB Regio AG Südost |
| Sp | yes | 8 | 1 | Ceske Drahy |
| M | yes | 2 | 1 | GYRE Arverio Bayern GmbH |
| DLr | yes | 2 | 1 | Ostdeutsche Eisenbahn GmbH |
| BE | yes | 2 | 1 | Brohltalbahn |

Every group that is not covered, and every rail operator with a long-distance category that is covered:

| Operator | Vehicle | Categories | Covered | Trips |
|---|---|---|---|---|
| DB Fernverkehr AG | rail | 82, 83, 84, 90, EC, ECE, IC, ICE, RJ, Sylt | no | 3,653 |
| Flixbus | bus | 001, 006, 007, 008, 011, 020, 023, 024, 025, 027, 031, 032 … | no | 2,723 |
| ÖBB | rail | EC, EN, IC, ICE, NJ, RJ, RJX | no | 534 |
| SBB | rail | 75, EC, IC, ICE, NJ | no | 442 |
| PKP Intercity | rail | EC, EN, IC | no | 140 |
| LEO Express | rail | LEO | no | 112 |
| Nederlandse Spoorwegen | rail | ICE | no | 104 |
| Ceske Drahy | rail | EC, EN, IC, RJ | no | 102 |
| SNCF | rail | 82, 83, 84, ICE, TGD | no | 99 |
| Flixtrain | rail | FLX | no | 85 |
| AUTOZUG Sylt | rail | AUTOZUG | no | 81 |
| MAV | rail | EN, RJ, RJX | no | 73 |
| Dänische Staatsbahnen | rail | ECE, RJ | no | 52 |
| WESTbahn | rail | WS | no | 48 |
| EUROSTAR | rail | THA | no | 34 |
| HZZP | rail | EC, EN | no | 11 |
| European Sleeper | rail | ES | no | 9 |
| ZSSK | rail | RJ | no | 8 |
| Trenitalia | rail | EC | no | 4 |
| BahnTouristikExpress | rail | BTE | no | 3 |
| SBB | rail | S | yes | 1,141 |
| 800640 SÜWEX | rail | IC, RE | yes | 539 |
| DB Fernverkehr (Codesharing) | rail | IC | yes | 219 |
| SNCF | rail | RS, TER | yes | 216 |
| SNCF | bus | Bus | yes | 32 |

By kind of vehicle:

| Vehicle | Operators | Trips covered | Trips not covered |
|---|---|---|---|
| tram | 47 | 202,794 | 0 |
| underground | 13 | 77,612 | 0 |
| rail | 212 | 155,340 | 5,594 |
| bus | 334 | 2,074,446 | 2,723 |
| ferry | 23 | 11,372 | 0 |
| cable car | 3 | 2,312 | 0 |
| funicular | 4 | 6,286 | 0 |

<details><summary>All rail operators, with their covered and not covered trips</summary>

DB Regio AG Bayern (13,852, 0); S Bahn Berlin GmbH (12,229, 0); DB Regio AG NRW (10,576, 0); DB Regio AG Südost (6,905, 0); DB Regio AG Mitte Region Hessen (6,175, 0); DB Regio AG Baden-Württemberg (5,961, 0); DB Regio AG Nordost (5,749, 0); DB Regio AG Mitte Region Südwest (5,498, 0); S-Bahn Hamburg (5,416, 0); ZVON Oberlausitz-Niederschlesien (4,785, 0); Albtal-Verkehrs-Gesellschaft (4,527, 0); DB Regio AG Nord (4,247, 0); Hessische Landesbahn (3,755, 0); DB Fernverkehr AG (0, 3,653); DB Regio AG S-Bahn Stuttgart (3,389, 0); Südwestdeutsche Verkehrs-AG (3,075, 0); NordWestBahn (2,301, 0); Ostdeutsche Eisenbahn GmbH (2,185, 0); VIAS Rail GmbH (2,127, 0); eurobahn (2,095, 0); ÖBB (1,536, 534); agilis (2,069, 0); Bayerische Regiobahn (1,841, 0); vlexx (1,743, 0); DB RegioNetz Verkehrs GmbH Südostbayernbahn (1,723, 0); Nordbahn Eisenbahngesellschaft (1,713, 0); S-Bahn Hannover (1,699, 0); Bayerische Regionalbahn (1,662, 0); SBB (1,141, 442); RheinRuhrBahn (1,558, 0); National Express (1,387, 0); erixx (1,299, 0); Erfurter Bahn (1,295, 0); DB Regio AG Mitte (1,277, 0); ODEG HAFAS (1,182, 0); AKN Eisenbahn GmbH (1,164, 0); Verkehrsverbund Stuttgart (1,080, 0); THURBO (996, 0); Arverio Baden-Württemberg GmbH (949, 0); ABELLIO Rail Mitteldeutschland GmbH (922, 0); cantus Verkehrsgesellschaft (848, 0); DB RegioNetz Verkehrs GmbH Westfrankenbahn (804, 0); Die Länderbahn GmbH (791, 0); Süd-Thüringen-Bahn (785, 0); metronom (739, 0); Gesamtnetz der deutschen Bahn (700, 0); MittelSachsen (677, 0); vogtlandbahn - Die Länderbahn GmbH DLB (648, 0); Mitteldeutsche Regiobahn (622, 0); GYRE Arverio Bayern GmbH (613, 0); SBB GmbH (602, 0); Go-Ahead (585, 0); DB RegioNetz Verkehrs GmbH Kurhessenbahn (582, 0); DB RegioNetz Verkehrs GmbH Oberweisbacher Berg+Schwa (576, 0); waldbahn - Die Länderbahn GmbH DLB (554, 0); Rurtalbahn (546, 0); SÜWEX (539, 0); REGIOBAHN (512, 0); oberpfalzbahn - Die Länderbahn GmbH DLB (477, 0); GYRB Arverio Bayern GmbH (459, 0); WestfalenBahn (458, 0); MittelrheinBahn (Trans Regio) (456, 0); SNCB (404, 0); Ceske Drahy (288, 102); Hanseatische Eisenbahn GmbH (384, 0); R4WEST VIAS Rail GmbH (368, 0); agilis-Schnellzug (352, 0); trilex - Die Länderbahn GmbH DLB (352, 0); DB RegioNetz Verkehrs GmbH Erzgebirgsbahn (344, 0); enno (330, 0); NBRB27 NEB Niederbarnimer Eisenbahn (318, 0); SNCF (216, 99); EVB ELBE-WESER GmbH (311, 0); VIAS GmbH (268, 0); CFL (243, 0); Rhenus Veniro (242, 0); DB Fernverkehr (Codesharing) (219, 0); NBRB25 NEB Niederbarnimer Eisenbahn (218, 0); NBRB26 NEB Niederbarnimer Eisenbahn (216, 0); Rombs Touristik GmbH & Co (210, 0); trilex-express - Die Länderbahn GmbH DLB (198, 0); Harzer Schmalspurbahn (176, 0); NBRB36 NEB Niederbarnimer Eisenbahn (168, 0); Bodensee-Oberschwaben-Bahn (164, 0); NBRB60 NEB Niederbarnimer Eisenbahn (162, 0); Pressnitztalbahn (162, 0); NBRB61 NEB Niederbarnimer Eisenbahn (158, 0); Norddeutsche Eisenbahn Gesellschaft (158, 0); NBRB63 NEB Niederbarnimer Eisenbahn (156, 0); NBRB12 NEB Niederbarnimer Eisenbahn (155, 0); NBRB35 NEB Niederbarnimer Eisenbahn (152, 0); Montafoner Bahn (144, 0); Nichtbundeseigene Eisenbahnen (140, 0); PKP Intercity (0, 140); Bentheimer Eisenbahn (136, 0); LEO Express (0, 112); Nederlandse Spoorwegen (0, 104); Daadetalbahn (100, 0); Freiberger Eisenbahngesellschaft (96, 0); City-Bahn Chemnitz (92, 0); SDG Sächsische Dampfeisenbahngesellschaft mbH (92, 0); Bayerische Zugspitzbahn (88, 0); alex - Die Länderbahn GmbH DLB (88, 0); Flixtrain (0, 85); Harzer Schmalspurbahnen (84, 0); AUTOZUG Sylt (0, 81); MAV (0, 73); Sächsisch-Oberlausitzer Eisenbahngesellschaft (72, 0); Erfurter Bahn Express (63, 0); NBRB54 NEB Niederbarnimer Eisenbahn (60, 0); TRI Train Rental GmbH (60, 0); Schwäbische Alb-Bahn (57, 0); Dänische Staatsbahnen (0, 52); WESTbahn (0, 48); Süd-Thüringen-Bahn Express (46, 0); KVG M (44, 0); Kasbachtalbahn (36, 0); Mecklenburgische Bäderbahn Molli (36, 0); EUROSTAR (0, 34); Verkehrsverbund Oberelbe (18, 0); Karlsruher Verkehrsverbund (16, 0); kvv22E KVV (16, 0); HZZP (0, 11); European Sleeper (0, 9); ZSSK (0, 8); Kurt Geis GmbH (4, 0); Trenitalia (0, 4); BahnTouristikExpress (0, 3); Brohltalbahn (2, 0); Gesellschaft zur Förderung des ÖPNV Regensburg (2, 0)

</details>


## Byte layouts

All numbers are little-endian. `u8`, `u16`, `u32` are unsigned integers of 1, 2 and 4 bytes; `i32` is a signed 4-byte integer.

### The container (`GTTDATA1`)

Used by all `.bin` files except `hops-<kind>.bin`. A container is a header, a directory of streams, and the streams. A stream is a one-dimensional array of numbers of one type.

Header, 64 bytes:

| Offset | Type | Field |
|---|---|---|
| 0 | 8 bytes | The ASCII text `GTTDATA1` |
| 8 | u32 | `directory_end` = 64 + 40 × `stream_count` |
| 12 | u32 | `stream_count` |
| 16 | u32 | `compression`: 0 = streams stored as they are, 1 = each stream is one zlib stream (RFC 1950, "deflate" in `DecompressionStream`, `inflate()` in zlib) |
| 20 | 16 bytes | `content`: ASCII text padded with zero bytes: `service-day`, `stations` or `footpaths` |
| 36 | u32 | `service_date` as the number YYYYMMDD; 0 if not a service day |
| 40 | u32 | `station_count` |
| 44 | u32 | `trip_count`; 0 if not a service day |
| 48 | u32 | `hop_count`; 0 if not a service day |
| 52 | u32 | `fill_date` as the number YYYYMMDD; 0 if none |
| 56 | 8 bytes | zero |

Directory: `stream_count` entries of 40 bytes each, starting at offset 64:

| Offset in entry | Type | Field |
|---|---|---|
| 0 | 24 bytes | `name`: ASCII text padded with zero bytes (at least one) |
| 24 | u8 | `element_bytes`: 1, 2 or 4 |
| 25 | u8 | `number_kind`: 0 = unsigned integer, 1 = signed integer, 2 = floating point (not used so far) |
| 26 | u16 | zero |
| 28 | u32 | `element_count` |
| 32 | u32 | `offset` of the stream's bytes from the start of the file; always a multiple of 8 |
| 36 | u32 | `stored_bytes`: with compression 0 this is `element_count` × `element_bytes`; with compression 1 it is the length of the zlib stream, which inflates to `element_count` × `element_bytes` bytes |

Find streams by name; do not rely on their order. Because offsets are multiples of 8, a raw container can be read or mapped into memory and its streams used in place.

### Streams of a service day (`content` = `service-day`)

Trips are numbered 0 … `trip_count` − 1 in the order of the file. Hops are numbered 0 … `hop_count` − 1: all hops of trip 0 in travel order, then all hops of trip 1, and so on. The first hop of trip *t* is the sum of `trip_hops` of all earlier trips.

| Stream | Type | Count | Meaning |
|---|---|---|---|
| `trip_first_station` | i32 | trips | Station the trip's first hop leaves from. |
| `trip_start_time` | i32 | trips | Departure of the trip's first hop, in seconds after 0:00 of the service date. |
| `trip_hops` | u16 | trips | Number of hops of the trip (at least 1). |
| `hop_arrival_station` | i32 | hops | Station the hop arrives at. |
| `hop_ride` | u16 | hops | Seconds from the hop's departure to its arrival. 65535 means: look in `long_ride_hop`. |
| `hop_dwell` | u16 | hops | Seconds from the arrival of the trip's previous hop to this hop's departure. 0 for the first hop of a trip. 65535 means: look in `long_dwell_hop`. |
| `hop_flags` | u8 | hops | Bit 0 (value 1): boarding allowed at the departure. Bit 1 (value 2): alighting allowed at the arrival. |
| `trip_deutschlandticket` | u8 | trips | 1 if the Deutschlandticket covers the trip, 0 if not (section "Deutschlandticket marker"). A reader that wants covered trips only sets `hop_flags` to 0 for every hop of the other trips. |
| `mismatch_hop`, `mismatch_station` | i32, i32 | few | Hops (ascending hop numbers) that do not leave from the station where the trip's previous hop arrived, and the station they leave from instead. Empty in the current files. |
| `long_ride_hop`, `long_ride_seconds` | i32, i32 | few | Hops (ascending) whose ride is 65,535 s or longer, and the true ride in seconds. One hop in the current Sunday file. |
| `long_dwell_hop`, `long_dwell_seconds` | i32, i32 | few | The same for dwells. Empty in the current files. |

Unpacking, trip by trip:

```
hop = 0
for trip in 0 .. trip_count-1:
    station = trip_first_station[trip]
    clock   = trip_start_time[trip]
    repeat trip_hops[trip] times:
        ride  = hop_ride[hop],  or long_ride_seconds[k]  if long_ride_hop[k]  == hop
        dwell = hop_dwell[hop], or long_dwell_seconds[k] if long_dwell_hop[k] == hop
        if mismatch_hop[k] == hop: station = mismatch_station[k]
        clock = clock + dwell
        the hop: leaves `station` at `clock`, arrives at hop_arrival_station[hop] at clock + ride,
                 belongs to `trip`, has hop_flags[hop]
        clock   = clock + ride
        station = hop_arrival_station[hop]
        hop     = hop + 1
```

Clock times are seconds after 0:00 of the service date and can exceed 86,400. Departures are below 259,200 (72:00). Arrivals can be later. `examples/read_service_day.c` and `examples/read_service_day.mjs` do exactly this.

Order of the trips: by first station, then number of hops, then sequence of stations, then start time. Trips with the same sequence of stations therefore sit next to each other. Nothing else should be assumed about the order.

### Streams of the stations file (`content` = `stations`)

| Stream | Type | Count | Meaning |
|---|---|---|---|
| `latitude_e7` | i32 | stations | Latitude in degrees × 10,000,000 (WGS 84). |
| `longitude_e7` | i32 | stations | Longitude in degrees × 10,000,000. |
| `train_station` | u8 | stations | 1 if the station is a train station, else 0. |
| `served_days` | u8 | stations | Bit 0 (value 1): a hop touches the station on the weekday table; bit 1 (2): Friday; bit 2 (4): Saturday; bit 3 (8): Sunday. |
| `name_offsets` | u32 | stations + 1 | The name of station *s* is the bytes `name_offsets[s]` … `name_offsets[s+1]` − 1 of `names_utf8`. |
| `names_utf8` | u8 | bytes | All names one after another, UTF-8, no separators. |

Stations include foreign ones (latitude 39.1 to 60.2, longitude 0.1 to 31.3 in the current feed).

### Streams of the footpaths file (`content` = `footpaths`)

| Stream | Type | Count | Meaning |
|---|---|---|---|
| `footpath_offsets` | u32 | stations + 1 | The footpaths of station *s* are the entries `footpath_offsets[s]` … `footpath_offsets[s+1]` − 1 of the two streams below. |
| `footpath_targets` | i32 | footpaths | The station at the other end. |
| `footpath_seconds` | u16 | footpaths | Walking time in seconds. |

Every footpath appears twice, once from each end, with the same seconds. A station has no footpath to itself. Within one station the entries are sorted by distance. A replacement built from real paths keeps these three streams and the same station numbers.

### The full hop table (`hops-<kind>.bin`)

For native programs that want every hop spelled out. Not a container.

Header, 32 bytes:

| Offset | Type | Field |
|---|---|---|
| 0 | 8 bytes | The ASCII text `GTTHOPS1` |
| 8 | u32 | `service_date` as the number YYYYMMDD |
| 12 | u32 | `station_count` |
| 16 | u32 | `trip_count` |
| 20 | u32 | `hop_count` |
| 24 | u32 | `record_bytes` = 24 |
| 28 | u32 | `fill_date` as the number YYYYMMDD; 0 if none |

Then `hop_count` records of 24 bytes, in the same hop order and with the same trip numbers as the service-day streams:

| Offset in record | Type | Field |
|---|---|---|
| 0 | i32 | `departure_station` |
| 4 | i32 | `arrival_station` |
| 8 | i32 | `departure_seconds` after 0:00 of the service date |
| 12 | i32 | `arrival_seconds` |
| 16 | i32 | `trip_index` |
| 20 | i32 | `flags`, as `hop_flags` |

In C:

```c
typedef struct { int32_t departure_station, arrival_station, departure_seconds, arrival_seconds, trip_index, flags; } Hop;
```

## The dates in use (feed `latest-free-20261219`)

The feed's calendar runs from Saturday 19 December 2026 to Monday 18 January 2027. `feed_info.txt` carries the version but no validity dates. No full Monday-to-Sunday week in it is free of public holidays, school holidays and thinning:

- 21–27 December, 28 December–3 January, 4–10 January: Christmas, New Year, Epiphany, and school holidays in most states.
- 11–17 January: no public holiday, but Hesse has school holidays until Tuesday 12 January, and the feed has thinned out: 18 operators with more than 50 trips on 22 December have none (among them the buses of Siegen, Hildesheim, Neuss and Flensburg), and others have lost most of their routes.
- School holidays checked on 20 December 2026 against `openholidaysapi.org`.

So each kind of day takes the cleanest date it has, and routes missing on that date are filled from a second date:

| Kind | Date | Why | Fill date | Why |
|---|---|---|---|---|
| Monday–Thursday | Wed 13 Jan 2027 | First Monday-to-Thursday date with no public or school holiday in any state. | Tue 22 Dec 2026 | Last weekday before the feed thins out. School holidays have started in five states (MV, HH, SL, ST, SH), so filled routes there run their holiday timetable. |
| Friday | Fri 15 Jan 2027 | The only Friday without a public or school holiday. | Tue 22 Dec 2026 | No clean Friday exists before the thinning, so a Tuesday stands in for the missing routes. |
| Saturday | Sat 16 Jan 2027 | Shows the networks that hold from New Year on (Ulm). | Sat 19 Dec 2026 | Brings back the lines that the feed loses at New Year. With it the day has 98.7% of the rides that it had with 19 December as the base; no tile loses its last departure. |
| Sunday | Sun 17 Jan 2027 | As Saturday. | Sun 20 Dec 2026 | As Saturday (98.5%). |

What is compromised:

- The four days come from two different weeks.
- The filled weekday and Friday trips come from 22 December. For Friday these are Tuesday trips. In the five states named above they follow the school-holiday timetable.
- About 4.3% of the weekday and Friday trips, 6.2% of the Saturday and 7.3% of the Sunday trips come from the fill date. Lines that lost less than half of their trips are not repaired.
- A route that changed its id between the two dates could appear twice. Trips that repeat hop for hop are removed (660 on the weekday). About 250 further filled weekday trips have a near twin (same ends, same number of hops, start within 2 minutes), which is 0.03% of the day.

To build from plain dates instead, leave out the `+<fill_date>` parts.

## Neighbouring countries

`countries.json` in the repository folder has one entry per country; `./build_country.sh <country>` builds everything from the raw files, step by step (`tiles`, `timetable`, `joining`, `walking`), and `python3 -I package_countries.py <country> …` adds the countries to `site/` after `package_site.py`. A new country needs its entry, its raw files and a rule for the ticket in `prep/country_ticket.py` (a few lines), and a look at the report of the joining.

Fields of an entry: `additional_sets` (only where needed: keys of timetables under a licence that keeps them apart, `TECHNICAL-NOTES.md` 14.8); `name`; `outline_relation` (OpenStreetMap boundary relation); `time_zone`; `search_code` (country code of the address search); `days` (the dates used, one per kind of day); `platforms_metres` and `train_platforms_metres` (stops of the same name this close are one station, for feeds that list platforms singly; 0: the feed groups them itself); `timetable` (address of the source, publisher, licence, for the credits); `walking_paths_url`; `platforms_of` (merge only stops whose id begins so: one operator of several); `positions_from_platforms` (a station more than 300 m from its own platforms is moved to them); `same_stations` (pairs `with`/`first`/`second`/`why`: one station whose name and place differ too much between the two files; `prep/link_countries.py` joins them only when trips confirm it, or at once with `without_trips`, for a station one file has twice); `through_trains` (see the joining); `ticket_rule`; `shown_until` (optional, "2027-03-31": the last day, German time, the page may show the country, for a timetable that runs out or a licence with an end; the day after the page treats the country as if the site did not have it, also when it is still open, and `package_countries.py` stops; the files themselves stay at their addresses until the site is published without them; check: `checks/site/expiry_check.js`); `links` (the neighbours it is joined to); `notes` (sentences for the page's "About").

A country is a package of its own (`data/<country>/`): own station numbers from 0, own service days, footpaths and tiles. It never changes because another country is added. `prepare_country.py` takes out stop events where nobody may board or alight (border points) and merges platforms. A service day of a neighbour has one stream more than a German one, `hop_deutschlandticket` (u8, 1 = the ticket counts on this hop), because a trip can lose its cover at a border.

**A country with several timetable files, or built before it is joined:** `./build_country_alone.sh <country>` (steps `tiles`, `merge`, `timetable`, `walking`, `deliver`). `merge_feeds.py` puts the files listed in `countries/<country>-sources.json` into one timetable: it keeps the trips of the four days (a file that does not cover them may name other dates), writes out trips given by headway, joins trips a passenger stays seated between, puts stops of one name together and leaves out double trips. `deliver` copies the finished files to `country-data/<country>/`. Sources, licences, gaps and checks: `countries/<country>.md`. `timetable.zip` from that folder is the raw file `build_country.sh` needs for the joining.

## Joining at the border

`link_countries.py <first> <second> …` compares two countries' packages and writes `data/<second>/link-<first>/`. A false connection is worse than a missing one, so whatever is not certain stays apart.

1. **Stations.** Two stations are the same when they are near each other and their names agree, or when they are both train stations nearly at the same spot. One name inside the other counts only with two shared words; a railway station and a bus stop need equal words. Two stops where many of the same trips call at the same times are one station too: up to 150 m apart under any name, beyond that only as train stations or with the same words in both names. A feed may hold a train station twice (Basel Bad Bf, with a second one for FlixTrain alone; French stations with a coach operator's stop beside them): then the one where most of the same trains stop counts, not the nearest.
2. **Trips both feeds hold.** The same stations at the same times: one of them is kept, with the stations of both. A trip that repeats part of one already matched is dropped. Where both hold stops of their own, each feed counts inside its own country and they change over at shared stops (the foreign feed often leaves out stops far inside the other country). On a stretch across the border where each file has stops of its own, the hops of the country it leaves and of the one it enters are put together, if nobody may get on or off less than in the other file. A train that one file cuts in two at the border keeps its own times inside its country. Buses with different numbers are the same only when every stop of the shorter trip agrees to the minute: two lines often follow each other on one road. The report lists every matched pair of lines with the shared and unshared stops; pairs of different names carry a star.
3. **Trips cut at the border.** Two trips are put together only when they are of the same kind (buses: the same line; trains: the same letters, such as RB), meet at the same station, the wait there is under two minutes, and the second does not lead back. Trains of different kinds are never put together: around large stations a regional train often leaves in the minute a long-distance one arrives (30 false pairs in the first Dutch build). Every pair put together is listed.
4. **Trips inside the other country.** What a feed says about a trip that never leaves the other country counts only when that country's own feed knows it too; otherwise it is dropped and listed. (The German feed holds a Wasserbillig–Luxembourg train at 17:06 on weekdays that neither Luxembourg's feed nor its journey planner knows.) Trips that cross the border stay even if the other feed does not know them, and are listed by line.
5. **A train one feed cuts into several pieces** (Hamburg–Děčín, Děčín–Praha): each further piece that shares at least two stops with a trip already kept or put together is added to it, or dropped when it adds nothing. A train one feed holds from its first to its last stop is the same train even when single times on the way differ by up to 6 minutes.
6. **Named exceptions.** Where an operator's own timetable runs a train through under one number, but the feeds end and rename it at the border, `through_trains` in the later country's entry names the station, the two lines and the source; those trains may stand up to 5 minutes there. The first entry: Praha–München at Furth im Wald. Its source ends on 31 March 2027: look again before using later dates. With `cut_by_first` the entry names a train that the earlier country's own file cuts into pieces, with the longest stand in `seconds`: the Railjets Munich–Kufstein–Brenner–Verona, Venice and Bologna, cut where the operator changes. `known_gaps` names trains that run inside the later country but are missing in its own files (with, line, operator, why): the earlier country's are then kept instead of dropped. One entry so far: the trains Munich–Verona inside Italy.
7. Everything else stays in both feeds as it is, and close cases are listed as doubtful in `link-report.txt`, together with the trips per border section before and after. Read it after every build.

**Three countries or more:** `python3 -I prep/link_groups.py data/groups <country> <country> …` runs after all links and writes a group for every set of these countries that share a train (format: TECHNICAL-NOTES 14.3). Inside a country its own feed's times count. A version with a stop that the whole trip does not have stays open beside it (listed at the end of `group-report.txt`).

**A coach stop beside a station of a third country** (Malmö C in the files of Germany and Norway) stays a stop of its own if the link of the first country with that third country keeps them apart. `link_countries.py` can only see that when both links with the third country are there: when several neighbours are joined for the first time, run the step "joining" twice.

**A stop far inside the other country** (the coaches from Tromsø stop at "Rovaniemi bussterminal", 20 m from the Finnish "Rovaniemi linja-autoasema") has neither a partner nor a path, because the path network of a link covers only the border. It gets estimated walks to that country's own stops within 500 m (`prep/apart_walks.py`), unless that country has a stop of the same name elsewhere: then the position is wrong. The same for two stops in a country without a file (Łódź bus station and Łódź Fabryczna). **Order:** calculated paths first. A stop with any calculated walk in the link gets no estimated one, so when the walking program reaches farther (changes on foot up to 1,000 m), estimates give way by themselves; they stay within 500 m. Every link built with `link_countries.py` and `walking/link_walking.py` gets them, nothing has to be switched on.

Then run `python3 -I checks/countries_doubles.py <kind> <country> …`, which lists trains and buses that are still there twice with all these countries on, and `python3 -I checks/countries_through.py <kind> <from> <to> <country> …`, which lists the trains between two places (patterns of names) that need no change. Then run `python3 -I checks/countries_seams.py germany <country>`. It shares no code with the joining and lists every pair of trips put together by the place where they meet, with those that turn back, change the kind of train or line, or stand longer than two minutes marked as failures, and every pair of stations taken for one that is more than 150 m apart. Read all of it before publishing a country.

Published times are never changed; a joined trip only replaces the trips it is made of.

Files (container format above). Station numbers: 0 and up are the first country's, below 0 the second's (−1 is its station 0).
- `link-stations.bin`: `same_second`, `same_first` (i32): the pairs.
- `link-<kind>.bin`: `replaced_first`, `replaced_second` (trip numbers that the joined trips replace), `uncovered_first_trip`, `uncovered_first_hop` (hops of the first country's own trips that the ticket does not cover, abroad), then the joined trips as in a service day, with `hop_deutschlandticket`.
- `link-tiles.bin`, `link-footpaths.bin`: from `walking/link_walking.py`.
- `built-for.json`: the German files the link belongs to. Packaging stops, and the page leaves the country out, when they do not fit: **after every new German timetable all links have to be built again.**

**Delivered countries:** `python3 -I prep/unpack_built.py country-data/<country>/built data/<country>/built` writes the raw files that joining needs out of the packed ones. Finished links of such a country are kept in `country-data/<later country>/link-<earlier country>/`; `PARTNERS="..." ./build_country.sh <country> joining walking` builds only some of them.

`node checks/countries_join.mjs` with `checks/countries_join.py` compares the timetable the page puts together with one joined independently from the unpacked hops.
