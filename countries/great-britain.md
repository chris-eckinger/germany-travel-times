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
- **Eurostar** is left out here: it comes with France's open file (see "Joining with France"), and Network Rail writes its times abroad in local time.
- Ships to the Isle of Man, the Isles of Scilly and the Channel Islands, to Spain and Belgium, and Larne, Birkenhead, Liverpool and Heysham to Ireland. Network Rail lists **only one ship a day each way** between Cairnryan and Belfast; there are more.
- The Isle of Man and the Channel Islands themselves.
- 94 timing points have no position in NaPTAN. 8,643 calls there are left out, mostly bus stops of rail replacement and airport buses (Edinburgh Airport, Heathrow).
- The source has no change times per station, so the general ones hold (see "Longer changes at large stations").

## Days

Thursday 7, Friday 8, **Saturday 9** and Sunday 3 January 2027.

- **Saturday 2 January is not normal:** no train at Charing Cross, 745 instead of about 1,730 at London Bridge, 1,294 instead of about 2,200 trains in Scotland, a third of the Underground. 9 January has the most trains of the January Saturdays.
- **Sunday 3 January** has the most train calls of the January Sundays. Charing Cross is closed and London Bridge reduced on it.
- Thursday and Friday have about 2.5% fewer buses than 12 January: some schools are still on holiday.
- Ferries and trains abroad on Saturday are joined with 2 January elsewhere.

## Which buses run on which day (`countries/british-isles/choose_services.py`)

The calendar of the bus files gives wrong answers in three ways, found on 23 December 2026 by comparing the days with each other. The program corrects them route by route; its log (`work/services.log`) lists every company, before and after.

1. **Holiday timetables on normal days.** The reduced timetables of 24 December and of 29 to 31 December also stand as valid on every normal Thursday, some of them on Saturday and Friday: Leeds line 24 had 227 trips on Thursday and 139 on Friday. They are left out, with Friday as the measure: 548 routes in the week, 226 on Saturday, 155 on Friday. Different trips on Thursday before, after, and on Friday: First Leeds 5,058, 3,045, 3,041; First Bradford 2,315, 1,309, 1,306; West Midlands Bus 27,360, 17,759, 17,958 (Friday before: 23,290). Friday keeps its trips where it had as many as an ordinary weekday and would lose many (First Berkshire 7, First Essex 700).
2. **Days without the regular timetable.** The buses of Grimsby and Cleethorpes stand only on Monday to Wednesday. Such routes take Monday's timetable (11 January) or that of the neighbouring day.
3. **Expired timetables.** Some companies' timetables end between 24 December and 2 January, and the next one is not in the source. The old one goes on: Arriva Wales, Arriva Midlands (with Telford and Tamworth), Arriva Derby, Ipswich Buses, Carousel Buses, Stagecoach South, Grant Palmer, Pulhams, Select Bus Services, Kent Country and a few single lines. **Assumed:** that the companies drive in January as in December. Not where a second company names the same trips (the hotel buses at Heathrow: Hotel Hoppa and Diamond Bus).

**Still missing in the source:** Redline X20 (Aylesbury - Thame) from Monday to Friday, Arriva line 1 around Wrexham on Saturday, single lines elsewhere. Checked with `checks/legs_by_day.py` (no large area lacks a day any more) and with a comparison of every company's trips in the week with Friday and the weekend: only Safeguard Buses and York Pullman still have a fifth more trips in the week.

**Looks missing, is not:** Stagecoach Midlands 66 (Leamington) is an exact second copy of line 1 and is taken out by `remove_copies.py`.

**When the raw files are new:** the dates of the holidays stand in the program; look at them and at the log again.

## Trains: how the schedule file is read (`countries/british-isles/read_network_rail.py`)

The official format description lies on pages that refuse automated reading or forbid passing on, so the columns come from an openly licensed reader (Ruby package `rail_feeds` 0.0.3, BSD licence). What the marks mean was then settled **from the file itself**, 783,838 schedules:

