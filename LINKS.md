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

First and second as in `countries.json`, Germany before all; the second one holds the link (the script stops if it is the other way round). It unpacks both countries into `data/`, pairs stations and trips, calculates the walks across the border and, with Germany, the walks to stations with the Deutschlandticket.

**Result:** `country-data/<second>/link-<first>/`, for example `country-data/belgium/link-germany/`. Hand over the whole folder, including `built-for.json`.

The same by hand: `prep/unpack_built.py`, `walking/unpack_country.py`, then `JOIN_WITH=<first> PARTNERS=<first> ./build_country.sh <second> joining walking ticket` (`ticket` only with Germany).

## Second pass

When all your pairs are there, run each pair once more that has a third country joined with both, in the same order:

```
./link_pair.sh <first> <second> again
```

Only now does the program know that a coach stop beside a station of a third country is a stop of its own (Malmö C between Germany and Norway). If the stations stay the same, it keeps the walks. If the links with the third country are made by another session, say so when you hand over; the second pass is then done where everything comes together.

## Checks

1. Read `link-report.txt` in the result: stations taken for one far apart, trips "doubtful", stops without a partner.
2. `python3 -I checks/countries_seams.py <first> <second>`: read every line marked as a failure.
3. `python3 -I checks/countries_doubles.py weekday <first> <second>`, and the same with `saturday`: trains and buses still there twice.
4. `python3 -I checks/countries_lost.py <first> <second>` has to end with 0. Known remainder: Germany with the Netherlands and Belgium.
5. If the pair is live already: compare the number of stations taken for one with the live link. A large difference needs a reason.

## Rules

- **Do not change the country folders.** A link holds only for exactly the days, stations and tiles it was made with (`built-for.json`). If you find a fault in a country, report it; when its files change, its links are made again.
- Old links never go together with new country files.
- Germany already contains its joined border trains; they are not joined a second time.
- Commit only `country-data/<second>/link-<first>/` and repairs to the program. No data from sources that are not cleared.
