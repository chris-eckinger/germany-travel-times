# Great Britain

State on 23 December 2026: **the bus data is cleared, the trains are not**, and without trains Great Britain does not go on the map. The scripts, dates and notes are here, and the program for Network Rail's schedule file is ready; only the file is missing. The outline, the tiles and the border strip are in `country-data/great-britain/`; they come from OpenStreetMap and Kontur alone. No timetable has been published so far.

## Sources (read on 22 December 2026)

| What | File | Licence | State |
|---|---|---|---|
| Buses, coaches, London Underground, Docklands Light Railway, trams, Tyne and Wear Metro, ferries, cable car | Bus Open Data Service (Department for Transport); description at `https://findtransportdata.dft.gov.uk/dataset/bus-open-data---download-all-timetable-data--18335fb19c4` | Open Government Licence v3.0. The service's page says: "All content is available under the Open Government Licence v3.0, except where otherwise stated" (read by the owner on 23 December 2026). Credit: "Contains public sector information licensed under the Open Government Licence v3.0." | **cleared** |
| National Rail | `gtfs-national-rail-only.zip` of Planar Network, 17 December 2026 to 17 March 2027, made from the data of the Rail Delivery Group | "Rail Settlement Plan data licence": for the licensee alone, no passing on without written consent, no additions or deletions, a prescribed notice, audits, a fee clause | **Not cleared.** Replace it, see below |
| Positions and names of rail stations | NaPTAN (Department for Transport), rail stops only, 23 December 2026: `https://naptan.api.dft.gov.uk/v1/access-nodes?dataFormat=csv&atcoAreaCodes=910` | Open Government Licence v3.0, same credit | cleared |
| Walking paths, outline, water | openstreetmap.fr, United Kingdom, 21 December 2026 | ODbL | cleared |
| Residents | Kontur Population GB | CC BY 4.0 | cleared |

- **The Underground is included** in the bus service's data, so the separate Transport for London file is not needed.
- **The national bus file is broken at the publisher:** the table of stop times in `all.zip` ends in the middle of the alphabet, and 509,181 of 1,458,937 trips on our days have no times. The zip file itself is intact.
- The eleven **regional files** are complete. We used the open copies kept by Transitous (`https://api.transitous.org/gtfs/gb_dft-bods-<region>.gtfs.zip`, 22 December 2026). Their trip ids are the same.
- These copies lack FlixBus, which was taken from the national file as far as it goes (about a third of its trips are missing there), and about 1,600 other trips.

## Gaps

Ferries abroad and to the Isle of Man, the Isles of Scilly and the Channel Islands; Eurostar; the Isle of Man and the Channel Islands themselves; about a third of FlixBus.

## Days

Thursday 7, Friday 8, **Saturday 9** and Sunday 3 January 2027.

- **Saturday 2 January is not normal:** no train at Charing Cross, 745 instead of about 1,730 at London Bridge, 1,294 instead of about 2,200 trains in Scotland, a third of the Underground. 9 January has the most trains of the January Saturdays.
- **Sunday 3 January** has the most train calls of the January Sundays. Charing Cross is closed and London Bridge reduced on it.
- Thursday and Friday have about 2.5% fewer buses than 12 January: some schools are still on holiday.
- Ferries and trains abroad on Saturday are joined with 2 January elsewhere.

## Copies

Many operators appear in several files or twice in one. `remove_copies.py` takes out exact copies (same stations, same departures) and near copies (same line, first and last station and start, at least 80% of the stations within three minutes).

| Without rail | Mon-Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips before | 553,693 | 490,633 | 478,658 | 288,616 |
| Exact copies | 100,586 | 60,740 | 92,313 | 60,695 |
| Near copies | 28,189 | 21,669 | 20,233 | 12,274 |
| Trips left | 424,918 | 408,224 | 366,112 | 215,647 |
| Stop events left | 16.9 M | 16.1 M | 14.6 M | 8.5 M |

- About 10,500 weekday trips (2%) still have a neighbour on the same line and way within two minutes. Some are real, some are copies with other times. They do no harm to travel times.
- With rail: 23,123 more trips on a weekday, among them 571 buses in place of trains.
- Rail trips that are divided or put together under way are joined into through trips (526 of 724 couplings; the others stay as published).

## Clock

`Europe/London` in the files; every `.bin` file is on the German clock, one hour more. `timetable.zip` keeps local time.

## Trains from Network Rail's own feed: the way to clear them

**What is public about it** (pages read on 22 December 2026; the feed itself needs an account, and the technical wiki refused our client, so points marked * rest on secondary pages and our own knowledge)

