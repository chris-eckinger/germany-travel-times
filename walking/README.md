# Walking tables on real OpenStreetMap paths

This folder builds the two walking tables of `TECHNICAL-NOTES.md`, section 4.6:

1. for every tile its **access list**: every station within 800 m on real paths and, for each of the four kinds of day among the stations served on it, the 3 nearest beyond that and the nearest train station;
2. for every station its **footpath neighbours** within 500 m on real paths;
3. since 23 December 2026, farther stops and footpaths **chosen by line** (next section). The figures further down are from before that.

`SPEC.md` ranks above this file. Words such as tile and station are used as in `TECHNICAL-NOTES.md`, section 1. Every figure below comes from a run on 20 December 2026 on the cloud machine (4 cores, 15 GB); the command is next to it. The Germany tables were rebuilt that day with the choice per kind of day; the Frankfurt tables and the table of the 575 are from the first build, with one list for all days, and are kept as they were.

## Chosen by line

For any country, from its own files, in one command:

```
walking/walks_by_line.sh <built folder> <walk graph folder> <tiles.bin> <output folder> [--island-component-nodes 10 ...]
```

`<built folder>` holds the stations and the four service-day files (`data/<country>/built` or `country-data/<country>/built`), `<walk graph folder>` and `<tiles.bin>` are those the country's tables were built from before. Options a country used before stay the same. Then pack as before; `pack_own_tables.py` takes walks over open water out, the new ones too. `build_country.sh <country> walking` does the same by itself, links included.

- **Points where nobody may get on or off are left out** of the lists of the tiles. A stop counts as served on a kind of day only when somebody may get on or off there (`hop_flags`), not when a train merely passes.
- **Farther stops:** beyond today's list (all within 800 m, 3 beyond, the nearest train station) a tile gets, from near to far, every stop up to 2 km and every train station up to 4 km where a line calls that calls at no nearer stop of its list. Then, **while fewer than 20 lines call at its nearer stops, every such stop up to 4 km** comes on top, not only train stations (`--few-lines`, `--line-far-metres`).
- **Farther changes on foot:** up to 1,000 m instead of 500, by the same rule, kept both ways when one end needs them.
- **A line** (`station_lines.rs`) is a sequence of stations that a trip follows; it belongs to a busier one that shares at least half of its calls. Getting on, getting off, the four kinds of day, and with or without the Deutschlandticket count apart.
- Nothing that was in a list goes, except those points. They still served as a way: a walk may go on from there along one footpath. So the stops within 500 m of such a point come into the lists it was in; without that, one tile in Wernigerode became up to 5 minutes slower.
- A few values (0 to 202 of 39 million per place) still rise by a minute. That is the engine, not the tables: of two ways to continue it keeps one, and the parts for getting on (90, 120, 150 s) differ. Never more than one minute in eight places both ways; with equal parts none rises (two places, `trials/walks/real_tables.c`, measured before the 20 lines were added).
- `make_station_input.py stations` writes `<stations>.lines` beside the station list, and `build_walking_tables` stops when it is missing. So the **service days have to be built before the walks**. `--without-lines` gives the old tables, for comparing.
- Limits: `--line-metres`, `--line-train-metres`, `--line-footpath-metres`.
- Germany's mixed set (1,619,098 tiles) took 166 to 242 s and 4.5 GB beside other work, Finland 249 s and 1.2 GB, Luxembourg 1 s. The search from a tile now goes on for 100,000 nodes before the slow common search takes over (`--search-nodes`), which gave the same lists in Finland and Luxembourg and is much faster.
- Checked with `check_tables.py`, and with `check_against_plain_search.py`, which repeats the choice with a program of its own.

## Missing stops

A list that ends at a distance can lack the one stop that matters. The test: no tile may take longer than another tile plus the way there. In Norderney the lists held 20 bus stops and not the ferry quay, a walk of 20 minutes: who came on the last ferry had to wait for the first bus of the next morning. One command adds such stops, after the walks are built and before they are packed or linked:

```
walking/missing_stops.sh <built folder> <walk graph folder> <tiles.bin> <plain tables> <population.bin> <empty work folder>
```

- **How:** from 8 random places, in both directions, half of them on a Sunday, the finished times are spread from tile to tile along the paths (`--tile-ways`, `missing_stops.c`). A tile 5 minutes or more slower (mean of the day) than another tile plus the way there gets that tile's stops, the most helpful first, until it is within 2 minutes. The walk to each is then the exact one on the path map, however far (`--wanted-walks`). Five rounds, each with new places and the lists of the round before.
- A stop without a way on the path map is left out, and so is a walk of 18 hours or more. A tile that is joined to its path across water is still sorted out by the packing, as before.
- **No place is favoured:** the measure below uses places that chose nothing, and the remedy works about as well there.
- Nothing is taken out. The useless walks go afterwards, with `trials/useless-walks/`.
- **The engine:** it needs `engine/page_engine.c`, which not every branch has. Without it the script stops; then name a folder that has it: `ENGINE=<folder>`.
- **The same path map as before:** a country whose walks were calculated on a map joined with its neighbours' needs that joined map here and whenever the walks are built again. On its own map alone the walks and changes on foot abroad are lost (found with Switzerland).
- The live walks may come from another edition of the path map than the one on the machine: in Slovakia that alone made 7,400 walks slower and 5,700 faster. The live `border-strip.bin` can hold the whole map of the live version.
- `population.bin` of a country holds a split large tile beside its seven small ones. The large one counts as empty here, so nobody counts twice.
- `build_country.sh <country> walking` does it by itself after the run "own". It looks at the country's own stops only; for a border see below.
- Added walks have the kind 64 in `access_kind`.

