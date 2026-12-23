# Making the links of one pair of countries

For the common update of 23 December 2026: several sessions make the links, one puts them together. Work on the newest `claude/common-rebuild`, on a branch of your own.

## What the machine needs

- This branch. `docs/` is not needed: `git sparse-checkout set --no-cone '/*' '!/docs/'` saves over 700 MB. Of `country-data/` you need the countries of your pairs and `germany`.
- Python with `numpy`, `scipy`, `duckdb`, `shapely`, `h3`; Rust (`cargo`), the walking programs are built at the first run.
- Nothing else: **no `feed.duckdb`, no timetable file, no OpenStreetMap file.** Lines, operators and trip ids come from the trip facts, walks from `border-strip.bin`, Germany's from `country-data/germany/paths/<country>.bin`.
- Germany with Luxembourg took 72 seconds with three cores, programs already built. Larger pairs take longer; not measured yet.

## One pair

```
./link_pair.sh <first> <second>
```

First and second as in `countries.json`, Germany before all; the second one holds the link (the script stops if it is the other way round). It unpacks both countries into `data/`, pairs stations and trips, calculates the walks across the border and the walks to stations with the Deutschlandticket (there is no file for them where none can be reached).

Pairs run one after the other: they share working files, so a second call in the same checkout waits for the first. For pairs side by side use a second checkout.

**Result:** `country-data/<second>/link-<first>/`, for example `country-data/belgium/link-germany/`. Hand over the whole folder, including `built-for.json`.

The same by hand: `prep/unpack_built.py`, `walking/unpack_country.py`, then `JOIN_WITH=<first> PARTNERS=<first> ./build_country.sh <second> joining walking ticket`.

## Second pass

When all your pairs are there, run each pair once more that has a third country joined with both, in the same order:

```
./link_pair.sh <first> <second> again
```

Only now does the program know that a coach stop beside a station of a third country is a stop of its own (Malmö C between Germany and Norway). At the end it says whether the stations changed. If the links with the third country are made by another session, say so when you hand over; the second pass is then done where everything comes together.

## Checks

1. Read `link-report.txt` in the result: stations taken for one far apart, trips "doubtful", stops without a partner.
2. `python3 -I checks/countries_seams.py <first> <second>`: read every line marked as a failure.
3. `python3 -I checks/countries_doubles.py weekday <first> <second>`, and the same with `saturday`: trains and buses still there twice.
4. `python3 -I checks/countries_lost.py <first> <second>` has to end with 0. Known remainder: Germany with the Netherlands and Belgium.
5. The last lines of the command compare the link with the live one (`checks/link_against_live.py`). "LESS THAN LIVE" needs a reason, written down when you hand over. Known harmless reasons: walks of hours to stations in a third country, which that country's own link brings; stops that are now one station with a stop of the other country and stand in its own list.
   After it `checks/link_walks_lost.py` goes through every walk of the live link one by one, by the name and place of the station. The sums can rise while walks are lost: Germany–Netherlands had 13,000 walks more and yet Bad Bentheim station, 16 minutes away, was gone. Germany–Netherlands still shows 894 of 62,636, mostly to stations in the Netherlands, which follow its own new lists; walks lost to a station in the other country need a reason.

## Rules

- **Do not change the country folders.** A link holds only for exactly the days, stations and tiles it was made with (`built-for.json`). If you find a fault in a country, report it; when its files change, its links are made again.
- Old links never go together with new country files.
- Germany already contains its joined border trains; they are not joined a second time.
- Commit only `country-data/<second>/link-<first>/` and repairs to the program. No data from sources that are not cleared.

## Across the sea

The paths of the first country are cut off 0.35 degrees around those of the second. Between Great Britain and Ireland that left Dublin and Belfast without any path, and 58 live walks were lost, those to the ferry terminals of Dublin among them. So:

    MERGE_MARGIN=4 ./link_pair.sh ireland great-britain
    MERGE_MARGIN=4 SECOND_STRIP=border-strip-ports.bin MORE_STRIPS="country-data/france/border-strip-north.bin country-data/great-britain/border-strip-paris.bin" ./link_pair.sh great-britain france

## Straight lines over a border river

A tile whose small piece of paths has no stop gets straight lines times 1.25 to stops around it. Until 23 December 2026 they also led over a border river without a bridge, from a Finnish tile at the Torne to the Swedish stop 745 m away in 12 minutes. `walking/link_walking.py` now leaves them out where `countries/border-waters/<first>-<second>.json` is there: the stretches of the border in rivers and lakes, from OpenStreetMap (ODbL). Walks on real paths, over bridges and ferries too, are not touched, and neither is dry land: only the wet stretches are in the file. `walking/keep_live_link_walks.py` does not put such lines back from the live link.

A pair without a file is made as before. For a new one, with an extract that covers the border and the numbers of the two outline relations (`outline_relation` in `countries.json`, Germany 51477):

    python3 -I walking/border_waters.py make <openstreetmap.osm.pbf>[,<more>...] <first> <second> <relation of the first> <relation of the second>

| Pair | Border in rivers and lakes | Straight lines that go | under an hour | Residents of their tiles (under an hour) |
|---|---|---|---|---|
| Finland - Sweden (Torne, Muonio) | 589 of 840 km | 2,344 of 104,709 walks | 566 | 745 (342) |
| Finland - Norway (Tana, Inari) | 304 of 735 km | 1,892 of 106,615 | 159 | 4,125 (682) |
| Germany - Luxembourg (Moselle, Sauer, Our) | 258 of 268 km, both banks | none | none | none |
| Germany - France (Rhine, live link) | 243 of 459 km | none certain, 21 at most | 16 at most | not worked out |

Counted in the finished links by their exact time, which a real walk hits by chance now and then: about 20 to 30 in Finland - Sweden, 5 in Finland - Norway, and in Germany - France about as many as were found. Germany - Luxembourg was made anew and had no such line. The residents of tiles without a figure in the files are not in the last column. Both Finnish links were made anew to try it: every walk that went was such a line, none on dry land, and no ride is lost.

Not covered: water inside a country or wide water in general, which needs the water of whole countries (`wide-water.geojson` of `leave_out_water.py` could give it); and tiles joined to a path on the other bank, for which there is `countries/link-walks-left-out.json`.
