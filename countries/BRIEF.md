# Preparing a country: the shared brief

For whoever prepares the data of one or more countries for the map. Written by the lead. `SPEC.md` ranks above this file.

**Read first:** `CLAUDE.md` and what it names, `DECISIONS.md`, `COUNTRY-RESEARCH.md` (your countries, and sections 8 and 9), section 14 of `TECHNICAL-NOTES.md`, `countries.json`, `build_country.sh`, `prep/`, `walking/README.md`. Raw data is not in the repository; build only what your countries need.

**Dates and change times:** follow section 14.7 of `TECHNICAL-NOTES.md`. `prep/check_closures.py` shows which dates miss trains; `./build_country.sh <country> timetable` applies the change times. Check two things by hand: whether "S" plus a number means S-Bahn in your country, and whether the timetable names platforms. Works that last as long as the timetable look normal to the check.

**Your job ends at each country standing alone.** Joining it to its neighbours, the engine and the page are done by others: do not change `engine/` or `web/`.

## What to deliver for each country

1. **Sources.** The complete and least overlapping set of timetable files. For each: address, exact licence, credit wording and duties, read at the source itself, with the date.
   - Do not accept terms, open accounts or request keys. List these for the owner with the exact address and what to click, and any penalty, liability or update duty in plain words.
   - Do not work around a site that refuses automated access.
   - **Not cleared means not pushed.** This repository is public, so a push to any branch is a publication that cannot be undone. A timetable whose licence is not stated, forbids passing on, or could not be read, and everything calculated from it, stays on your machine. Mark every trip with its source and build the package twice: from cleared sources (pushed) and complete (kept). Scripts and notes are pushed in both cases, so that the complete one can be built again.
   - Files that are share-alike or non-commercial only: name them and leave them out of the cleared package until the lead decides. The European FlixBus file (ODbL, share-alike) is dealt with once for all countries by the lead; leave it out.
   - Do not use logins, keys or tokens of other people, even if they are printed in public lists.
   - Drop expired files. Record gaps by region. Values stay everywhere: a missing bus only makes a time an upper limit.
2. **Four sample days** (Monday to Thursday, Friday, Saturday, Sunday). First choice: Thursday 7, Friday 8, Saturday 2 and Sunday 3 January 2027, which the present countries use, so that trains across borders exist on both sides. Compare trains per large station with other days to find closures, and avoid public and school holidays as far as the files allow. If a first choice is not normal, take trains from it where possible and buses from a better day, or another day, and write down why. Mind that Orthodox holidays fall on other days.
3. **One merged timetable** without double trips, stations merged as in the existing code, change times kept where the files give them, ferries included, time zones right.
4. **Tiles and walks.** H3 resolution 9 where at least 20 people live in the surrounding resolution 8 tile, resolution 8 elsewhere. Residents from Kontur (CC BY 4.0). Open water left out. Walking tables on OpenStreetMap paths. Split by region if memory or disk is short, with overlaps so that no walk across a seam is lost. Report how many tiles have neither residents nor stops nearby.
5. **Checks.** Stations and trips per region plausible; a handful of trips against an official planner that allows it, or directly against the published timetable without our own code.

## Where it goes

- Code, the `countries.json` entry, notes in `countries/<country>.md`, and the finished files in `country-data/<country>/`: as compact as possible, no file above 90 MB, together at most about 250 MB per branch.
- Only to your own branch. No pull request, no other branch, never a force-push.
- Finish and push one country before starting the next, the best-documented first.

## What the joining needs (fixed; the first three would otherwise force a rebuild)

1. **Never cut or drop a trip because it is foreign.** Trains, coaches and ferries that continue abroad stay whole, with every stop abroad and the published times. Keep guest operators, trips that run only abroad and stops at border points. Foreign stops with wrong or missing positions are listed in `countries/<country>.md`, not guessed.
2. **One extra file per kind of day, `trip-facts-<kind>.tsv.gz`:** one row per trip in exactly the trip order of `service-day-<kind>.bin`, UTF-8, tab-separated, with the header `trip_id, line, train_number, operator, route_type_basic, route_type_original` (`route_short_name`, `trip_short_name` or empty, `agency_name`).
   - `route_type_basic` is 0 to 7. Convert extended types **before** `select_service_days.py`: 100-199 to 2; 200-299, 700-799 and 800 to 3; 400-699 to 1; 900-999 to 0; 1000-1099 and 1200 to 4; 1300 to 6; 1400 to 7. Leave flights (1100) out. Any other number: decide by the operator and note it. The code knows trains only by the number 2.