Residents in tiles 10 minutes or more too slow (mean of the day; 12 other places, both directions), with `CHECK=1`:

| | for an average place | for at least one place | walks | time |
|---|---|---|---|---|
| Germany | 1,960,000 → 99,000 | 7,492,000 → 1,142,000 | 15.47 → 16.72 million, 14.47 without the useless ones | 10 minutes |
| Netherlands | 248,000 → 17,000 | 1,593,000 → 254,000 | 2.61 → 2.81 million, 2.31 without the useless ones | 1.5 minutes |
| Sweden, `ROUNDS=10` | 287,000 → 26,000 | 1,252,000 → 213,000 | 8.36 → 9.52 million, 7.51 without | 7 minutes |
| Finland, `ROUNDS=10` | 227,000 → 20,000 | 975,000 → 211,000 | 5.71 → 6.75 million | 5 minutes |
| Luxembourg | 6,100 → 300 | 60,800 → 6,100 | 146,000 → 158,000 | 6 seconds |
| Great Britain | 2,331,000 → 167,000 | 10,976,000 → 1,831,000 | 11.51 → 12.87 million | 11 minutes |
| Ireland, 10 rounds | 769,000 → 9,000 | 1,793,000 → 159,000 | 2.66 → 3.47 million | 4 minutes |

Netherlands and Sweden were tried with the country's own paths alone, from the published timetable files, not with the joint graph and without the ferries' connections (`connect_stops.py`).

**No limit for long walks.** The added walks are up to 9.4 hours long in Germany. Those over 2 hours help when somebody leaves home at night, or sets out in the afternoon and arrives after the last bus. Leaving out those over 2 hours saves 3% of the walks and leaves 822,000 residents too slow for an average place instead of 99,000; over 4 hours: 0.5% and 182,000.

"At least one place" depends much on which 12 places are drawn: an earlier run for Germany with other ones gave 6,898,000 → 779,000 (average place 1,984,000 → 85,000).

**Islands and the sea.** Two mistakes were made here on 23 December:

- *Another way of joining tiles to the paths.* Where the walks were made with `--island-component-nodes 10`, the step needs the same option: `WALK_OPTIONS="--island-component-nodes 10"` (`build_country.sh` takes it from `walking_options` in `countries.json`). Without it the tiles of small islands were joined to the mainland and got walks that do not exist: from Hjortø, Skarø and Drejø two hours "on foot" over open water. Wrong walks proven by their times: Finland 1,214, Estonia 19, Latvia 5; Lithuania had none, because the option changes no tile there. Now both scripts stop when a tile is not joined to the paths as in the tables.
- *Stops added to tiles already packed.* The step does not know the sea; `pack_own_tables.py` with the graph and the outline takes such walks out. Whoever adds stops to packed tiles skips that rule (Netherlands: 174 walks).