- **Terms:** Network Rail's licence page says its data feeds may be used under the Open Government Licence. The overview page adds: no brand or logo, nothing may be called "official", no guarantee of availability, terms may change, at most 1,000 users, first come first served.
- **Content:** the SCHEDULE feed is the whole national plan of all operators, freight included, from Network Rail's planning system. One full file a day, about 40 MB packed and 400 MB unpacked*; it also holds the list of timing points and the associations (trains that divide or join).
- **Format:** CIF (fixed columns) or JSON, nearly a one-to-one translation. **Take CIF:** users report that JSON lacks the activity codes* (where passengers may board or alight).
- **Platforms:** the location records have a platform field*, so large stations would be recognised.
- **Positions:** the feed has none. Timing points must be matched to the station's three-letter code (in the same file or in the CORPUS list of the same account*) and to the stop register NaPTAN (Open Government Licence), which has coordinates of rail stations by timing point.
- **Not in it:** public names of stations in good spelling (take NaPTAN's), minimum change times per station, fares.
- **Overlays:** permanent plans, changes and cancellations for single dates must be applied in order. This is the part most easily done wrong.

### The program (`countries/british-isles/read_network_rail.py`)

It writes a GTFS file with the four dates, which `load_files.py` and `merge.py` take in place of the uncleared rail file. Put the two files at `data/great-britain/raw/network-rail/{schedule.cif.gz,naptan.csv}`; `build.sh` then uses them by itself. `test_network_rail.py` tests it with a made-up timetable of eleven trains.

**No real schedule file has been read yet.** The official format description lies on the wiki that refuses our client. The columns therefore come from an openly licensed reader (Ruby package `rail_feeds` 0.0.3, BSD licence); the meanings marked * are our own knowledge, without a source we could open. Check them on the first real file:

- **Which plan holds:** for one train and date the indicator that comes first in the alphabet: C cancelled, N new, O changed, P permanent*.
- **Passengers:** status P, B, S, 1, 4, 5 and the categories in the program*. Unknown categories are printed, not guessed.
- **Boarding and alighting:** T both, U boarding only, D alighting only, R on request, TB start, TF end, N not advertised*.
- **Times:** public times only; 0000 means none*. Whether a train that starts at 00:30 is filed under the new or the old day is open: Planar Network's file writes 24:30 of the day before for 140 trains on the Thursday. `compare_rail.py` shows it at once as different times.
- **Joins and divisions:** dates are those of the main train*. Those over midnight stay two trips. "Next working" (NP) is not linked.
- **Bank holiday mark:** not read; none of our four dates is a bank holiday.
- **Left out:** London Underground and Tyne and Wear Metro, which the bus file has.
- **Missing in this source:** minimum change times per station, so the general change times apply; ferries and buses that only the Rail Delivery Group lists.

**Practice run (local, 23 December 2026):** Planar Network's Thursday and Sunday, rewritten as an 80-column file, read back in 7 seconds. All differences found have a known cause: calls without boarding or alighting are left out, 14 places (mostly bus stops for replacement buses) have no position in NaPTAN, the 140 trains after midnight, and 86 trains whose closed first or last call the rewriting itself had opened. This tests size, positions and columns against each other, not the meanings marked *.

**First steps with the real file:** run the program, read its list of unknown categories and points without position, then `python3 -I countries/british-isles/compare_rail.py data/great-britain/raw/rail/rail.zip data/great-britain/work/rail.zip 20270107 LT,TW`. The comparison stays on the own machine.

## Steps for the owner

**1. Network Rail data feeds** (free)
1. Open `https://publicdatafeeds.networkrail.co.uk/` and choose to register.
2. Read the terms shown there before accepting, and compare them with `https://www.networkrail.co.uk/who-we-are/transparency-and-ethics/transparency/open-data-feeds/network-rail-infrastructure-limited-data-feeds-licence/`. We could not see the registration page's own text. Stop if it forbids passing on, asks for a fee or an indemnity, or is not the Open Government Licence.
3. After approval, sign in and download the full daily schedule of all operators in CIF format, and the CORPUS list.
4. Hand over the two files only, not the password.

Unusual conditions known so far: a limit of 1,000 users, so there may be a wait; the terms can change; no logo, and never "official".

**2. Bus Open Data Service:** done on 23 December 2026, see Sources. Still useful: tell the service that the stop times in its national GTFS file end early.

## Building it (nothing made from the file of Planar Network may be pushed)

Raw files in `data/great-britain/raw/{regions/<region>/feed.zip, bus/all.zip, rail/rail.zip}` and `data/osmraw/{uk.osm.pbf, kontur_GB.gpkg, kontur_IE.gpkg, ireland.osm.pbf}`. Then `countries/british-isles/build.sh ireland outline`, `countries/british-isles/build.sh great-britain`, and with `COMPLETE=1` in front the version with trains. It needs about 9 GB of memory.

## Tiles (published, without walks)

- 351,048 coarse tiles and 802,788 fine ones, 65,411,424 residents. 1,098 tiles of open water left out. 36,819 of the tiles that stay have no residents and no path.
- Calculated without any station, so that nothing of the bus data is in them. With the bus stops, two fewer tiles were candidates for open water. Run `leave_out_water.py` again once a cleared timetable is there.
- `tiles-without-walks/` holds the coarse tiles; `tiles_without_walks.py unpack` gives back both sizes exactly.
- `built/border-strip.bin`: paths within 25 km of 16 ferry ports (the list is in `build.sh`). `built/land.geojson`: the outline without Northern Ireland.
- The walking tables are not calculated: trains will add stations and change the station numbers.

## Checks so far

- 280 random trips (160 on the weekday, 120 on Sunday, from seven of the eleven regions) agree call by call with the published files. The version without rail has 183,945 stations.
- Every trip in the eleven regional files and the rail file has stop times (3.2 million trips counted without our loading code). The exception is the national file, see above.
- Trips on a weekday and Sunday, without rail: London 123,630 / 96,701; Birmingham 30,625 / 10,917; Manchester 17,327 / 8,673; Leeds and Bradford 12,073 / 4,219; Tyneside 10,098 / 5,781; Glasgow 8,910 / 4,881; Edinburgh 7,037 / 4,875; Cardiff 2,851 / 1,231; Cornwall 2,475 / 846; Highlands 1,628 / 477; Mid Wales 701 / 195.
