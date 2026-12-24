# Train stations on the right side of the fence

**The mistake.** The walking tables tie every station to the one path that lies nearest to its point in the timetable. A train station's point often lies on the tracks, and the nearest path may be behind a fence. Platforms are not paths for us, so they do not help. On the live map a tile 300 m from Berlin Südkreuz has a walk of 20 minutes to the station. In Bebra the way from the train to the bus stop, 69 m, takes 11 minutes.

**The remedy, two steps:**

1. `platforms.patch` for `walking/src/bin/extract_walk_graph.rs` (branch common-rebuild at abb8b480): platforms and indoor corridors count as paths. A new file `platforms.bin` in the graph folder lists the platforms of trains.
2. `station_points.py <graph folder> <stations input> <new stations input>`, between `make_station_input.py` and `build_walking_tables`: all platforms within 150 m of a train station decide together. The station moves to the point whose walks come nearest to the average over the platforms. For walking only; the page keeps its points.

Germany, map file (OpenStreetMap, ODbL, © OpenStreetMap contributors) of 24 December 2026, stations of the live version. Extracting takes 169 s instead of about 145, step 2 takes 47 s.

**Tested on points that did not choose** (6,178 stations with a platform that streets reach; streets 200 to 800 m away, half of them to choose, the other half to test; compared with the average over the platforms; first version of the program):

| | Today | Platforms as paths only | Both steps |
|---|---|---|---|
| Average difference of a walk | 49 s | 42 s | 8 s |
| Stations whose walks are over 2 minutes too long on average | 88 | 42 | 1 |
| Stations over 2 minutes too short | 157 | 137 | 1 |

No station got worse by more than 30 seconds; 296 got better by more than 2 minutes.

**With the real builder** (final programs; `build_walking_tables` for all 113,555 inhabited tiles within 1 km of a train station, 26.5 million residents; same map file before and after). Walk to the nearest train station:

| Wrong today by more than | too long, residents | too short, residents |
|---|---|---|
| 1 minute | 2,387,000 | 5,547,000 |
| 2 minutes | 838,000 | 1,407,000 |
| 5 minutes | 163,000 | 28,000 |
| 10 minutes | 23,000 | 1,200 |

Most residents with over 5 minutes too much: Lübeck Hbf, Rostock Hauptbahnhof, Frankfurt Südbahnhof, Neulußheim, Hamburg-Neuwiedenthal, Berlin Südkreuz, Leipzig-Connewitz. 5,345 of 8,242 train stations move (about 1,000 of the 8,242 lie abroad, outside the map file).

**What to know before using it**

- "Right" means the average over the middles of the platforms on the open map. Nobody walked it. Where the map lacks a passage, the new walk can be too long: the walk between Frankfurt airport's Terminal 1 and its Skytrain stop grows from 27 to 439 seconds, and from Köln/Bonn airport's Terminal 1 to its station it is probably too long as well (438 seconds in the version before the last). Read the list of walks that grow by over 5 minutes (30 of 68,286 between stops and train stations).
- On average the walks to trains get 16 seconds longer, because they now lead to the platform and not to the edge of the station.
- 500 m is the limit for changes on foot, so 5,112 changes with a train station drop out and 2,748 come in. That was without the lines that allow up to 1,000 m.
- Not run: whole tables with all later steps, the travel times on the map, links between countries, other countries. The same mistake must be expected there, since the rule is the same.
- Stops of buses and trams are not moved; 97% of the changes between them stay to the second.
