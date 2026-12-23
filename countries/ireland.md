# Ireland with Northern Ireland

Prepared on 22 December 2026. Complete but for the trains of Northern Ireland. All sources are cleared for publishing.

## Sources (all read on 22 December 2026)

| What | File | Publisher and licence | Credit and duties |
|---|---|---|---|
| All buses, trams, trains of the Republic (with Belfast-Dublin, 15 trains each way on a weekday) | `https://www.transportforireland.ie/transitData/Data/GTFS_All.zip` | National Transport Authority, CC BY 4.0 (stated on the publisher's data page and on data.gov.ie) | Name the source, link the licence, say that the data was changed |
| Buses, coaches and Glider of Northern Ireland | `https://www.transportforireland.ie/transitData/Data/GTFS_NI.zip` | Same publisher and licence. **The same timetable** is on OpenDataNI (admin.opendatani.gov.uk: "Metro and Glider" and "Ulsterbus and Goldliner", TransXChange of 11 November 2026) from Translink under the Open Government Licence v3.0 | "Contains public sector information licensed under the Open Government Licence v3.0" |
| Island and river ferries, the Dursey cable car | `https://www.transportforireland.ie/transitData/Data/GTFS_Ferry_Cable_Flight.zip` | As the first | As the first. Flights and trips on demand (TFI Anseo) are left out |
| Walking paths, outline, water | openstreetmap.fr extracts of Ireland and the United Kingdom, 21 December 2026 | OpenStreetMap contributors, ODbL | |
| Residents | Kontur Population, files IE and GB | Kontur, CC BY 4.0 | |

- **Not share-alike.** An earlier list said CC BY-SA 4.0; at the source it is CC BY 4.0. Share-alike would have meant that our files made from it must carry the same licence. That does not apply.
- **Same timetable, measured:** 16,539 of the 16,726 trips in `GTFS_NI.zip` have the same line, first stop and start in the OpenDataNI files. The others looked at are night journeys, written as 24:45 in one and 00:45 in the other.

## Gaps

- **Trains of Northern Ireland** (Bangor, Larne, Portadown, Derry/Londonderry): the only open timetable (OpenDataNI, Open Government Licence) ran out on 13 December 2026, so it is left out. To check: whether a new one has appeared at `https://admin.opendatani.gov.uk/dataset/nir20160126v2`. Until then travel times there are upper limits, and nearest train stations are those of the Dublin-Belfast line.
- **Ferries abroad** are in none of the files. Those between Dublin or Rosslare and Wales, and one between Belfast and Cairnryan, come with Great Britain (`countries/great-britain.md`). Missing: ships from Cork, Larne and Rosslare to France and Spain, Belfast to Liverpool and Heysham, and most ships Belfast to Cairnryan.
- **Platforms:** the source names none; every station is one stop. The numbers are therefore in `platform_counts` in `countries.json` (looked up on 22 December 2026). Connolly 7, Heuston 9 and Pearse 2 are from Wikipedia, as shown in search results (its pages did not answer directly; for Heuston OpenStreetMap has only platforms 1 to 8). The others are the platform numbers in OpenStreetMap, for Cork at least 6. The remaining stations with 150 or more trains are stops on the Dublin coast line without platform numbers there; they are not entered.
- **No station reaches the class "large" even so** (at least 8 platforms and 150 trains): Connolly has 447 trains on a weekday but 7 platforms, Heuston 9 platforms but 148 trains. A change between trains takes 5 minutes everywhere. The limits were not bent for Ireland.
- The source gives no change times of its own.
- Four stops lie in Scotland (Stranraer, Cairnryan, Ayr, Glasgow), served by coaches from Belfast that use the ferry. The trips are kept whole; these stops have no walking paths here.

## Days

Thursday 7, Friday 8, Saturday 2 and Sunday 3 January 2027, the first choices. `prep/check_closures.py` on the full train timetable: 0.00% of the train calls missing on each of them, no station short. The Christmas school holidays should be over by the Thursday; the timetable shows no difference to later weeks. Saturday 30 and Sunday 31 January have works on the coast line in Dublin and must not be used.

**Lines without a trip on that Thursday:** 24 lines run on another Monday, Tuesday or Thursday only, or begin a week later (Corduff Travel 945 and 947 in Mayo, Michael Moran 968, Local Link 468, 287b and AI06 to AI12, Bus Éireann 109D, 110D and 465, some extra buses in Belfast). The weekday takes their trips of 14, 11 or 12 January, the first of these days on which they run: 65 trips (`other_weekdays` in `load_files.py`). Lines that run only on Wednesdays (593) or only at the weekend (Kearns 844) stay out.

**Towns with little service:** Letterkenny, Ballina, Castlebar, Mallow, Gorey, Dungarvan, Arklow, Midleton, Enniscorthy and Newbridge have between 88 and 297 trips on the weekday, and nearly as many on Friday. No line of the file ends at New Year without a successor. So nothing is lost on the way; the source simply has few stops there.

## Trips and stations

| | Mon-Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Trips | 34,076 | 34,258 | 26,640 | 18,178 |
| Bus and coach | 31,087 | 31,317 | 24,865 | 16,764 |
| Tram | 1,536 | 1,536 | 636 | 532 |
| Train | 880 | 883 | 646 | 437 |
| Ferry | 456 | 470 | 441 | 393 |
| Cable car | 52 | 52 | 52 | 52 |
| Hops | 1,058,320 | 1,063,175 | 837,788 | 573,501 |

17,938 stations, 152 of them with trains. Copies taken out: 159, 161, 98 and 25 trips.

Trips that call in an area, weekday and Sunday: Dublin 15,280 / 9,632; Belfast 4,920 / 1,431; Cork 2,450 / 1,437; Galway 1,112 / 744; Limerick 1,082 / 783; Derry/Londonderry 977 / 278; Waterford 661 / 510; Mayo and Sligo 599 / 489; northern Donegal 452 / 251; Kerry and west Cork 385 / 304.

## Clock

The published times are local time (`agency_timezone` says Europe/London, the same clock as Dublin). `timetable.zip` keeps them. All `.bin` files are on the German clock: one hour more on every time. No start becomes negative by that, so no trip changes its day. `time_zone` in `countries.json` is Europe/Dublin.

## Tiles and walks

- 120,547 coarse tiles (resolution 8) and 315,784 fine ones (resolution 9, where at least 20 people live in the coarse tile). 7,045,495 residents.
- **Homes on the shore count** (added on 23 December 2026): 1,687 coarse tiles have their centre in the sea but residents on land, 75,388 of them, for example in Galway and on Dublin Bay.
- 1,513 tiles of open water left out, Lough Neagh with them.
- **35,721 coarse tiles have no residents, 34,377 of them also no stop within 15 minutes on foot (1.2 km).**
- **Stops a tile lacked** (`walking/missing_stops.sh`, 10 rounds) are added: residents in tiles 10 minutes or more slower than the next tile plus the way there, for an average place, 1,420,000 → 18,000. Walks 2.66 → 3.47 million, files 12 MB.
- 72.8% of the residents of the fine tiles live within 15 minutes on foot of a stop.
- **Islands** (tables renewed on 23 December 2026; station numbers unchanged): walks over the sea are left out. 232 coarse tiles with 1,206 residents have no walk to any stop, mostly because their island has none. Long Island, Whiddy Island, Inishturk and Inis Bigil have small path networks of their own, which now count, so their people reach the ferry quay.
- **45 inland stops**, Limerick Junction and Edgeworthstown stations among them, lay 500 m to 1.8 km from the nearest large piece of the path network, because the road beside them is not open to walkers in OpenStreetMap. No path led to them. They now have a link of 1.25 times the straight line (`walking/connect_stops.py`).
- Walks to the nearest train station have no limit in distance. Those of 18.2 hours or more, which the file cannot hold, are left out (28,171).

## Checks

- 180 random trips for each kind of day (60 from each file), 720 in all, compared call by call with the published files by a separate reader (`countries/british-isles/check_trips.py`): station, arrival, departure and day of operation agree in all 720. (Before the repairs named below.)
- Walking tables: `walking/check_tables.py` finds no problem; an independent search on 60 random tiles gives the same 448 entries, no mismatch.
- Every service day fits its trip facts and the station numbers; the border strip unpacks again (2,266,238 nodes).
- **Wrong stops and impossible times:** `countries/ireland-repairs.json` corrects or leaves out 17 of them, on about 40 trips (`prep/repair_stops.py`), each with its reason. St Fanchea's College (Enniskillen), 77 km from its place in the source, and Tamlaght Road End keep their station numbers but nothing stops there any more. `checks/wrong_stations_live.py` then ends with 0 open and unexplained.
- Not checked: against a journey planner; whether single published times are right.

## Files

`country-data/ireland/built/`: stations, the four kinds of day, trip facts, change times (empty), `border-strip.bin` (paths within 25 km of the ports Dublin, Rosslare, Ringaskiddy, Belfast and Larne), `land.geojson`, `timetable.zip` (the merged timetable, with `source_file` and `source_trip_id` in `trips.txt`). `country-data/ireland/tiles/`: tiles, walks, footpaths.

The two parts of the island are one country here because Kontur's tiles on the border belong to both and many buses cross it.

## Building it again

Put the files into `data/ireland/raw/{all/all.zip, ni/ni.zip, ferry/ferry.zip}` and `data/osmraw/{ireland.osm.pbf, uk.osm.pbf, kontur_IE.gpkg, kontur_GB.gpkg}`, then
`countries/british-isles/build.sh great-britain outline` and `countries/british-isles/build.sh ireland`.