- **Which plan holds** on a date: on our four days only four combinations occur: the permanent plan alone, a change over it (O), a cancellation over it (C), and new trains with an identity of their own (N). None is ambiguous.
- **Passengers:** the categories OO, XX, OL, BR, BS, XC and XZ have public times; EE, EL, XU, OU, ZZ, DT and all freight never have any.
- **Boarding and alighting:** calls with a public arrival only are marked D, with a public departure only U, with both T or R; N is not advertised. 0000 means no public time.
- **After midnight:** a train that starts at 00:30 is filed under the new day (days of running such as Tuesday to Saturday show it).
- **Joins and divisions:** 780 on the four days, 10 over midnight belong to the night trains: the parts from Aberdeen and Fort William are joined with the train from Inverness at Edinburgh, northbound the other way round, by train number in `merge.py`, because the file has no public call there. In the finished timetable 560 trips are joined ones. "Next working" is not linked.
- **Bank holiday mark, change of clock:** no effect on our days.
- **Platforms:** 4A and 4B are two ends of platform 4 and count once. Counted singly, Nottingham had 22 platforms instead of 7.
- **Left out because the bus file has them:** London Underground, Tyne and Wear Metro, the tram-train in Sheffield, ships inside the country.
- **Ports:** six ports have no position in NaPTAN (`PORTS` in the program). Dublin's two terminals, Rosslare and Belfast stand where the Irish files have the bus stops at the terminals; Cairnryan and Hoek van Holland were set by hand. The Dutch times of Hoek van Holland are local and were set back by one hour.

| Trips read | Thu | Fri | Sat 9 | Sun 3 |
|---|---|---|---|---|
| Written | 23,280 | 23,269 | 22,294 | 15,781 |
| Cancelled for that date | 742 | 593 | 2,342 | 2,329 |

## Copies

Many bus operators appear in several files or twice in one. `remove_copies.py` takes out exact copies (same stations, same departures) and near copies (same line, first and last station and start, at least 80% of the stations within three minutes).

| | Mon-Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips before | 530,683 | 521,337 | 499,973 | 309,075 |
| Exact copies | 71,874 | 62,371 | 93,586 | 62,772 |
| Near copies | 22,440 | 21,324 | 19,628 | 12,378 |
| Trips left | 436,369 | 437,642 | 386,759 | 233,925 |
| Rides from stop to stop | 16.0 M | 16.1 M | 14.3 M | 8.5 M |

Before the repair of the days, about 10,500 weekday trips (2%) had a neighbour on the same line and way within two minutes. Some are real, some are copies with other times. They do no harm to travel times.

## Impossible times

Some bus operators give all stops between two timed points the time of one of them: five kilometres in 0 minutes, then ten minutes to the next corner. `spread_times.py` corrects this where a ride of more than 3 km would be faster than 150 km/h even with a minute added (the limits of `checks/wrong_stations_live.py`), and where several short rides together cover 5 km or more as fast: between the two nearest published times that fit, the calls are spread by distance. 1,817 calls on 359 trips moved, by 8 minutes on average and at most 24; those times are calculated, not published. Two trips of school bus 655 (two stops, 6.5 km, 0 minutes) are left out. Afterwards `prep/listed_built.py` spreads the times of about 30 on-demand trips a day that list a whole area. Shorter stretches with the same fault stay as published. On more than half the rides of some ordinary buses the clock stands still, because their stops are less than a minute apart; `wrong_stations_live.py` tells them from on-demand buses. Only the on-demand areas in Lincolnshire stay as they are.

## Stations

189,622 stations, 2,609 with trains. **Largest class** (at least 14 platforms and 500 trains): Clapham Junction, London Bridge, Victoria, Waterloo, Leeds, Liverpool Street, Manchester Piccadilly, Glasgow Central, Edinburgh, Reading, Euston. **Large** (8 and 150): 17 more, from Stratford (1,145 trains) to Carlisle. Only platforms used on the four days count: Birmingham New Street shows 12, Cardiff 8.

## Clock

`Europe/London` in the files; every `.bin` file is on the German clock, one hour more. `timetable.zip` keeps local time.

## Tiles and walks