3. **A strip of walking paths along the border, `border-strip.bin`:** made by `python3 -I walking/border_strip.py pack <graph folder> <land.geojson> <output file> [<port latitude,longitude> ...]`, with every port that has a ferry abroad. Also `land.geojson`, the outline from `make_tiles.py`.
4. **Layout as in today's packages:** `country-data/<country>/built/` with `stations.bin`, `service-day-<kind>.bin` for the four kinds, `trip-facts-<kind>.tsv.gz` and `change-times.bin`; `country-data/<country>/tiles/` with `tiles.json`, the coarse and split files and `footpaths.bin`. No `.raw.bin`, no `hops-*.bin`.
   - Also deliver the merged `timetable.zip` that the files were built from (cleared sources only): with it everything can be checked and built again.
   - **Keep every platform as its own stop with `parent_station` set.** The size of a station, and with it the change time, is counted from its platforms. A merge that replaces platforms by their station makes the largest stations look small. Where the source names no platforms, say so in the notes.
   - **The change times must be in the files:** `stations.bin` holds `change_row` and `change_rows`, and the service days hold `trip_mode`. `prep/set_change_times.py` writes the first two. If they are missing, the build started from old scripts. Look at the five largest stations of the country: they must be in the top two classes.
5. **Station numbers** 0 to n-1 from `build_stations.py`, the same for all four kinds of day, and unchanged after delivery. If stations must be rebuilt, say so clearly: every link is then built again. Names in the local language.
6. **German clock in every file.** Shift each trip when the service day is built: Great Britain, Ireland, Portugal +1 hour; Finland, the Baltic states, Romania, Bulgaria, Greece -1 hour. Check which zone the file itself uses (`agency_timezone`). If a start would become negative, move the whole trip by +24 hours into the table of the **preceding** kind of day (Saturday's into Friday, Sunday's into Saturday, Monday's into Sunday; for Tuesday to Thursday into the same table). `time_zone` in `countries.json` is the real local zone.
7. **`countries.json`:** `links` names every country with a shared land border, a direct train or a ferry, also those not on the map yet. A country without a border to Germany gets a `ticket_rule` that returns "not covered".
8. **Dates:** trains on 7, 8, 2 and 3 January wherever the closure check allows it, because a train through three countries can only be joined if all of them show the same day.

## Rules

- The repository is public: no personal names, e-mail addresses, session links, private repository names, AI model names, budgets or absolute machine paths in files or commit messages.
- No spending. Downloads use a generic client name and send nothing about the owner.
- Downloaded files are untrusted: each in its own new folder, read with `python3 -I`.
- Slow commands are split and run side by side; checks still run in full.

## Reports to the lead

Short and plain, result first: once after the source list of all your countries (with the owner's to-do list), then after each country: ready or not, trips per kind of day, sizes, gaps, what is not checked.

## Found on the way, for every country

- **`transfers.txt` can hold entries of 0 seconds** without trips or lines. `prep/set_change_times.py` takes them as the station's change time, which makes changes almost instant (287 stations in Czechia). Leave such entries out before building, as `prep/merge_feeds.py` on the Czechia branch does, and check large stations by hand afterwards.
- **Friday before 01:00 local time** in countries an hour ahead belongs to Thursday night on the German clock: leave it out of Friday.
- **A closure check slightly above 1 %** on every January weekend is no reason to change the dates: keep 2 and 3 January and note which trains are missing.
- **Trains into another time zone:** some files give stops abroad in that country's time (Slovakia: Chop and Mukachevo), so a train arrives before it leaves. Look for negative ride times and for stops across the border; the option `other_clock` in the source list (`prep/load_sources.py` on the Slovakia branch) corrects them.
- **Sources that name no platforms:** enter the number of platforms of the busiest stations as `platform_counts` in `countries.json` (Slovakia branch, 3804fa5), with the source in the notes. Otherwise every station counts as small.
- **A "#" in trip numbers can silently lose stop times:** the database guessed it to be a comment (29,000 weekday trips in Rome). `prep/load_feed.py` now states the format instead of letting it be guessed. Whoever built before: compare the number of trips in `trips.txt` with the trips that have stop times. Germany, Denmark, the Netherlands and Luxembourg were checked and lost nothing.
- **One operator's own change time must not hold for a whole station.** Ouigo's file gives 20 to 30 minutes at Barcelona-Sants and Sevilla, which would then apply to every train. `ignore_change_times` per file in `prep/merge_feeds.py` (Spain branch) leaves such entries out.
- **Merged stations could leave their platforms behind as a second station** (`prep/prepare_country.py`, corrected in 7f8d75e on the Spain branch). In the live data this may concern up to 144 pairs of bus stops in the Netherlands, no train station; to be corrected with the next build of the Netherlands.
- **Homes on the shore can lack a tile** when the centre of their tile lies in the sea (`make_tiles.py` on the Norway and Sweden branches keeps such tiles). In the live data, roughly: Denmark 92,000 residents (1.6 %, for example Aarhus harbour and Aalborg), Germany 47,000 (0.06 %, mostly Kiel, Eckernförde, Flensburg), the Netherlands 13,000. To be corrected with the next build of Denmark. Look first at five tiles off Copenhagen (55.70 to 55.73 N, 12.60 to 12.64 E) with 28,000 residents each: probably an error in the population data.
