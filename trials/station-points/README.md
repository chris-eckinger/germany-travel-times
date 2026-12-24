# Train stations on the right side of the fence

**The mistake.** The walking tables tie every station to the one path point that lies nearest to its point in the timetable. A train station's point often lies on the tracks, and the nearest path may be behind a fence. Platforms are not paths for us, so they do not help. On the live map a tile 300 m from Berlin Südkreuz has a walk of 20 minutes to the station.

**The remedy is one patch, `walks.patch`** (applies to common-rebuild at 34c6d1b7). For always-on-timetables at 05dc4191, which has its first version already, `houses-out-of-heights.patch` adds the rest:

1. *Platforms are paths* (`extract_walk_graph.rs`), indoor corridors too. New file `platforms.bin` in the graph folder: the platforms of trains.
2. *Stairs that end on a platform are joined to it* (same program). On the map they often stop on the platform's area without sharing a point with its outline. Without this step Berlin Schichauweg got 4 minutes worse. Germany: 1,381 ends.
3. *A better point* (`station_points.py`, new): all platforms within 150 m of a train station decide together. The station moves to the point whose walks come nearest to the average over the platforms. Writes `stations.walk.bin` beside `stations.raw.bin`; `make_station_input.py` takes the positions from there, for borders too, and stops if that file is older than the stations. The page keeps its points.
4. *The slope rule* (`add_slopes.py`): the factor fitted to recorded walks instead of Tobler's rule, which adds nearly twice too much (`trials/what-slows-a-walk`). It also works in parts now: for all of Germany the program was killed at 15 GB of memory. Same result to the byte on a small graph. *Houses are taken out of the heights first*, see below.

Order: `extract_walk_graph`, `add_slopes.py` (where there are height tiles), `station_points.py`, `make_station_input.py`, `build_walking_tables`. `build_country.sh`, `build_country_alone.sh` and the commands in `walking/README.md` have it. The walking graph has to be extracted anew; an old one has no `platforms.bin`, and then every station keeps its point.

Time for Germany: extracting about 215 s (other work ran beside it; about 145 s before), slopes 51 s, station points 45 s.

## All live countries, one rule

Map: OpenStreetMap, ODbL, © OpenStreetMap contributors, edition of 24 December 2026. Stations, tiles and residents of the live version. Every inhabited small tile within 1 km of a train station; walk to its nearest train station; "right" is the average over the middles of the platforms within 150 m. Residents whose walk is too long or too short:

| Country | Stations, of them with platforms that paths reach | Residents, 1,000 | Today: over 2 min too long / too short | over 5 min | After: over 2 min | over 5 min |
|---|---|---|---|---|---|---|
| Germany | 7,014 / 6,132 | 24,905 | 819,700 / 1,209,600 | 159,800 / 20,500 | 16,600 / 49,400 | 0 / 120 |
| Great Britain | 2,578 / 2,125 | 15,345 | 300,600 / 1,240,800 | 56,500 / 45,200 | 13,600 / 33,600 | 2,900 / 5,900 |
| France | 3,194 / 2,242 | 10,475 | 262,300 / 1,730,800 | 29,200 / 80,500 | 8,400 / 28,800 | 1,000 / 730 |
| Spain | 1,625 / 585 | 3,692 | 144,900 / 592,000 | 46,800 / 85,200 | 1,800 / 2,100 | 0 / 10 |
| Czechia | 2,464 / 2,086 | 2,900 | 108,600 / 191,900 | 31,000 / 8,000 | 2,400 / 11,500 | 0 / 220 |
| Netherlands | 403 / 400 | 2,736 | 67,300 / 369,000 | 17,600 / 6,600 | 1,500 / 11,500 | 0 / 0 |
| Belgium | 557 / 535 | 2,313 | 110,600 / 497,900 | 16,300 / 18,300 | 4,400 / 11,900 | 30 / 1,000 |
| Sweden | 572 / 469 | 1,526 | 81,600 / 268,900 | 9,400 / 42,700 | 510 / 5,100 | 0 / 200 |
| Slovakia | 707 / 486 | 1,040 | 169,500 / 194,500 | 57,600 / 37,200 | 7,000 / 6,500 | 2,000 / 1,000 |
| Denmark | 377 / 361 | 851 | 12,500 / 85,000 | 2,500 / 520 | 230 / 390 | 0 / 0 |
| Norway | 309 / 302 | 773 | 20,800 / 80,700 | 2,200 / 3,300 | 300 / 2,000 | 0 / 0 |
| Ireland | 152 / 146 | 736 | 14,800 / 88,400 | 5,700 / 130 | 0 / 30 | 0 / 0 |
| Finland | 192 / 183 | 505 | 43,600 / 37,000 | 9,100 / 2,500 | 3,400 / 1,900 | 0 / 0 |
| Slovenia | 266 / 219 | 456 | 18,100 / 23,800 | 4,400 / 6,800 | 20 / 180 | 0 / 0 |
| Latvia | 134 / 110 | 287 | 15,300 / 21,400 | 4,900 / 0 | 180 / 3,600 | 0 / 0 |
| Estonia | 105 / 99 | 254 | 10,000 / 5,700 | 1,300 / 210 | 380 / 0 | 20 / 0 |
| South Tyrol, Trentino | 127 / 96 | 253 | 2,700 / 59,600 | 730 / 0 | 20 / 0 | 0 / 0 |
| Luxembourg | 68 / 63 | 203 | 2,900 / 1,600 | 0 / 0 | 0 / 170 | 0 / 0 |
| Lithuania | 113 / 71 | 107 | 1,100 / 9,600 | 410 / 0 | 0 / 410 | 0 / 0 |
| **All** | 20,957 / 16,710 | 69,356 | **2,207,200 / 6,708,200** | **455,300 / 357,600** | **60,800 / 169,100** | **6,100 / 9,200** |

Cyprus and Iceland have no train stations. In 4,247 stations no platform is on the map, or no path reaches it: they keep today's point and are not judged (in Spain nearly two thirds). For Germany the real table builder gave nearly the same numbers with the first version (838,000 / 1,407,000 over 2 minutes).

Steps 1 and 3 were also tested on points that had not helped to choose (Germany, half of the streets to choose, the other half to test): average difference 49 s today, 8 s after.

## What stays wrong

Large stations (152 with at least 1,200 calls a day): the largest average difference left is 76 s. The first 20: Frankfurt Konstablerwache 76, Berlin Wittenau 74, Örebro 67, Berlin Lichtenberg 42, Ludwigsburg 41, Helsingborg 38, Leverkusen Mitte 35, Mainz Hbf 35, Mannheim Hbf 32, Nürnberg Hbf 32, Berlin Ostbahnhof 31, Berlin Adlershof 29, Berlin Neukölln 28, Mülheim Hbf 28, Berlin Jungfernheide 27, Berlin Treptower Park 27, Lille Pont de Bois 27, Kassel Hbf 26, Paris Châtelet–Les Halles 26, La Défense 25.

Ten looked at one by one on the map data (platforms, stairs, levels): the first seven, Mainz, Nürnberg and Karlsruhe Hbf (forecourt), which was among the first 20 before step 2:

- *Platforms far apart:* the walk between two platforms takes up to 193 to 511 s. One point cannot suit all; in Berlin Wittenau, Berlin Lichtenberg, Ludwigsburg, Mainz and Nürnberg no other single point would do more than 5 s better.
- *Konstablerwache, Örebro, Helsingborg:* another point would be 17 to 36 s better. Looking through more points brought nothing over whole countries (Germany 9.1 to 8.9 s), so it stays.
- *Leverkusen Mitte, Lichtenberg, Karlsruhe, Mainz:* some platforms, mostly of buses, are drawn without any path to them.

Of all 16,426 judged stations with at least five tiles around, 31 stay over 90 s. Nearly all have two platforms on the two sides of the line and a crossing far away, for example Burscough Bridge (418 s), Knutsford, Guide Bridge, Piešťany. That needs a point per direction, not a better one.