- 355,048 coarse tiles (resolution 8) and 812,399 fine ones (resolution 9, where at least 20 people live in the coarse tile). 65,766,471 residents.
- **Homes on the shore count:** 4,000 of the coarse tiles have their centre in the sea but residents on land, 355,047 of them, for example in Brighton and Sheerness.
- 1,098 tiles of open water left out. 145,405 coarse tiles have no residents, 137,492 of them also no stop within 15 minutes on foot (1.2 km).
- 95.1% of the residents live within 15 minutes on foot of a stop.
- **Chosen by line** since 23 December 2026 (`walking/walks_by_line.sh`, README "Chosen by line"): 11,495,254 walks from tiles to stops instead of 8,631,063, 42 instead of 33 MB. No walk of under 800 m was lost. An independent search on 40 random tiles and 40 stations: 641 entries compared, no mismatch.
- **Stops a tile lacked** (`walking/missing_stops.sh`, 5 rounds) are added since: residents in tiles 10 minutes or more slower than the next tile plus the way there, for an average place, 2,331,000 → 167,000. With 130,670 earlier walks put back (`walking/keep_earlier_walks.py`) the files have 45 MB.
- **Ship stops without a change on foot to land** (`walking/harbour_walks.py`): 7 of 61 now have one, up to 3 km (Rock, Kingswear, Hayling Island, West Itchenor, Bosham Hoe, Weybridge, Sconser). For the others the next stop is across the water, or their island has no other line. The Irish, Dutch and Belfast quays get theirs in the links. In Ireland none of 21 has a stop on land within reach.
- Walks over the sea are left out. 1,136 coarse tiles with 4,372 residents have no walk to any stop, mostly on islands without one.
- **141 stops**, 5 of them with trains, lay 500 m to 1.9 km from the path network and have a link of 1.25 times the straight line (`walking/connect_stops.py`).
- Walks to the nearest train station have no limit in distance; 5,050 of 18.2 hours or more, which the file cannot hold, are left out.

## Checks

- **Against the operators' printed timetables** (PDF files valid from 13 December 2026, compared column by column by a program): about 1,580 train columns agree at every stop, for Transport for Wales, Avanti, GWR, Northern, Grand Central, Southern, South Western Railway and West Midlands Trains. The deviations looked at are mostly 1 to 5 minutes, or changes for the date (engineering works). **Not covered:** Scotland, East Anglia, the South East, London's suburban trains; those sites refuse automated reading or did not answer.
- **Our files against the published files:** 960 random trips, 240 for each kind of day (40 trains, 200 buses, Underground and trams from five regions), compared call by call (`check_trips.py`): 959 agree. The other one has the right times; the source puts the two platforms of Blackhorse Lane tram stop 457 m apart. An earlier build was checked the same way with other regions.
- **Stations in the wrong place:** `find_misplaced.py` looks for rides that would be impossibly fast. It found one, Belsize Park Underground station, which the bus service's file puts into the Irish Sea; it now stands at its platforms (`positions_from_platforms`).
- Walks: `check_tables.py` finds no problem; for the independent search see "Tiles and walks".
- **In the page** (a local copy of the live site with both islands added): no tile gets slower from London, Holyhead, Dublin or Belfast when the other country is switched on (`slower_tiles.js`), and `countries_lost.py ireland great-britain` ends with 0. One place in London with both islands: 20 s on a laptop, 16 s at phone size; the page's process takes up to 2.8 and 2.4 GB (test machine, 4 cores, no download time).
- **Time zones:** every agency in the eleven regional files, the national bus file and the files of the Republic's and Northern Ireland's buses states Europe/London, the Irish ferry file Europe/Dublin. Both clocks agree all year. Network Rail's file states no zone and is in local time.
- Every trip in the eleven regional files has stop times.
- Trips on a weekday and Sunday, without trains: London 123,630 / 96,701; Birmingham 30,625 / 10,917; Manchester 17,327 / 8,673; Leeds and Bradford 12,073 / 4,219; Tyneside 10,098 / 5,781; Glasgow 8,910 / 4,881; Edinburgh 7,037 / 4,875; Cardiff 2,851 / 1,231; Cornwall 2,475 / 846; Highlands 1,628 / 477; Mid Wales 701 / 195.
- Not checked: against a journey planner; on a real phone; whether the change times by station size fit British stations.

