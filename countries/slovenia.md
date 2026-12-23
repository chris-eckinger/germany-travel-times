# Slovenia

**State on 23 December 2026: finished.** Trains and regional buses of the whole country in one file. **City buses of Ljubljana, Maribor and some other towns are missing;** the page says so.

## Source and licence

`https://dujpp.si/gtfs/dujpp-ijpp.zip`, publisher DUJPP (IJPP), version 261222, licence **CC BY-SA 4.0**. The [national access point](https://www.nap.si/en/datasets_details?id=6fc3966a-5e3f-cf10-1df3-70d3af14d03d) names this address and this licence on one page (read on 22 December 2026). The site shows programs a browser check, so a person saves the file; for the build it goes to `data/slovenia/raw/timetable.zip`.

**Which file has which licence** (decision of 23 December 2026, `DECISIONS.md`):

| Files | Licence | Credit |
|---|---|---|
| Timetable and stations: `built/`; the joined trips and station pairs with Germany: `link-germany/link-weekday`, `-friday`, `-saturday`, `-sunday`, `link-stations`; every later group of countries with Slovenia in it | CC BY-SA 4.0 | "Timetable: DUJPP (IJPP), CC BY-SA 4.0, changed: four sample days, stops merged into stations, trips joined with the German timetable (DELFI, CC BY 4.0)" |
| Tiles, walks and footpaths: `tiles/`, `link-germany/link-tiles`, `link-footpaths`, `link-ticket-*`; the outline | ODbL 1.0 | "© OpenStreetMap contributors"; residents: Kontur Population, CC BY 4.0 |

City files without a stated licence (Ljubljana, Maribor, Celje, Kranj, Murska Sobota, Ptuj, Koper, Novo mesto, Velenje, Postojna, Sevnica) are not used.

## Result

| | Mon–Thu | Fri | Sat | Sun |
|---|---|---|---|---|
| Date | 7 Jan 2027 | 8 Jan | 9 Jan | 3 Jan |
| Trips | 10,578 | 10,655 | 2,094 | 1,716 |

Saturday is 9 January because 2 January is a public holiday there. 5,335 stations, 266 of them train stations. 26,965 tiles and 83,195 small ones where people live. Of 2.12 million residents 56% live within 800 m of a stop, and 24,529 more than an hour's walk from one.

## Checks

- Every trip that runs on the four dates is there, none too many. 600 drawn at random (150 per kind of day) agree with the published file stop by stop, read by a script of its own.
- 40 walking lists against a plain search: 162 entries, no difference. Every tile has a train station in its list.
- With Germany: no ride lost, no walk across the border shorter than the straight line, no German tile slower starting from München.

- Walks chosen by line (`walking/README.md`), 23 December 2026, files in `country-data/slovenia/`: 693,975 walks from tiles before, 768,387 now, none with another time; 2,004 walks between stops before, 4,830 now. Tiles 2.65 MB before, 2.84 MB now. Left out: 77 walks across the water near Koper, from 17 tiles; 12 of these have walks over land instead, the other five have no residents. 40 tiles and 40 stations calculated again independently: no difference.
- The paths were taken from `country-data/slovenia/osm-walking.osm.pbf` of the branch `claude/country-romania-bulgaria-greece`, with the Italian ones near the border.
- Impossible times (`checks/wrong_stations_live.py`): none.
- `link-germany` was built with the walks before and is not in `country-data/slovenia/`; join again.
- Missing stops (`walking/README.md`), 23 December 2026, for the next update: 768,387 walks from tiles before, 960,462 now, none lost, none with another time; tiles 2.84 MB before, 3.31 MB now. Residents 10 minutes or more too slow against another tile plus the way there (12 random places, both directions): for an average place 169,000 before, 8,700 now; for at least one place 695,000 before, 119,000 now. The program counts everyone twice, in the coarse and in the fine tiles; these figures are halved. Not thinned yet. 25 of the added walks calculated again by another program: no difference. The link with Germany has to be made again.

## Gaps and limits

- **No way from Germany by train yet:** in the German file the international trains through Slovenia begin and end at the border near Jesenice; beyond it is Austria, which is not on the map. The coaches from Ljubljana to Rosenheim and further into Germany are there.
- The file has no change times, no platforms and no marks for stops where one may only get on or off. Ljubljana counts as a large station (12 numbered platforms on the map), all others as ordinary ones.
- One Saturday evening bus (line 56 to Šentjošt) jumps from 19:04 to 33:05 in the file, surely meant as 19:05. Published times are never changed, so it stays; it can only make a trip slower.
- No trip was compared with an official journey planner.
