# Making the links of one pair of countries

**`docs/` of this branch is only for making the region files; never merge it into the live branch: `classic/` keeps today's timetables.**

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

Then, once per pair, `python3 -I walking/keep_live_link_walks.py <first> <second> --same-paths`: it puts back live walks that new, nearer stops pushed out of a tile's list, with their live times. Where the paths or the points of the stations are others than in the live version (platforms as paths, slopes), those times are wrong: then `KEEP=network ./link_pair.sh <first> <second>` times each of them anew. `checks/kept_walks_check.py` tests this at Berlin Südkreuz.

Pairs run one after the other: they share working files, so a second call in the same checkout waits for the first. For pairs side by side use a second checkout.

**Result:** `country-data/<second>/link-<first>/`, for example `country-data/belgium/link-germany/`. Hand over the whole folder, including `built-for.json`.

The same by hand: `prep/unpack_built.py`, `walking/unpack_country.py`, then `JOIN_WITH=<first> PARTNERS=<first> ./build_country.sh <second> joining walking ticket`.

## Second pass

When all your pairs are there, run each pair once more that has a third country joined with both, in the same order:

```
./link_pair.sh <first> <second> again
```

Only now does the program know that a coach stop beside a station of a third country is a stop of its own (Malmö C between Germany and Norway). At the end it says whether the stations changed. If the links with the third country are made by another session, say so when you hand over; the second pass is then done where everything comes together.

When all links have come together, once: `walking/keep_all_live_link_walks.sh --same-paths` runs `keep_live_link_walks.py` over every pair that has a published link. Then `checks/links_fit.py` and `./package_all.sh`.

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

## Coach stops deep inside the other country

Germany's file has coach stops in 29 Romanian towns, most of them far from the border, where `border-strip.bin` has no paths. `country-data/romania/paths/german-stops.bin` holds the paths 25 km around each:

    MORE_STRIPS=country-data/romania/paths/german-stops.bin ./link_pair.sh germany romania

To make it again for new stops: cut circles of 25 km out of the OpenStreetMap file (`osmium extract -s simple`), then `extract_walk_graph` and `walking/border_strip.py pack <graph folder> - <output file> <latitude,longitude of every stop>`.

## Across the sea

The paths of the first country are cut off 0.35 degrees around those of the second. Between Great Britain and Ireland that left Dublin and Belfast without any path, and 58 live walks were lost, those to the ferry terminals of Dublin among them. So:

    MERGE_MARGIN=4 ./link_pair.sh ireland great-britain
    MERGE_MARGIN=4 SECOND_STRIP=border-strip-ports.bin MORE_STRIPS="country-data/france/border-strip-north.bin country-data/great-britain/border-strip-paris.bin" ./link_pair.sh great-britain france