**Stops in the wrong place:** `countries/great-britain-repairs.json` leaves out three stops on their wrong lines (two in Corby, one in Willaston), each with its reason; 67 trips on the weekday. The buses still run through.

## Longer changes at large stations: tried, not built

23 December 2026. The railway's own change times may not be used: Network Rail's website allows its timetable only for "personal and non-commercial use". The open schedule file has no change times. Until Network Rail gives permission, the general times by station size hold (`TECHNICAL-NOTES.md` 14.7).

**Tried instead: one rule for all countries.** At a large station where the trains turn round, a change from train to train takes 2 minutes more, because one walks to the end of the platform and back. The weekday timetable shows such a station: at least 95% of the train calls begin or end there, and at least 95% leave within one half of the compass. The rule was not fitted to the railway's times, but some of them were known, and the two limits were set after looking at lists of stations.

**Effect** with the real engine: 24 places drawn by residents, both directions, a weekday from 6 to 21 h, each country alone. Counted are residents with times 5 minutes or more longer, for an average place. Nothing got faster.

| | Stations | 2 minutes more | 4 minutes more |
|---|---|---|---|
| Great Britain | 10 | 0.38 million (0.6%) | 1.2 million (1.9%) |
| France | 5 | 0.67 million (1.0%) | 3.6 million (5.6%) |
| Germany, as the rule finds them | 1 | 0 | 0 |
| Germany, five chosen by hand | 5 | 2.4 million (2.9%) | 4.4 million (5.4%) |
| All large stations: Great Britain | 28 | 4.2 million (6.3%) | not measured |
| All large stations: France | 31 | 4.5 million (6.9%) | not measured |
| All large stations: Germany | 82 | 27.1 million (32.9%) | not measured |

**Why not**

- The rule misses Frankfurt, München, Leipzig and Kiel, because their lines leave in many directions. In Germany it finds only Hamburg-Altona.
- Longer times there would lose planned connections (`DECISIONS.md`, 22 December, "How long a change takes").
- Platforms and trains do not tell a British station from a German one. Large through stations get nothing.

**If Network Rail refuses:** a larger extra for Great Britain's 28 large stations only, as our own judgement. That breaks "one rule for all countries", so the owner decides.

Not measured: Friday to Sunday, journeys between countries, other countries.

## Joining with Ireland

Made with `link_pair.sh`, command in `LINKS.md` under "Across the sea". The result is in `country-data/great-britain/link-ireland/` and belongs to exactly these service days of both countries (`built-for.json`). The country that stands later in `countries.json` holds the link.

- **Check-in of the ships** stands in `countries/ship-check-in.json` and is put in by `prep/ship_check_in.py`: 40 minutes at Holyhead and Dublin, 30 at Fishguard, Rosslare, Cairnryan and Belfast, 45 at Harwich and Hoek van Holland, from Stena Line's page. Network Rail's file does not tell Irish Ferries from Stena, so the 40 minutes are assumed for its ships. NorthLink's ships have no rule: the file already has their time.
- **Ships, each way per day:** Dublin Port Terminal 1 to Holyhead 2, Terminal 2 to Holyhead 4, Rosslare to Fishguard 2, Belfast to Cairnryan 1. They are in Great Britain's own timetable, whole.
- **Walks:** 86 footpaths (both directions counted) between stops of the two countries: at the ports from the quay to the stops of the Irish buses, and in Ayr. 188 tiles get a stop of the other file in their list, near the Irish ports and in Ayr.
- **The coach Belfast to Glasgow** (Ulsterbus 923, three a day each way with the ship) stays whole. Two trips a day that only run inside Scotland are dropped by the general rule, because Great Britain's file does not know them.
- Five stations are the same in both countries: two at Port Rodie (Stranraer), Stena Terminal, Buchanan Bus Station, Rosslare Europort.
- **Saturday:** Great Britain shows 9 January, Ireland 2 January. The coach is Ireland's, the ships are Great Britain's, so no trip is put together from two dates.