**Is a longer walk a real way round, or a hole in the map?** In Germany walks grow by over a minute on average at 744 stations. At 444 of them today's point already lies at one platform; what is added is the way along it or to the others. At 204 a track, building, fence or water lies between. At 96 (11% of the residents around those stations) nothing is drawn between: there the map may lack a path, for example Berlin Buckower Chaussee. Known from before: Frankfurt airport Terminal 1 to its Skytrain stop, Köln/Bonn airport. `keep_earlier_walks.py` needs `--network` then (always-on-timetables from 2cebaf99): it times the walks that come back on the new paths. With `--same-paths` it would put wrong short ones back.

## Buses and trams

The same mistake is there, but rare. Of 19,832 stops drawn at random in Germany, for 1.2% the chosen path point and the nearest spot on any path are over 2 minutes of walking apart, for 0.3% over 5 minutes. (Among train stations about 4% are over 2 minutes wrong.) Typical: the stop lies on a road with few points, and the nearest point belongs to another path, as at Grünwald Isarbrücke.

Tying stops to the nearest spot of a way instead of the nearest point was tried and is **not** better: judged by the drawn platform of 7,401 stops, 3.7% over 2 minutes wrong instead of 3.2%. Platforms as paths (step 1) help a little: 13 of 6,479 stops better by over 2 minutes, none worse. In all of Germany 2,056 of 238,918 stops get another point; for 131 the two are over 2 minutes apart, and which one is right was not checked. No extra step for buses is suggested.

## Berlin from start to end

Both tables with the real builder, the live timetable and the live engine; 7,681 small tiles inside the city limits; seen as on the page at the start (from the place, Monday to Thursday, morning and evening twice).

- 37 homes drawn at random by residents: **3.2% of the tiles get another colour** (1.1 to 8.1%). 22% change by a minute or more, 3.8% by two or more, 0.2% by five or more. On average 0.3 minutes longer.
- A place at Südkreuz: 68% of the tiles change colour, 9 minutes shorter. Hauptbahnhof 11.5%, 1.2 minutes longer. Alexanderplatz 3.3%.
- Seen from the middle one of the 40 places, 51 tiles (21,000 residents) get at least two minutes faster, around Südkreuz, Grunewald and in the far south-east, and 46 tiles (18,000 residents) at least two minutes slower.

So the average picture hardly changes, but some neighbourhoods do a lot.

## Houses in the heights

The heights are those of the surface, so a dense, flat city looks hilly. Remedy in `add_slopes.py`: every point gets the lowest height within a square of 150 m, then the highest of these within the same square. What is narrower goes (houses), hills stay. How much longer all ways within 1 km of a centre get, and in brackets how far the factor of an edge is off on average:

| Centre | Official ground | Before | After |
|---|---|---|---|
| Munich | 0.2% | 1.3% (1.37) | 0.3% (0.43) |
| Augsburg | 0.5% | 1.1% (1.37) | 0.2% (0.65) |
| Nuremberg | 1.5% | 1.3% (1.84) | 0.6% (1.43) |
| Würzburg | 0.7% | 1.2% (1.19) | 0.6% (0.73) |
| Füssen | 6.3% | 7.7% (6.34) | 5.1% (6.29) |
| Hamburg | | 2.3% | 0.9% |
| Leipzig | | 2.2% | 0.7% |
| Cologne | | 2.2% | 0.5% |
| Wuppertal | | 5.7% | 4.6% |

The single edges come nearer to the ground in all five; in three the sum is now a little low instead of too high. Ten other treatments were compared: the lowest height alone flattens hills more (Füssen 3.7%), and "no slope where the ground is flat" leaves more of the houses. With the finished program in whole tiles: Hamburg 1.2%, Leipzig 0.7%, Wuppertal 4.6%, Füssen 5.0%, Munich 0.2%, Cologne 0.5%.

Ground: Bayerische Vermessungsverwaltung (www.geodaten.bayern.de), digital terrain model 1 m, CC BY 4.0, only compared with. Surface: Copernicus GLO-30.

## Not run

A whole country with all later steps, the walks across borders, fine tiles outside Berlin. "Right" is the open map, nobody walked it. Changes on foot are limited to 500 m, so some between stop and train drop out and others come in.
