# Great Britain

State on 23 December 2026: **complete, buses and trains, all sources cleared for publishing.**

## Sources

| What | File | Licence and credit |
|---|---|---|
| Buses, coaches, London Underground, Docklands Light Railway, trams, Tyne and Wear Metro, ferries inside the country, cable car | Bus Open Data Service (Department for Transport); description at `https://findtransportdata.dft.gov.uk/dataset/bus-open-data---download-all-timetable-data--18335fb19c4` | Open Government Licence v3.0: "All content is available under the Open Government Licence v3.0, except where otherwise stated" (the service's page, read by the owner on 23 December 2026). Credit: "Contains public sector information licensed under the Open Government Licence v3.0." |
| All trains; ships to Ireland, Northern Ireland and the Netherlands | Network Rail, full schedule of all operators in CIF format, extract of December 2026, fetched once from `https://publicdatafeeds.networkrail.co.uk/` (needs an account) | Open Government Licence v3.0, stated on Network Rail's licence page (`https://www.networkrail.co.uk/who-we-are/transparency-and-ethics/transparency/open-data-feeds/network-rail-infrastructure-limited-data-feeds-licence/`). Same credit; it asks for no wording of its own. **No Network Rail logo or brand, and nothing may be called "official".** |
| Positions and names of the rail stations | NaPTAN (Department for Transport), rail stops: `https://naptan.api.dft.gov.uk/v1/access-nodes?dataFormat=csv&atcoAreaCodes=910` | Open Government Licence v3.0, same credit |
| Walking paths, outline, water | openstreetmap.fr, United Kingdom, 21 December 2026 | © OpenStreetMap contributors, ODbL |
| Residents | Kontur Population GB | Kontur, CC BY 4.0 |

- **Not used:** the rail files made from the data of the Rail Delivery Group. Their licence is for the licensee alone. Nothing here comes from them.
- **The Underground is included** in the bus service's data, so the separate Transport for London file is not needed.
- **The national bus file is broken at the publisher:** its table of stop times ends in the middle of the alphabet, and 509,181 of 1,458,937 trips on our days have no times. The eleven **regional files** are complete. We used the open copies kept by Transitous (`https://api.transitous.org/gtfs/gb_dft-bods-<region>.gtfs.zip`, 22 December 2026); their trip ids are the same.
- These copies lack FlixBus, which was taken from the national file as far as it goes, and about 1,600 other trips.

## Gaps

- About a third of FlixBus.
- **Eurostar** is left out here: it is in France's open file, and Network Rail writes its times abroad in local time.
- Ships to the Isle of Man, the Isles of Scilly and the Channel Islands, to France, Spain and Belgium, and Larne, Birkenhead, Liverpool and Heysham to Ireland. Network Rail lists **only one ship a day each way** between Cairnryan and Belfast; there are more.
- The Isle of Man and the Channel Islands themselves.
- 94 timing points have no position in NaPTAN. 8,643 calls there are left out, mostly bus stops of rail replacement and airport buses (Edinburgh Airport, Heathrow).
- The source has no change times per station, so the general ones hold.

## Days

Thursday 7, Friday 8, **Saturday 9** and Sunday 3 January 2027.

- **Saturday 2 January is not normal:** no train at Charing Cross, 745 instead of about 1,730 at London Bridge, 1,294 instead of about 2,200 trains in Scotland, a third of the Underground. 9 January has the most trains of the January Saturdays.
- **Sunday 3 January** has the most train calls of the January Sundays. Charing Cross is closed and London Bridge reduced on it.
- Thursday and Friday have about 2.5% fewer buses than 12 January: some schools are still on holiday.
- Ferries and trains abroad on Saturday are joined with 2 January elsewhere.

## Trains: how the schedule file is read (`countries/british-isles/read_network_rail.py`)

The official format description lies on pages that refuse automated reading or forbid passing on, so the columns come from an openly licensed reader (Ruby package `rail_feeds` 0.0.3, BSD licence). What the marks mean was then settled **from the file itself**, 783,838 schedules:

- **Which plan holds** on a date: on our four days only four combinations occur: the permanent plan alone, a change over it (O), a cancellation over it (C), and new trains with an identity of their own (N). None is ambiguous.
- **Passengers:** the categories OO, XX, OL, BR, BS, XC and XZ have public times; EE, EL, XU, OU, ZZ, DT and all freight never have any.
- **Boarding and alighting:** calls with a public arrival only are marked D, with a public departure only U, with both T or R; N is not advertised. 0000 means no public time.
- **After midnight:** a train that starts at 00:30 is filed under the new day (days of running such as Tuesday to Saturday show it).
- **Joins and divisions:** 780 on the four days, 10 over midnight stay two trips. In the finished timetable 560 trips are joined ones. "Next working" is not linked.
- **Bank holiday mark, change of clock:** no effect on our days.
- **Platforms:** 4A and 4B are two ends of platform 4 and count once. Counted singly, Nottingham had 22 platforms instead of 7.
- **Left out because the bus file has them:** London Underground, Tyne and Wear Metro, the tram-train in Sheffield, ships inside the country.
- **Ports:** six ports have no position in NaPTAN and were set by hand (`PORTS` in the program). Belfast's is the ferry terminal of the coach stop "Stena Line terminus" in Northern Ireland's file. The Dutch times of Hoek van Holland are local and were set back by one hour.

| Trips read | Thu | Fri | Sat 9 | Sun 3 |
|---|---|---|---|---|
| Written | 23,280 | 23,269 | 22,294 | 15,781 |
| Cancelled for that date | 742 | 593 | 2,342 | 2,329 |

## Copies

Many bus operators appear in several files or twice in one. `remove_copies.py` takes out exact copies (same stations, same departures) and near copies (same line, first and last station and start, at least 80% of the stations within three minutes).

| | Mon-Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips before | 576,973 | 513,902 | 500,952 | 304,397 |
| Exact copies | 100,588 | 60,742 | 92,315 | 60,697 |
| Near copies | 28,190 | 21,670 | 20,233 | 12,280 |
| Trips left | 448,195 | 431,490 | 388,404 | 231,420 |
| Rides from stop to stop | 16.6 M | 15.9 M | 14.4 M | 8.4 M |

About 10,500 weekday trips (2%) still have a neighbour on the same line and way within two minutes. Some are real, some are copies with other times. They do no harm to travel times.

## Stations

186,399 stations, 2,609 with trains. **Largest class** (at least 14 platforms and 500 trains): Clapham Junction, London Bridge, Victoria, Waterloo, Leeds, Liverpool Street, Manchester Piccadilly, Glasgow Central, Edinburgh, Reading, Euston. **Large** (8 and 150): 17 more, from Stratford (1,145 trains) to Carlisle. Only platforms used on the four days count: Birmingham New Street shows 12, Cardiff 8.

## Clock

`Europe/London` in the files; every `.bin` file is on the German clock, one hour more. `timetable.zip` keeps local time.

## Tiles and walks

- 355,048 coarse tiles (resolution 8) and 812,399 fine ones (resolution 9, where at least 20 people live in the coarse tile). 65,766,471 residents.
- **Homes on the shore count:** 4,000 of the coarse tiles have their centre in the sea but residents on land, 355,047 of them, for example in Brighton and Sheerness.
- 1,098 tiles of open water left out. 145,405 coarse tiles have no residents, 137,628 of them also no stop within 15 minutes on foot (1.2 km).
- 94.5% of the residents live within 15 minutes on foot of a stop.
- Walks over the sea are left out. 1,136 coarse tiles with 4,372 residents have no walk to any stop, mostly on islands without one.
- **141 stops**, 5 of them with trains, lay 500 m to 1.9 km from the path network and have a link of 1.25 times the straight line (`walking/connect_stops.py`).
- Walks to the nearest train station have no limit in distance; 5,050 of 18.2 hours or more, which the file cannot hold, are left out.

## Checks

- **Against the operators' printed timetables** (PDF files valid from 13 December 2026, compared column by column by a program): about 1,580 train columns agree at every stop, for Transport for Wales, Avanti, GWR, Northern, Grand Central, Southern, South Western Railway and West Midlands Trains. The deviations looked at are mostly 1 to 5 minutes, or changes for the date (engineering works). **Not covered:** Scotland, East Anglia, the South East, London's suburban trains; those sites refuse automated reading or did not answer.
- **Our files against the published files:** 480 random trips on Thursday and Saturday (80 trains, 400 buses from five regions) agree call by call (`check_trips.py`). Before the trains were added, 280 of 280 on Thursday and Sunday.
- Every trip in the eleven regional files has stop times.
- Trips on a weekday and Sunday, without trains: London 123,630 / 96,701; Birmingham 30,625 / 10,917; Manchester 17,327 / 8,673; Leeds and Bradford 12,073 / 4,219; Tyneside 10,098 / 5,781; Glasgow 8,910 / 4,881; Edinburgh 7,037 / 4,875; Cardiff 2,851 / 1,231; Cornwall 2,475 / 846; Highlands 1,628 / 477; Mid Wales 701 / 195.
- Not checked: against a journey planner.

## Joining with Ireland

In progress.

## Files

`country-data/great-britain/built/`: stations, the four kinds of day, trip facts, change times (empty), `border-strip.bin` (paths within 25 km of 16 ferry ports, the list is in `build.sh`), `land.geojson` (without Northern Ireland). `country-data/great-britain/tiles/`: tiles, walks, footpaths.

**The merged `timetable.zip` is not here:** it has 334 MB, over the limit of 90 MB per file. For joining it is not needed: `countries/british-isles/unpack_days.py` gives back the files the joining reads, byte for byte (checked for all nine).

## Building it again

Raw files in `data/great-britain/raw/{regions/<region>/feed.zip, bus/all.zip, network-rail/schedule.cif.gz, network-rail/naptan.csv}` and `data/osmraw/{uk.osm.pbf, kontur_GB.gpkg, kontur_IE.gpkg, ireland.osm.pbf}`. Then `countries/british-isles/build.sh ireland outline`, `countries/british-isles/build.sh great-britain` and `countries/british-isles/join.sh`. It needs about 9 GB of memory. `test_network_rail.py` tests the reading of the schedule file with a made-up timetable.