## Joining with France

Made with `link_pair.sh` in about six minutes, command in `LINKS.md` under "Across the sea". France stands later in `countries.json`, so the result is in `country-data/france/link-great-britain/`. It holds for exactly the days it was made from (`built-for.json`); when the days of either country change, run it again.

- **Eurostar comes from France's file alone** (`LEFT_OUT` in `read_network_rail.py` keeps operator ES out here): on a weekday 12 trains each way Paris, 5 Amsterdam, 3 Brussels, all to St Pancras, none to Ebbsfleet or Ashford. The rule takes France's station for "London St Pancras International LL" (117 m); the main station (202 s) and King's Cross (419 s) are a footpath away, as in Britain's own data.
- **No trip is in both files**, so none is replaced or dropped, and `countries_lost.py france great-britain` ends with 0.
- **Coaches (FlixBus) come from Britain's file alone;** France's has none. They stop at Calais, Dunkerque, Lille, Paris Bercy and Disneyland. The paths around Paris are in `country-data/great-britain/border-strip-paris.bin` (25 km around both stops, OpenStreetMap extract of Ile-de-France, openstreetmap.fr, 17 December 2026, ODbL).
- **Ships (France's file):** Portsmouth, Poole and Newhaven. Poole has no stop within the 500 m of an ordinary footpath, so it stands in `countries/terminals.json`.
- **Not joined:** France's ships to Rosslare. Its position there lies in the village, about 950 m from the quay and 1.5 km on foot from the station. It has to be corrected in France's data; then Ireland and France can be joined.
- **Check-in** of Eurostar (30 minutes) and France's ships stands in France's files.
- **Licence:** the link holds station pairs and walks made from France's timetable, so it is offered under ODbL 1.0 like France's own data.
- **In the page** (local copy of the live site, phone size, weekday, average with waiting): Paris - London 197 minutes, London - Paris 194, Paris - Manchester 368, Paris - Edinburgh 546, London - Lille 190. No tile gets slower from Paris, London, Calais or Portsmouth (`slower_tiles.js ireland,france,great-britain`).

## For the joins still to come

- **Germany:** 3 to 5 of Britain's coaches a day are in Germany's file too, from Dover on (London - München, Prague, Hamburg, Warsaw), at every shared stop to the minute. Without a link both stand side by side and nobody can change between them, so nothing is counted wrongly. A link would count them once and let the others be used from German stops. The same coach is one that matches at two or more stops at least 30 km apart, with at most two minutes' difference; trips 3 to 10 minutes apart are other lines.
- **Belgium and the Netherlands:** their files have none of Britain's coaches. The ship Harwich - Hoek van Holland, two each way per day, is in Britain's timetable, whole; its quay there was set by hand (51.9755, 4.1285).

## Files

`country-data/great-britain/built/`: stations, the four kinds of day, trip facts, change times (empty), `border-strip.bin` (paths within 25 km of 16 ferry ports, the list is in `build.sh`), `land.geojson` (without Northern Ireland). `country-data/great-britain/tiles/`: tiles, walks, footpaths. `country-data/great-britain/link-ireland/`: the link.

**The merged `timetable.zip` is not here:** it has 334 MB, over the limit of 90 MB per file. For joining it is not needed: `countries/british-isles/unpack_days.py` gives back the files the joining reads, byte for byte (checked for all nine).

## Building it again

Raw files in `data/great-britain/raw/{regions/<region>/feed.zip, bus/all.zip, network-rail/schedule.cif.gz, network-rail/naptan.csv}` and `data/osmraw/{uk.osm.pbf, kontur_GB.gpkg, kontur_IE.gpkg, ireland.osm.pbf}`. Then `countries/british-isles/build.sh ireland outline`, `countries/british-isles/build.sh great-britain`, and the links as in `LINKS.md`. It needs about 9 GB of memory. `test_network_rail.py` tests the reading of the schedule file with a made-up timetable.