`check_sea_walks.py` finds walks of both kinds in packed tiles. Give it the path map of the whole country and an outline without holes for lakes (Finland's has them, there it counts every lake as sea).

**Lakes under the links of `connect_stops.py`.** An outline counts a lake as land, so a stop far from the paths could get a straight way across it. Name the map file and the finished folder as last arguments, then the program looks: Sweden 51 of 124 links led over more than 25 m of water, Finland 99 of 456. 31 and 59 go to another place on dry land now, 19 and 40 stay, because a bus gets to the stop by land. Only a ship stop without a dry way loses its link: Kungshättan in Sweden, none in Finland. It takes about two minutes, nearly all of it for reading the map file. For links of two countries, which have no water areas, `checks/links_over_water.py` names the straight ways over water, given the map files. Without these arguments everything is as before; the build scripts do not name them yet.

**From the ship to the train** (`harbour_walks.py`, second rule). Footpaths reach 1 km, a station can be a little farther from the landing. Every ship stop gets walks of up to 3 km on paths to stops of trains, trams and undergrounds, only for lines it does not reach on foot yet. Tried on the published files; the gain is the day mean (Monday to Thursday) over all residents, from and to places at up to 28 stops of those ships:

| | landings that gain a walk | new walks (both ways) | mean gain | residents with 5 minutes or more from at least one of the places |
|---|---|---|---|---|
| Finland | 7 of 204, nearly all in Helsinki | 182 | 0.29 minutes | 1,127,000 |
| Sweden | 31 of 310, Stockholm and Göteborg | 294 | 0.05 | 263,000 |
| Norway (path map not complete) | 6 of 846 | 18 | 0.04 | 113,000 |
| Denmark | 10 of 28, Copenhagen | 78 | 0.01 | 63,000 |

From random places nearly nothing changes (0.001 minutes or less). A leaner rule, only for landings without any train or tram within reach, gives nothing in Finland and a quarter in Sweden. No old walk changes. In Sweden 3 of 94 million day means got longer, by 5 seconds at most; the reason was not looked for.

**Along a border** (`missing_stops_link.sh`, in `build_country.sh` the last part of "walking", so also in `link_pair.sh`): the same step for one link. The two countries are joined as the page joins them (`web/countries.js`), the places lie half along the border and half anywhere in both countries, and what is found goes into `link-tiles.bin`. The files of the two countries are not touched.

- **First the countries, then the link.** Otherwise the link fills up with stops the countries lack at home. Germany with the Netherlands: 277,000 walks added with both countries as they were, 155,000 after the Dutch lists had the step, and still four of five lead to stops of the tile's own country, because the German lists had not had it yet.
- Result there (12 other places, 381,000 tiles with 19.8 million residents, Dutch lists repaired first): 10 minutes or more too slow for an average place 114,000 → 22,000, for at least one place 667,000 → 206,000. `link-tiles.bin` 0.3 → 0.9 MB. 3 to 4 minutes. Germany with Luxembourg, both countries as they were: 22,600 → 2,000 and 150,000 → 27,000, about a minute.
- Latvia with Lithuania, both as they were: 80,200 → 4,300 for an average place and 192,500 → 47,800 for at least one place, of 198,000 residents along the border. No tile there is joined to its path across the sea, so that rule has not had to act yet.
- The stops found abroad are mostly one to four hours away on foot (Aalten, Winterswijk, Venlo): they count at night and after the last bus.
- Where a walk might lead over the sea (`sea_border`), tiles that are joined to their path across more than 100 m of water get nothing. Sweden with Norway, both with the step: 16,500 → 13,900 for an average place and 57,700 → 40,100 for at least one place, of 2.1 million residents; 59,000 walks added, about 250 of them (3,000 residents) still doubtful, at narrow sounds. About 10,000 wanted stops per round lie outside the paths of the border strip and are left out.
- **Stops deep inside the other country** (`stops_beyond.py`, just before): the border strip ends 25 km behind the border, so 220 stops in the 55 pairs of December 2026 had no path (Kaunas and Linköping in Germany's file). They take over the walks of the country's own stop beside them, up to two hours. Checked on Sweden and Norway at 8 stops that do have paths: 149 of 149 real walks under an hour found, half of them at most 1.1 minutes too long, 99% at most 6. Stops without any stop within 500 m are named in the output and stay without walks.
- `walking_options` in `countries.json` names the island option for every country whose walks were made with it: it also counts for the joint run of its links.
- Only the two countries of the link are joined. A stop that helps by way of a third country is not found.

A rule without places was tried in Germany: up to 40 lines and 8 km instead of 20 and 4. It gives 25.8 million walks without the useless ones and, on the places of that earlier run, still leaves 4,834,000 residents too slow for at least one place.

## What is built

| Folder | Contents |
|---|---|
| `data/walking/germany/` | All of Germany: 537,215 tiles in 3 parts, footpaths for all 246,940 stations. Everything on real paths. |
| `data/walking/frankfurt/` | The 948 tiles of the old Frankfurt map, in the old map's order (tile *i* here is tile *i* there), and the same footpaths file. Built with `--one-list-for-all-days`: these are the tables of the Frankfurt comparison of step 1. |

Each of the two folders holds:

| File | Contents |
|---|---|
| `manifest.json` | Sources, settings, counts, and every container file with its size and SHA-256. |
| `containers/tiles-NNN.bin`, `containers/footpaths.bin` | For the website: the project's container format with deflated streams. Largest file: 5.4 MB. |
| `containers/tiles-NNN.raw.bin`, `containers/footpaths.raw.bin` | The same streams, not compressed, for native programs. Largest file: 13.1 MB. |
| `plain/tiles-NNN.bin`, `plain/station_footpaths.bin` | The same numbers as plain binary files, as the Rust program writes them. |
| `plain/summary.json` | Settings and counts of the run. |
| `plain/measure_tile_station.bin`, `plain/measure_tile_tile.bin` | Measurements for the detour factor (see below). |

Station numbers are those of `data/built/native/stations.raw.bin` (`prep/README.md`). `manifest.json` records the SHA-256 of the stations file the tables were built for. `footpaths.bin` keeps the three streams of the stand-in file from `prep/`, so it can replace it.

## Commands

Run in the repository folder. Needs Rust (cargo), Python 3 with `numpy`, `h3`, `shapely` and `duckdb`, the stations file from `prep/`, 8 GB of disk and 9 GB of free memory.

```
mkdir -p data/osm data/walking/work
curl -L -C - --retry 50 --retry-delay 5 --retry-all-errors -o data/osm/germany-latest.osm.pbf \
    https://ftp5.gwdg.de/pub/misc/openstreetmap/download.geofabrik.de/germany-latest.osm.pbf
sha256sum data/osm/germany-latest.osm.pbf > data/osm/germany-latest.osm.pbf.sha256
(cd walking && cargo build --release)

# 1. Walking graph, outline of Germany (relation 51477) and coastline. 2 minutes, 3.4 GB of memory.
walking/target/release/extract_walk_graph data/osm/germany-latest.osm.pbf data/osm/walk_graph 51477

# 2. Tile lists and the station list.
python3 -I walking/make_tiles.py germany data/osm/walk_graph 51477 data/walking/work/tiles_germany.bin data/walking/work/germany_land.geojson
python3 -I walking/make_tiles.py frankfurt ../old-frankfurt-repository/artifacts/map.html data/walking/work/tiles_frankfurt.bin
python3 -I walking/make_station_input.py stations data/built/native/stations.raw.bin data/walking/work/stations_input.bin

# 3. The tables. Germany: 5.3 minutes and 8.9 GB of memory. Frankfurt, with one list for all days as in step 1: 2 minutes and 5.0 GB.
walking/target/release/build_walking_tables data/osm/walk_graph data/walking/work/tiles_germany.bin \
    data/walking/work/stations_input.bin data/walking/germany/plain --tiles-per-part 200000
walking/target/release/build_walking_tables data/osm/walk_graph data/walking/work/tiles_frankfurt.bin \
    data/walking/work/stations_input.bin data/walking/frankfurt/plain --tile-pair-metres 5000 --one-list-for-all-days

# 4. Containers and manifest.
python3 -I walking/package_tables.py data/walking/germany/plain data/built/native/stations.raw.bin data/osm/walk_graph \
    "OpenStreetMap boundary relation 51477 (Deutschland) from the same extract, minus the sea as drawn by the OpenStreetMap coastline; ODbL, © OpenStreetMap contributors" data/walking/germany
python3 -I walking/package_tables.py data/walking/frankfurt/plain data/built/native/stations.raw.bin data/osm/walk_graph \
    "the 948 tiles of the old Frankfurt map (artifacts/map.html of the old repository), in the order of the old map" data/walking/frankfurt

# 5. Checks.
python3 -I walking/check_tables.py data/walking/germany/plain data/walking/work/stations_input.bin
python3 -I walking/check_tables.py data/walking/frankfurt/plain data/walking/work/stations_input.bin
python3 -I walking/check_against_plain_search.py data/osm/walk_graph data/walking/germany/plain data/walking/work/stations_input.bin 40 7
python3 -I walking/check_against_plain_search.py data/osm/walk_graph data/walking/frankfurt/plain data/walking/work/stations_input.bin 25
```

Put `python3 walking/run_measured.py` in front of a command to get its run time and peak memory.

After a new timetable feed, repeat steps 2 to 5 (the station numbers change). After a new OpenStreetMap extract, repeat everything.

| File | What it does |
|---|---|
| `src/bin/extract_walk_graph.rs` | Reads the extract three times on all cores; writes the graph, the outline ways and the coastline. |
| `src/bin/station_lines.rs` | Which lines call at which station, and where nobody may get on or off. |
| `src/bin/build_walking_tables.rs` | Snaps tiles and stations to the graph, searches the shortest paths, writes the plain tables. |
| `src/lib.rs` | Flat binary arrays, the graph, distances, the grid for nearest-point searches. |
| `make_tiles.py` | The tile list: the old Frankfurt tiles, or all tiles of Germany. |
| `make_station_input.py` | The station list from the stations file of `prep/`. |
| `package_tables.py` | Containers and manifest. Uses `prep/container.py`. |
| `read_tables.py` | Reads the plain files into numpy arrays. |
| `check_tables.py` | Checks the tables against their rules (per kind of day, or one list for all days, as `summary.json` says) and prints the detour measurements. |
| `check_sea_walks.py` | Finds walks over the sea in packed tiles; needs the path map of the whole country. |
| `harbour_walks.py` | On finished footpaths: ship stops without a change to a stop on land get the walk to the nearest ones, up to 3 km. |
| `check_against_plain_search.py` | Recomputes random access lists with an independent plain Python search. |
| `run_measured.py` | Runs a command and prints wall time and peak memory. |

## Rules

**Walkable ways** are those of the old Frankfurt pipeline (`src/fra_access/grid.py`), unchanged:

- `highway` is one of `footway`, `path`, `pedestrian`, `steps`, `living_street`, `residential`, `service`, `track`, `unclassified`, `tertiary`, `tertiary_link`, `secondary`, `secondary_link`, `primary`, `primary_link`, `cycleway`, `bridleway`, `crossing`;
- and neither `foot` nor `access` is `no` or `private`.

**Graph:** every node of every walkable way is a graph node; two consecutive nodes of a way are joined by an edge in both directions. Edge length is the great-circle distance, stored in whole centimetres. Germany: 15,031,542 ways, 80,990,983 nodes, 87,119,747 edges, 2,502,734 km (`data/osm/walk_graph/graph.json`).

**Snapping:** a tile centre or a station is joined to the nearest graph node in a straight line. Only nodes in a connected piece of the network with at least 1,000 nodes are used (674,745 nodes are in smaller pieces), so that nothing is tied to a fenced-in scrap of path. The straight piece to the node is walked at walking speed and counts towards every distance.

- Stations: at most 500 m to the node, as in the old pipeline. 244,088 of 246,940 stations are snapped. Of the 2,852 others, 42 lie inside Germany (for example on an air base); the rest are foreign stops outside the extract. A station that is not snapped has no footpaths and appears in no real-path access list.
- Tiles: no practical limit (20 km). Every tile of Germany is snapped. Distance from centre to node: median 71 m, 99% within 633 m, largest 12.9 km.

**Distances** are door to door: straight piece from the tile centre to its node + shortest path + straight piece from the node to the station.

**Access list** of a tile, sorted by walking time:

- every station within 800 m, served or not;
- for each kind of day (Monday–Thursday, Friday, Saturday, Sunday): the 3 nearest stations beyond 800 m among the stations served on that kind of day, however far they are (the search has no cut-off);
- for each kind of day: the nearest train station served on that kind of day, however far. If it is already in the list, it is only marked.

The list is the union over the four kinds of day; the file does not say which entry was chosen for which day. A station is served on a kind of day when a hop of that day's table touches it (`served_days` in the stations file, `prep/README.md`); yesterday's and tomorrow's tables, which the engine also reads, do not count. A station without service gives no connection in the engine, so the extra entries of other days do no harm.

Why per kind of day: only 176,958 of the 246,940 stations have a trip on Saturday. With one list for all days, 33,497 tiles (676,808 residents) had no connection to Oberursel on Saturday, because every station in their list was a weekday-only stop. `SPEC.md`, section 3: there are no second-class areas. `--one-list-for-all-days` gives the earlier rule (every station counts as served on every day).

**Footpaths:** every other station within 500 m. Each footpath is stored from both ends with the same seconds.

**Seconds:** distance ÷ 4.8 km/h, rounded up.

**Tiles without any served station on their piece of the network** get entries by the stand-in rule of `SPEC.md`, section 5, for each kind of day on which no station of their list is served: straight line × 1.25 to all stations served on that day within 800 m, the 3 nearest beyond, the nearest train station within 10 km. Such tiles have `flags` = 1 and the stand-in entries carry kind bit 8; entries found on real paths for other days stay as they are. 392 tiles in Germany (2,144 entries): 375 without any station on their piece of the network (mostly two military training areas in the Lüneburg Heath whose roads are closed to the public, and North Sea islands without stops in the feed) and 17 more whose piece of the network has no station served on some kind of day. No region of Germany is on the stand-in as a whole.

**Tiles of Germany:** every H3 resolution-8 cell whose centre lies inside the boundary relation 51477 of the extract and not in the sea. The relation includes the territorial sea, so the coastline (`natural=coastline`) cuts it into faces; OpenStreetMap draws the coastline with the land on its left, and each face is sea or land by the side on which the coastline runs along it. A face without coastline is land only if a walkable way lies in it. Result: 575,736 cells inside the relation, 537,215 kept, covering 356,400 km². (The "about 485,000" of the notes assumed 0.74 km² per tile; in Germany a tile has 0.66 km².) Lakes and tidal flats inside the coastline stay tiles.

## Byte layouts

All numbers are little-endian.

### Containers (`containers/*.bin`)

The container format `GTTDATA1` of `prep/README.md`; `station_count` in the header is set. Find streams by name.

Streams of a tiles part (`content` = `tiles`). Tile *t* of part *p* is tile `first_tile` + *t* of the area (`first_tile` is in `manifest.json`); tiles of Germany are sorted by H3 id.

| Stream | Type | Count | Meaning |
|---|---|---|---|
| `h3_low`, `h3_high` | u32 | tiles | The H3 id is `h3_high` × 2³² + `h3_low`. |
| `latitude_e7`, `longitude_e7` | i32 | tiles | Centre of the cell in degrees × 10,000,000 (WGS 84). |
| `access_offsets` | u32 | tiles + 1 | The access list of tile *t* is the entries `access_offsets[t]` … `access_offsets[t+1]` − 1 of the three streams below. Every tile has at least one entry. |
| `access_stations` | i32 | entries | Station number. |
| `access_seconds` | u16 | entries | Walking time in seconds, sorted within a tile. |
| `access_kinds` | u8 | entries | Bits: 1 = within 800 m; 2 = one of the 3 nearest beyond on at least one kind of day; 4 = the nearest train station on at least one kind of day; 8 = straight-line stand-in, not a real path; 16 = farther, chosen by line; 32 = near a point where nobody may get on or off, for which it stands in. |
| `snap_metres` | u16 | tiles | Straight distance from the centre to its graph node, already included in the seconds. 65535 = not snapped (does not occur in the current files). |
| `flags` | u8 | tiles | 1 = the list of this tile holds straight-line stand-in entries (all of it, or the entries for some kinds of day). |

Streams of the footpaths file (`content` = `footpaths`): `footpath_offsets` (u32, stations + 1), `footpath_targets` (i32), `footpath_seconds` (u16), exactly as in `prep/README.md`, sorted by seconds within a station. One more stream: `station_snap_metres` (u16, stations): straight distance from the station to its graph node, 65535 = not snapped.

### Plain files (`plain/`)

`tiles-NNN.bin`: a 16-byte header, then the arrays one after another without gaps.

| Offset | Type | Field |
|---|---|---|
| 0 | 4 bytes | The ASCII text `WTIL` |
| 4 | u32 | Version, 1 |
| 8 | u32 | `tiles` |
| 12 | u32 | `entries` |

Arrays, in this order: H3 id (u64 × tiles), latitude × 10⁷ (i32 × tiles), longitude × 10⁷ (i32 × tiles), access offsets (u32 × (tiles + 1)), station (u32 × entries), seconds (u16 × entries), snap metres (u16 × tiles), kind (u8 × entries), flags (u8 × tiles). Meanings as in the container streams.

`station_footpaths.bin`: the same header with the text `WFOT`, `stations` and `entries`; then offsets (u32 × (stations + 1)), neighbour station (u32 × entries), seconds (u16 × entries), snap metres (u16 × stations).

`measure_tile_station.bin`: per real-path access entry three f32: straight-line metres, path metres, kind. `measure_tile_tile.bin` (only with `--tile-pair-metres`): per pair of tiles up to that straight-line distance two f32: straight-line metres, path metres (−1 if not connected within four times the distance).

Inputs of `build_walking_tables`: `tiles.bin` has per tile u64 H3 id, f64 latitude, f64 longitude; `stations_input.bin` has per station f64 latitude, f64 longitude, u64 flags (bit 0 = train station; bits 1 to 4 = somebody may get on or off there on Monday–Thursday, Friday, Saturday, Sunday); `stations_input.bin.lines` is described in `station_lines.rs`.

Graph (`data/osm/walk_graph/`): `node_latitude_longitude.bin` (per node i32 latitude × 10⁷, i32 longitude × 10⁷), `edge_offsets.bin` (u32 × (nodes + 1)), `edge_targets.bin` (u32 node per directed edge), `edge_centimetres.bin` (u32 per directed edge). `outline_relation_N.json` and `coastline.json` list ways as `{"way": id, "role": …, "points": [[longitude, latitude], …]}`.

## Results

### Germany (`check_tables.py data/walking/germany/plain …`)

- 537,215 tiles, 3,174,549 access entries: 5.9 per tile on average, median 6, 99% of tiles at most 12, at most 40. With one list for all days it was 2,306,992 entries, 4.3 per tile, at most 38; the tile files for the site grew from 11.7 MB to 14.1 MB in total.
- 157,975 tiles (29%) have a station within 800 m on real paths. Walk to the nearest station: median 15.5 minutes, 90% of tiles within 34.9 minutes.
- 401,880 tiles (75%) have a train station within 10 km.
- 379,230 footpaths (counted from both ends) between 162,695 stations. The straight-line stand-in of `prep/` has 395,704.
- Oberursel Bahnhof's tile as the place, direction "to", all 24 hours (`node --max-old-space-size=6000 checks/place_coverage.mjs data/walking/germany 50.1990 8.5871 checks/build/coverage/after`, then `python3 -I checks/place_coverage_count.py checks/build/coverage/after`):

  | Kind of day | No connection in any hour, one list for all days | The same, choice per kind of day | Mean of the 24 hours above 12 h, one list | The same, per kind of day |
  |---|---|---|---|---|
  | Monday–Thursday | 477 tiles, 10,000 residents | 201 tiles, 2,455 residents | 333,859 residents | 120,678 residents |
  | Friday | 254 tiles, 2,628 residents | 126 tiles, 43 residents | 678,531 residents | 177,112 residents |
  | Saturday | 33,497 tiles, 676,808 residents | 277 tiles, 4,924 residents | 1,896,097 residents | 797,017 residents |
  | Sunday | 440 tiles, 8,134 residents | 138 tiles, 561 residents | 2,023,965 residents | 754,727 residents |

  What is left without a connection: the Brocken and the upper Harz around Schierke, Elend and Ilfeld (126 tiles on every kind of day, 43 residents; the nearest stations there are track sections of the Harz narrow-gauge railway and stops from which no trip leads on), Baltrum (12 to 19 tiles) and on Monday–Thursday Helgoland (islands whose ferry is not in the feed for that day), on Monday–Thursday the polders on the Dollart west of Bunde, and on Saturday five rural pockets whose stops are touched by a Saturday trip that does not connect to the rest of the network within 24 hours (Langenfeld and Rohden near Hessisch Oldendorf, Bierfeld near Nonnweiler, villages near Hilpoltstein, Harderode, Kreuzthal near Isny; 4,400 residents together). Why those Saturday trips do not connect was not traced.
- **Faster since 23 December 2026, same results.** After snapping, the graph loses its bends and its empty dead ends (France: from 101 to 12 million points; all distances between stations and tiles stay the same). A tile whose search has seen 2,000 points without an end (`--search-nodes`) is answered by one search from all stations at once per kind of day; one search per tile would have taken about 44 hours for France, where some areas have no service on Sundays or no timetable. Compared with the program before, on 400 tiles of France drawn by lot: identical files. Not yet run on Germany; the figures in the next line are from the old program. It also has `--island-component-nodes` and writes `tile_nodes.bin` (graph node of each tile) for `pack_own_tables.py`, as the version of the Norwegian branch does. `connect_stops.py` looks at nearby nodes only: 51 seconds for France instead of about half an hour.
- Run time of `build_walking_tables`: 318 s, 8.85 GB peak memory (119 s and 5.0 GB with one list for all days; the four searches for the nearest train station run one after another and take 220 s). `extract_walk_graph`: 119 to 124 s, 3.4 GB.

### Frankfurt, and the 575 of the old pipeline

546 of the 948 tiles have a station within 800 m. The old pipeline reported 575. The steps between the two numbers, each from a run of `build_walking_tables` on the Frankfurt tiles:

| Run | Tiles with a stop within 800 m |
|---|---|
| Old pipeline, as reported (timetable of August, platforms, an older extract) | 575 |
| Old rules here: platforms from `stops.txt` of the December feed, the 800 m counted inside the network only, any piece of network, tiles snapped up to 500 m (`--old-limit-rule --minimum-component-nodes 1 --tile-snap-limit-metres 500`, stations from `make_station_input.py platforms`) | 585 |
| The same with platforms merged into stations | 581 |
| The same, snapping only to pieces of the network with 1,000 nodes | 579 |
| The rules of this folder: the straight pieces at both ends count towards the 800 m, no snap limit for tiles | 546 |

So the 10 tiles more than the old pipeline come from the newer timetable and map data (not separated further), merging platforms costs 4, and 33 tiles fall out because the old pipeline did not count the straight pieces between centre, path and stop towards the 800 m. Those tiles still get their stops through "the 3 nearest beyond".

### Detour factor (real path ÷ straight line)

Measured with `check_tables.py`; pairs less than 100 m apart are left out.

| Pairs | Number | Sum of paths ÷ sum of straight lines | Median |
|---|---|---|---|
| Frankfurt, tile to station, all entries | 6,036 | 1.335 | 1.325 |
| Frankfurt, tile to tile, up to 5 km apart | 46,057 | 1.384 | 1.321 |
| Frankfurt, tile to tile, under 1 km | 2,717 | 1.768 | 1.519 |
| Frankfurt, tile to tile, 1 to 2 km | 5,223 | 1.549 | 1.405 |
| Frankfurt, tile to tile, 2 to 3 km | 8,314 | 1.447 | 1.351 |
| Frankfurt, tile to tile, 3 to 5 km | 29,803 | 1.353 | 1.295 |
| Germany, tile to station, all entries | 3,160,908 | 1.312 | 1.298 |
| Germany, tile to station, within 800 m | 330,431 | 1.367 | 1.336 |
| Germany, tile to nearest train station | 405,332 | 1.286 | 1.274 |

The tests assumed 1.25. On these paths 1.33 is closer, and more for short distances.

### Checks

- `check_tables.py`: no problems in either folder (offsets, station numbers, sorting, the access rule, the footpath limit, footpaths equal from both ends, tile centres). For the Germany tables the access rule includes: every "beyond" entry is one of the 3 nearest beyond among the stations served on some kind of day, every marked train station is the nearest served train station of some kind of day, and every tile has a station served on each of the four kinds of day.
- `check_against_plain_search.py`: an independent Python search gives exactly the same stations and seconds: Frankfurt 25 tiles, 159 entries; Germany 40 tiles, 177 entries, with the choice per kind of day (46 further tiles skipped because their list reaches beyond the 3 km the check looks at).

## Not verified, and known limits

- The walkable-way rules are the old ones. A way with `access=no` and `foot=yes` counts as closed; platforms and squares drawn as areas are walkable only along their outline; ferries are not walked.
- Northern Emsland (around 53.0° N, 7.3° E) has almost no bus stops in the feed. Tiles there list stations 10 km and more away. That is a gap in the timetable feed, not in the paths.
- Why the old rules give 585 here and 575 in the old pipeline was not traced further than "newer timetable and newer map".
- The refresh rule of `TECHNICAL-NOTES.md`, section 7 (walk only for new or moved stations) is not built. A full rebuild takes 9 minutes after the download, so it is not needed.

## Fine tiles (resolution 9) and the mixed tile set

The website's own tiles are a mixed set (`DECISIONS.md`, 22 Dec 2026): the tiles above, of which those with at least 20 residents are replaced by their seven resolution-9 children. For it the tables were built once more for the children of every tile (3,760,505 tiles, 13 minutes on the cloud machine); these tables stay in `data/walking/germany-fine/plain`, since another rule than "20 residents" would need them:

```
python3 -I walking/make_fine_tile_list.py data/walking/germany/plain data/walking/work/tiles_germany_fine.bin
walking/target/release/build_walking_tables data/osm/walk_graph data/walking/work/tiles_germany_fine.bin data/walking/work/stations_input.bin \
    data/walking/germany-fine/plain --tiles-per-part 400000
python3 -I walking/make_trial_tiles.py data/walking/germany-fine/plain data/walking/germany/plain data/work/tile-population.bin \
    data/raw/census/Zensus2022_Bevoelkerungszahl.zip data/built/native/stations.raw.bin data/walking/germany-fine/trial
python3 -I walking/make_mixed_tiles.py data/walking/germany-fine/plain data/walking/germany/plain data/work/tile-population.bin data/walking/germany-mixed
```

`make_trial_tiles.py` (the name is from the trial that came before the decision) writes the files for the website in two groups, each tile with its residents from the census grid: "split", the children of the tiles with at least 20 residents, which `package_site.py` publishes and the page joins with the coarse tiles; and "rest", the children of all other tiles, which nothing uses any more. `make_mixed_tiles.py` writes the same mixed set in one piece for the native tools (`prestore_lists.mjs --tile-set mixed`), and says that the middle child of every tile has exactly the tile's point and walks. The site check compares the page's tiles with this set, value for value.

## Neighbouring countries

`./build_country.sh <country> tiles walking` runs these steps; the timetable and the joining (`prep/README.md`) come between them.

1. `extract_walk_graph` on the country's own OpenStreetMap extract, `make_tiles.py` for its outline and coarse tiles.
2. `make_country_tiles.py`: tiles that Germany already has (rivers on the border) are left out; tiles with at least 20 residents also get their seven fine children. Residents come from Kontur Population, which counts per H3 cell of resolution 8, exactly the coarse tile. It is an estimate, not a census count, and knows nothing finer: the children share their tile's residents evenly.
3. `merge_walk_graphs.py`: the country's graph and the part of Germany's around it (0.35° margin) become one graph; nodes with the same coordinates are the same node, which is how paths join at the border.
4. `link_walking.py prepare`, two runs of `build_walking_tables`, `link_walking.py finish`: the country's own tables, and separately what crosses the border: `link-tiles.bin` (`h3_low`, `h3_high`, `access_offsets`, `access_stations`, `access_seconds`: stations a tile gains) and `link-footpaths.bin` (`source`, `target`, `seconds`).
   With the outlines of the countries as its last argument (`"sea_border": true` in `countries.json`), it leaves out walks over the sea (`sea_walks.py`) and walks of 18.2 hours or more. For a delivered country only stations that the neighbour alone has count as news. If no tile takes part, the link is written empty.

Germany's own tables stay as they are. Two neighbours that both border Germany and each other need a link of their own between them; `build_country.sh` makes one with every country that stands before it in `countries.json` and is named in its `links`.

**Walks the timetable names.** `add_timetable_walks.py` (last part of the step "walking") adds the changes on foot between two stations that a feed's `transfers.txt` gives and that our own walks lack. Where our own walk is longer than 500 m (they reach 1,000 m where a line needs it) and the published one is shorter, the published one counts; without that, 118 changes in Sweden became slower.

**The same across a border.** `share_timetable_walks.py` (right after it, for every link) lets a stop that only one file has, within 30 m of a stop of the other file, take over the changes on foot which the other timetable names for that stop, in both directions. The time is the other country's own plus the few metres between the two stops. Nothing gets longer and nothing is taken out; twice gives the same as once. Found at Aalborg: Germany's coach stop had 714 seconds to the railway station, now 197. Tried on copies of all 31 links of 23 December 2026: 28 walks added and 14 shortened between Germany and Denmark, 2 added between Denmark and Sweden, the other links unchanged. Only Denmark, France, Sweden, Spain and Belgium have such changes in their timetable files.

**Ship terminals.** `add_terminals.py` with `countries/terminals.json`: from some berths the way leads through a building that the paths do not cross. `passages` joins such a berth to the building's street door in the graph (1.25 times the straight line); `link` and `own` add footpaths of up to 1,000 m between the berth and the stops around it, in a link or in a country's own table. Twice gives the same as once.

**A country delivered finished** (`country-data/<country>/`, built elsewhere): `python3 -I walking/unpack_country.py <delivery> data/<country>/work` unpacks its tables and its `border-strip.bin`, the paths within 25 km of the border. `build_country.sh <country> joining walking ticket` then leaves its own tables as they are and calculates only what crosses the border, for its tiles within 15 km of a station of the neighbour. "D-Ticket only" there finds the nearest covered station only for those tiles. As a test only: `python3 -I walking/keep_published_walks.py <first> <second>` counts the walks of the published link that the new one lacks or makes longer. It also writes them into `data/<second>/link-<first>/`, so do not deliver that folder afterwards.

**Open water abroad.** `leave_out_water.py` (first part of the step "walking" of `build_country.sh`) takes out the coarse tiles that are mostly water and have no residents, stop or path, before the walking tables are built. It reads the water areas from the country's OpenStreetMap file and needs `pip install osmium shapely h3`; about 4 minutes for the Netherlands. For Germany the same script gives the list `web/water-tiles.json` of tiles that the page does not paint: `python3 -I walking/leave_out_water.py data/osm/germany-latest.osm.pbf data/osm/walk_graph data/walking/work/germany_land.geojson <folder with tiles.bin, population.bin, counts.json> <output> data/built/native/stations.raw.bin` (about 8 minutes).

### Germany's tables of the full rebuild of 23 December 2026

`walks_by_line.sh`, then `missing_stops.sh`, then `pack_germany.py` (Germany's list holds large and small tiles together; its large tiles keep what kind of walk each one is), then `keep_earlier_walks.py` against the published tables. Nothing was thinned. 18,710,390 walks, of them 71,626 earlier ones put back; no published walk is missing or longer. Luxembourg the same way with its days as they were: 158,226 walks. The links and the paths of both countries still belong to the tables before and have to be made again.
## A country on its own

`country_alone.py` prepares tiles and walking lists for a country without joining it to Germany (`cut` drops tiles west of a longitude, `prepare` and `finish` stand before and after `build_walking_tables`). Written for Spain and Portugal; `finish` has not run on a whole country yet.
