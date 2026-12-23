# Countries built standing alone

Working notes of single countries, one file each. `TECHNICAL-NOTES.md`, section 14, describes the structure; `BRIEF.md` says what is delivered and how.

`./build_country_alone.sh <country>` needs only the three raw files of the country (addresses in `countries.json` and in the country's note), not Germany's. It makes everything except the joining.

## What was added to the shared code for Norway

Nothing changes for a country that does not ask for it, except where a point says so.

| Where | What | Why |
|---|---|---|
| `walking/make_tiles.py` | Islands with a closed coastline are set aside before the outline is cut (version of the Swedish branch). An `outline_box` leaves out far pieces of a country. | Norway has 117,000 islands; the old way did not finish. **All countries use this now.** |
| `walking/make_country_tiles.py` | With the outline given, tiles whose centre lies in the sea stay when they have residents. | Without it 346,000 people in Norway (6%) had no tile of their own. **Countries already online follow the old rule; the share there was not looked at.** |
| `walking/leave_out_water.py` | Same rule, other order of work. | Norway has more than 16 million points to test. |
| `build_walking_tables --island-component-nodes 10` | A small piece of the path network counts when a served stop lies there and no large piece is within 500 m. | Otherwise ferry quays on small islands had no walks at all, and their residents "walked" across the water. The Swedish branch solves the same with `walking/find_island_paths.py`; one of the two should go. |
| `prep/prepare_country.py` | Extended route types become basic ones (`route_type_original` keeps the feed's); replacement buses leave railway lines; trips of more than 72 hours are cut. | Norway's trains; the coastal steamer. |
| `prep/tidy_service_days.py` | Leaves out a trip that another trip fully contains. | Some trips are in the file twice. |
| `prep/shorten_timetable.py` | The published timetable without trips that run on none of the chosen dates. | The whole file is above 90 MB. |

## Walks over the sea, and walks that are too long

Three causes were found on 23 December:

1. **Snapping** (`build_walking_tables`): a tile is joined to the nearest node of the path network in a straight line, up to 20 km, also across the water. Islands with a path network of fewer than 1,000 nodes and no served quay end up on the other shore.
2. **The straight-line stand-in** (`build_walking_tables`): a tile whose path network has no served station on a kind of day gets straight lines × 1.25 to stations, also across the water.
3. **The direct walk of the website** (`web/worker.js`, `fillDirectWalk`): straight line × detour factor from the chosen place to every tile, also across the water. **Not changed here**, because it is not part of the country files.

Ferry lines are not taken as paths, and the option for small islands is not a cause.

`walking/pack_own_tables.py` now leaves out 1 and 2: a straight piece with more than 100 m in the country's own waters counts as over the sea; land and sea beyond the border do not count. A path within 500 m of the tile's centre always counts as the tile's own. It also leaves out walks of 65,535 seconds, which means "18.2 hours or more". `walking/link_walking.py` (joining) does none of this yet.

A side effect: on the mainland, too, a stand-in line across a fjord is left out. On days without a bus such a place may have no walk to a stop.

`--island-component-nodes` also took bus stops on the mainland for islands when they stand on a small piece of path. `walking/connect_stops.py` (from the British Isles branch) now links such stops to the network first, if the way is at most 2 km and over land.

A tile that loses walks over the sea gets straight lines (× 1.25) to the nearest stops within 5 km that it reaches over land, three for each kind of day (idea of the Swedish branch): some islands have a quay but no path that counts.
