# Technical notes for Claude Code

Reference for the build that `SPEC.md` describes and `PLAN.md` lays out. These are Claude's own working notes: their strength is "your call", except where a line repeats `SPEC.md`. The owner does not need to review this file. If anything here conflicts with `SPEC.md`, `SPEC.md` wins. "Measured" means measured in the tests of 19 December 2026.

## 1. Words used here

- **Tile:** one H3 resolution-8 hexagon. Its position is the centre of the cell.
- **Stop:** a boarding point in the timetable.
- **Station:** a stop's parent station, or the stop itself if it has none. The engine works with stations.
- **Hop:** one ride of one trip from a station to the next station it serves.
- **Trip:** one vehicle run, a chain of hops.
- **Service day:** all trips that start on one calendar date. Their clock times can run past 24:00.
- **Kind of day:** Monday–Thursday, Friday, Saturday or Sunday.
- **Place:** a tile the visitor has picked, with a weight.
- **Calculation:** one pass of the engine for one place, one direction and one kind of day. It gives the travel time between the place and every station for every hour.
- **Profile:** for one station, the list of useful pairs (leave at, arrive at) over the day.
- **Daypart:** a named group of hours with a weight, edited by the visitor.
- **Places view:** the map for priorities 1 and 2. **Ranking view:** the map for priority 3.

## 2. The three parts

1. **Preparation, on the laptop.** Downloads the sources and builds the files the site needs. Python with DuckDB and NumPy did this in the tests.
2. **The site, on GitHub Pages.** Static files only: the page, the engine as WebAssembly, the data files.
3. **The visitor's browser.** Draws the map, runs calculations in a background worker, and combines results by weights and dayparts.

The engine is one C source compiled twice: to WebAssembly for the browser, and natively for the checks and the ranking run.

## 3. The engine

### 3.1 What one calculation answers

- **To the place:** for every station and every hour, the average travel time to the place when leaving within that hour.
- **From the place:** the same from the place to every station, by the hour of leaving the place.

### 3.2 Travel time at one moment

Travel time at a moment = earliest possible arrival minus that moment. It therefore includes the wait for the first departure.

### 3.3 The scan, direction "to the place"

The method is a profile connection scan, run backwards in time.

- The place has an access list: stations with walking seconds.
- Hops are processed from the latest departure to the earliest, over 48 hours: the day itself and the day after.
- For each trip the engine keeps the best arrival at the place "if you stay seated".

For one hop from station A (departure time) to station B (arrival time):

1. Start with the trip's stay-seated value.
2. If alighting at B is allowed, take the smallest of three: that value, the arrival time plus the walk from B to the place (if B is in the place's access list), and B's profile evaluated at the arrival time.
3. If there is a result, store it as the trip's stay-seated value.
4. If boarding at A is allowed, add the pair (departure minus the boarding part of the change time, result) to A's profile, and the same minus the footpath seconds to the profile of each footpath neighbour of A.

The change time has two parts (section 14.7): the getting-off part is added to the arrival time in step 2, the boarding part is taken off in step 4. The first boarding is free: each pair remembers how much was taken off it, and the tile step adds that back. Stations where trains take longer keep a second profile ("twin") for people who arrive by something else than a train.

Two definitions:

- **Useful pairs only:** a pair is dropped when another pair leaves no earlier and arrives no later.
- **Profile evaluated at a time:** the arrival of the pair whose "leave at" is the earliest one not before that time.

### 3.4 Three shifted copies of a service day

A service-day table holds clock times from 0:00 to 72:00. The 48-hour window is assembled from three tables:

- **Yesterday's table:** only hops leaving at 24:00 or later, shifted by minus 24 hours.
- **Today's table:** hops leaving before 48:00.
- **Tomorrow's table:** only hops leaving before 24:00, shifted by plus 24 hours.

Each pair of (table copy, trip) has its own stay-seated value.

| Kind of day | Yesterday | Today | Tomorrow |
|---|---|---|---|
| Monday–Thursday | Mon–Thu | Mon–Thu | Mon–Thu |
| Friday | Mon–Thu | Friday | Saturday |
| Saturday | Friday | Saturday | Sunday |
| Sunday | Saturday | Sunday | Mon–Thu |

The starter engine uses one table for all three copies. That is correct only for Monday–Thursday.

### 3.5 Direction "from the place"

Run the same scan on the time-reversed timetable: swap the two stations of every hop, swap "may board" and "may alight", and negate the times. The result per station is again a list of pairs (leave the place at, arrive at the station at). Hourly values go by the time of leaving the place.

### 3.6 Hourly values

For each hour and tile: the mean of the travel time over all 3,600 starting seconds of the hour, each capped at 24 hours, rounded to whole minutes. The value 1440 means "no usable connection".

The mean is worked out without visiting the seconds. Through one station the arrival is a step function of the starting second, so the tile's earliest arrival over its stations is one too. Between two steps the travel time falls by one second per second, and the sum over such a stretch is an arithmetic series. The pair that arrives first among the stations' present pairs stays the best until it can no longer be reached, so the work is one look at the tile's stations per step of the result (`every_second_means` in `engine/engine.c`). `node checks/every_second_mean.mjs` recounts second by second.

Until 20 December 2026 the value was the mean at 12 moments (minutes 0, 5, …, 55). A grid of moments lands up to half its step beside the true mean, depending on where the departures lie relative to the grid: up to 2.5 minutes at 12 per hour. It is far off in an hour in which the last connection of the day leaves: a connection that leaves at 10:00:04 served one of the 12 moments, a twelfth of the hour, but only 5 of the 3,600 seconds (Saturday, from Leipzig Hbf, tile 514459, hour 10: 1,335 minutes with 12 moments, 1,438 over every second).

The engine's `hourly` (values per station, used by checks and by the tile shortcut, never by the website) still takes the 12 moments: the starter's recorded results are defined on them.

### 3.7 From stations to tiles (door to door)

**Exact rule** for an origin tile at one moment: the smallest of

- the direct walk between the two tiles, and
- for each station in the tile's access list: the arrival when ready at that station after the walk, minus the starting moment.

The first boarding needs no change slack.

**Shortcut to test for the browser:** tile value for an hour = the smallest of (walking minutes to a station + that station's hourly value) over the access list. It is far cheaper. Adopt it only if step 1 shows it within 2 minutes of the exact rule for at least 95% of tile-hours, with a mean difference under half a minute. Record the outcome in `DECISIONS.md`.

### 3.8 Parameters

| Parameter | Value | Where it comes from |
|---|---|---|
| Walking speed | 4.8 km/h | Frankfurt map |
| Change time, at every boarding after the first | 3 to 8 minutes by kind of vehicle and station (section 14.7); a country's own values may differ | decided 22 Dec 2026; the Frankfurt map had 120 s |
| Footpaths between stations | within 500 m on real paths | Frankfurt map |
| Access list of a tile | all stops within 800 m on real paths, the 3 nearest beyond, the nearest train station | rule approved 19 Dec 2026; the number 3 is a working value |
| Search limit for the nearest train station | none | decided 22 Dec 2026; it was 10 km |
| Number of changes | unlimited | new |
| Cap | 24 hours | approved 19 Dec 2026 |
| Direct walk between tiles | always allowed: straight line × detour factor ÷ walking speed | Frankfurt map had a walk-only fallback |
| Detour factor | measure against real paths in step 1; the tests used 1.25 | working value |
| Hours | 24 per kind of day | Frankfurt map |

"Train station" means a station served by at least one rail route (route type 2 in this feed). Working values may change; record changes in `DECISIONS.md`.

### 3.9 Differences to the old Frankfurt pipeline

- Unlimited changes instead of at most 4.
- A 24-hour cap instead of the 90-minute cut-off.
- The hourly mean (of 5-minute samples when the comparison with the old map was made; over every second since 20 December 2026) instead of the median of 15-minute windows.
- Platforms merged into stations; the old pipeline kept platforms.
- A wider access rule.

These will move results slightly. The old code is a reference, not the authority.

### 3.10 What makes the scan fast without changing a result

These are ways of doing the same work with fewer visits to memory. `node checks/compare_with_before.mjs` compares full results with the engine before them.

- **One comparison per boarding.** Each station remembers the last pair that a boarding at this very station added and spread along its footpaths. A later boarding there that this pair beats can add nothing, neither at the station nor at any footpath neighbour: every neighbour holds the spread copy of that pair, or something that beats the copy. About three boardings in four end at this comparison.
- **The newest two pairs sit next to each other.** What a hop needs of a station (the two pairs that leave earliest, and the pair above) lies in one 32-byte record. The full list of pairs is written to, but rarely read, during the scan: a pair that belongs at the end is placed from the record alone.
- **From the place, leaving after today counts as leaving at 24:00.** Every question to the result asks for the earliest arrival when leaving at some moment of today or later. All ways of leaving the place after today's last second answer the same questions, so a station keeps only the one of them that arrives first. This nearly halves the pairs of a "from" calculation. There is no mirror image for "to the place": there the results go by the time of leaving the far end, and tomorrow's departures at every station are needed as the continuation of trips that started today.
- **Hourly values per station** are worked out when `hourly` is first called. The website reads tiles and never calls it.

Tried and taken out again, because the gain was small or the results changed (all in the history of the branch `engine-speed`): placing a pair between the newest and the second from the record alone (about 4% of the search); fewer sampling moments in the tile step; no changes by footpath late on the next day (7 to 15% of the search "to the place", and journeys of many hours lose their connection).

**The page's own form of this step** (`engine/walks.c`, `evaluate_walks`): the same values to the last bit, 3 to 4 times as fast in the page. Up to 128 neighbouring tiles share one axis and one list of stations. `evaluate_tiles` stays in `engine.c` for the native programs and as the yardstick. The page's engine is built from `engine/page_engine.c`; `begin_walks` discards the last search, so walks are handed over before a search. Why and what was measured: `research/walks-and-tiles.md`.

## 4. Data

### 4.1 Sources

| What | Source | Licence | Credit line (draft) |
|---|---|---|---|
| Timetable | gtfs.de, free Germany feed, `https://download.gtfs.de/germany/free/latest.zip` | CC BY 4.0 | Timetable data: DELFI e.V., provided by gtfs.de, CC BY 4.0 |
| Population | Zensus 2022, 100 m grid, `https://www.destatis.de/static/DE/zensus/gitterdaten/Zensus2022_Bevoelkerungszahl.zip` | Data licence Germany, attribution, version 2.0 | Population: Statistische Ämter des Bundes und der Länder, Zensus 2022, dl-de/by-2-0 |
| Walking paths | OpenStreetMap, Germany extract from Geofabrik | ODbL | © OpenStreetMap contributors |
| Map background | OpenFreeMap, style `https://tiles.openfreemap.org/styles/liberty` | free, no key | as shown by the style itself |
| Address search | Photon by komoot, `https://photon.komoot.io/api/` | free for moderate use | Search: Photon by komoot, data © OpenStreetMap contributors |
| Outline of Germany | to choose: official boundary data or OpenStreetMap | check before use | to add |

Confirm the exact credit wording of every source before publishing.

### 4.2 Timetable facts and traps (measured)

- **Version:** `latest-free-20261214`, valid 14 Dec 2026 to 13 Jan 2027.
- **Size:** zip 305 MB; `stop_times.txt` 1.56 GB with 47,385,390 rows; 2,199,859 trips; 698,463 stops, of which 247,597 are parent stations.
- **Files in the zip:** agency, attributions, calendar, calendar_dates, feed_info, routes, stop_times, stops, trips. There is no transfers file, so footpaths between stations must be built.
- **Stop ids** are short codes such as `8km4`. Do not rely on them staying the same between feed versions.
- **Foreign stops** are included. Some trips run for days: clock times up to 90.8 hours occur. Hops leaving at 72:00 or later are dropped (14 hops on the test day).
- **Boarding rules:** `pickup_type` 1 forbids boarding and `drop_off_type` 1 forbids alighting. Both are used.
- **Long-distance trains** are in the feed.
- **The feed thins out towards its end:** 18 operators with more than 50 trips on 15 Dec have none on 12 Jan. Always take the days from the first full week.
- **Unchecked:** whether on-demand buses appear as regular trips.

### 4.3 Dates for the kinds of day

How dates are chosen, for Germany and every other country: section 14.7. In use for Germany: buses and trams of 13, 15 January 2027 and 19, 20 December 2026; trains (with S-Bahn and the buses that replace trains) of 7, 8, 2 and 3 January 2027. One day from Monday to Thursday stands for all four.

**What is short on the train dates** (`prep/check_closures.py`; trains that call, of what is usual; only the larger ones; "not short" means at least four fifths):

| Station | Mon–Thu (7 Jan) | Friday (8 Jan) | Saturday (2 Jan) | Sunday (3 Jan) |
|---|---|---|---|---|
| Gelsenkirchen Hbf | 110 of 225 | 111 of 225 | 77 of 274 | not short |
| Osnabrück Hbf | 247 of 368 | 262 of 368 | not short | not short |
| Oberhausen Hbf | not short | not short | 253 of 347 | not short |
| Karlsruhe Hbf, S-Bahn | not short | not short | 219 of 289 | not short |
| Frankfurt (Main) Süd | not short | not short | 184 of 233 | 181 of 229 |

Also: Düsseldorf–Langenfeld S-Bahn 118 of 151 (Mon–Thu); Kahl, Dettingen and Kleinostheim 53 to 70% on all four; Essen-Altenessen 28 of 120 and the S-Bahn Gelsenkirchen–Essen-Kray Nord without trains (Saturday); Lübeck–Ratzeburg–Mölln without trains (Saturday and Sunday). **Late Friday in Köln is wrong:** the closure of Köln Hbf begins on 8 January at 21:00, so after that hour long-distance and regional trains are missing or diverted there (176 instead of about 213 long-distance trains over the day). Not corrected by hand.

**Why one table for Monday–Thursday (measured):** 99% of Monday's, Wednesday's and Thursday's trips are the same trips as Tuesday's. For Friday it is 96%, for Saturday 16%, for Sunday 15%.

School holidays are not covered by any kind of day. Say so on the site.

### 4.4 One service day (measured, Tuesday 15 Dec 2026)

- 15,844,140 hops in 831,635 trips, between 249,234 stations (parent stations plus stops without a parent).
- The longest single hop takes 15.9 hours. No trip has more than 227 hops.
- Packed for download it is 9.4 MB: trips with the same stop sequence sit next to each other, values are stored as small differences, then deflate. See `starter/prep/build_service_day.py`.
- Saturday has about 10.2 million hops, Sunday about 7.4 million.

### 4.5 Tiles and population (measured)

- **Census:** 82,570,995 residents in 3,088,037 populated 100 m cells. Columns `GITTER_ID_100m;x_mp_100m;y_mp_100m;Einwohner`, coordinates in EPSG:3035.
- **Populated tiles:** 270,233. Germany has roughly 485,000 tiles by area.
- **Tiles of Germany:** all resolution-8 cells whose centre lies inside Germany. Every one of them can be a place.
- **Straight-line reach:** 95.2% of residents live in a tile whose centre is within 640 m of a stop. Counted by 100 m cell it is 97.0%, and the median resident is 178 m from a stop. Real paths will give lower shares.

### 4.6 Walking tables (not built yet)

Needed:

1. For every tile: its access list (station, walking seconds) by the rule in 3.8.
2. For every station: its footpath neighbours within 500 m on real paths.

Notes:

- The old Frankfurt pipeline has a step for walking on OpenStreetMap paths. Start from it.
- The Geofabrik download could not be reached from the cloud machine used for the tests. Nothing about this step is measured.
- the owner's laptop has 40 GB of memory. Work region by region, with an overlap, if the whole country does not fit.
- A sanity check from the Frankfurt area: 641 of 948 tiles have a stop within 640 m in a straight line. The old pipeline found 575 with a stop within 800 m on real paths.
- **Stand-in from `SPEC.md`, section 5:** where real paths for a region are not ready, use the straight-line distance times the detour factor. Keep the same file layout, mark those regions in `manifest.json` and name them in the report. Replace them as the real tables arrive.

## 5. Files the site serves

- **`manifest.json`:** feed version, dates used, file names and sizes.
- **Timetables:** one file per kind of day, with the streams used in the starter.
- **Stations:** coordinates, names, a flag for train stations, days served.
- **Footpaths:** between stations within 500 m on real paths, built in `walking/`. The straight-line footpaths file of `prep/` is a stand-in for checks and is not served.
- **Tiles:** H3 ids, population, access lists. Split by region if large.
- **Engine:** `engine.wasm`.
- **Later:** ranking scores, split by region.

Rules:

- Use plain binary files. The starter wraps its data as base64 text in JSON only because its first home was a Claude artifact.
- No file above 25 MB. The whole site stays far below GitHub's 1 GB limit.
- File names carry a content hash, and `manifest.json` points to the current ones.

## 6. The website

### 6.1 Map

- **Library and source:** MapLibre GL JS with the OpenFreeMap style from 4.1. Its tiles go down to zoom 14.
- **Spare sources** that also answered on 19 Dec 2026: VersaTiles (`tiles.versatiles.org`) and OpenStreetMap's own vector tiles (`vector.openstreetmap.org`, which has a usage policy). Keep the source a single setting.
- **Layer order:** hexagons are semi-transparent and sit underneath the map's labels, so street names stay readable.
- **Level of detail:** never draw more than about 20,000 hexagons at once. Zoomed in, show resolution 8. Zoomed out, show resolutions 7, 6 and 5, each with the population-weighted mean of its children (plain mean where nobody lives).

### 6.2 Finding and selecting a tile

This was the main complaint about the Frankfurt map: it was very hard to tell which tile to pick.

- **Search box:** addresses, streets, places and stops through Photon, in German, results limited to Germany. Wait for a pause in typing, send at most one request per second, and reuse earlier answers. Picking a result moves the map there and marks its tile.
- **Fallback:** search over the site's own station names when Photon does not answer.
- **Tap or click** on the street map selects the tile under the finger.
- **"My location"** button.

Measured: Photon answered "Oberursel Bahnhof" with the station at 50.1990 N, 8.5871 E.

### 6.3 Places view

- **Places list:** name, weight and a remove button for each place, kept in the browser's own storage.
- **Switches:** direction (to the places, from the places) and kind of day.
- **Dayparts editor:** as in the Frankfurt map (`artifacts/map.html` in the old repository).
- **Combining places:** the weighted mean of the travel times, as in the Frankfurt map.
- **Progress:** while calculations run, show which one is running and how many are left. Results stay in memory, so changing weights or dayparts is instant.
- **Several at once:** on laptops, calculations may run side by side in separate workers. On phones, one at a time.

### 6.4 Phone limits (measured on the owner's phone in Chrome)

- One Monday–Thursday calculation takes 19–22 s and 373 MB.
- Friday needs the Friday table plus the daytime part of Saturday's. The estimate is about 500 MB. Test it early.
- Turn each result into tile values and free the rest.

### 6.5 Notices

- Credits are visible on the map.
- A legal notice page and a privacy notice page exist as placeholders for the owner to fill in. The privacy notice names GitHub Pages, the map service and the search service, because the visitor's browser contacts all three. This is not legal advice.
- Both pages must be filled in before the address is passed on to other people. List this in the final report under what only the owner can do.
- No cookies, no analytics, no accounts.

## 7. Publishing and refreshing

- **Hosting:** GitHub Pages, from the repository named in `SPEC.md`, section 5. On the free plan GitHub Pages needs a public repository. Limits: 1 GB per site and about 100 GB of traffic a month.
- **Going public:** the repository is private while the site is being built. Make it public and switch on GitHub Pages only once the checks of step 2 pass locally. From then on everyone can read everything in it, including its history, so look through both first.
- **Large files:** keep the built data files out of the main history. One way is to publish the built site on its own branch and replace that branch on every publish.
- **Refresh rhythm:** the feed covers about a month. Plan a refresh every one to three months and after the mid-December timetable change. Show the timetable week on the site.
- **What a refresh does:** it rebuilds the four timetable files and the station file. It matches the walking tables to the new stations by position and name, not by stop id, and computes walking only for stations that are new or have moved. Then it runs the checks and publishes.

## 8. Acceptance checks

A step is finished when its checks pass and a reviewer who did not do the work has gone through them (`PLAN.md`, section 4). No check waits for the owner.

### Step 1

1. **Regression:** `node checks/engine_regression.mjs` in `starter/` keeps passing for as long as the starter's simplified setup is kept.
2. **Symmetry:** for 1,000 random pairs of stations and all 24 hours, the "from" calculation of the first station and the "to" calculation of the second give the same value.
3. **Independent check:** for 200 random samples of (station, minute), a plain earliest-arrival search gives the same arrival as the profile.
4. **Frankfurt map:** compare with the hourly matrix inside the existing map. `starter/checks/decode_frankfurt_map.py` extracts it: 948 tiles, 24 hours, capped at 90 minutes, timetable of 11 Aug 2026. For pairs under 90 minutes in both:
   - mean difference within ±1.5 minutes,
   - median absolute difference at most 3 minutes,
   - at least 80% within 5 minutes,
   - rank agreement per place at least 0.9 in the median.

   If a target is missed, explain the miss before moving on. Switch the deliberate differences from 3.9 back one at a time, as far as that is possible, and see how much of the difference each one accounts for. The old map used the timetable of August, so part of the difference can come from the timetable change in December. If the August feed is still on the laptop, run the new engine on it as well. If the difference is accounted for, record that in `DECISIONS.md`, carry it into the final report and go on. If part of it stays unexplained, the engine is not trusted yet: keep working on it and do not publish results from it. For orientation, the test of 19 Dec with straight-line walking and the December timetable gave a mean difference of −5.1 minutes, a median absolute difference of 4.0 minutes, 62% within 5 minutes and a rank agreement of 0.84.
5. **Tile shortcut:** the comparison from 3.7.
6. **Speed:** one calculation on the owner's laptop, measured with the test page in an automated browser. It must not be slower than on 19 Dec: about 9 s after the first run. The phone cannot be measured without the owner. The site shows its own timing, as the test page does, so his first visit gives the number. For orientation, the phone needed about twice as long as the laptop on 19 Dec.

### Step 2

- In an automated browser on the laptop, once at laptop size and once at phone size: add three places, both directions, Monday–Thursday. Then one Friday calculation, noting the memory it needs, because a phone has less.
- The search finds "Oberursel Bahnhof" and marks the right tile.
- The file rules from section 5 hold. Credits and notice pages exist.
- After publishing: the public address works in a private browser window. Then send the owner the address. His own try on phone and laptop is welcome at any time, and no step waits for it.

### Step 3

- Time the complete per-tile work for 500 tiles spread over city, suburb and countryside, on the laptop, including writing what section 9 says to keep.
- Write down the hours for all ranked tiles on the weekday, the size of what is kept, the extra hours for Friday, Saturday and Sunday, and the faster ways from section 9 with their price on that day. This goes into the final report. Then start step 4.

### Step 4

- The run can be paused and resumed, and the laptop stays usable while it runs.
- It does not depend on the Claude Code conversation staying open: one command picks it up where it stopped, and one command checks and publishes the result.
- Spot-check 50 tiles against values computed one at a time.

## 9. Ranking (steps 3 and 4)

- **A closure in the data:** Berlin-Lehrte is closed from 2 October 2026 to 11 December 2027. Results between Berlin and the west get better when the line reopens, so a ranking made before then has to be made again.
- **Ranked tiles:** those with residents or with a stop within 800 m. On 19 Dec the count was about 292,000 using straight-line distances, which is slightly too high.
- **Work per tile:** one "from the tile" calculation, turned straight into the results below. The travel times themselves are not kept.
- **What is kept, per tile and hour:** the reach curve. It is the number of residents reachable within each travel-time step: 5-minute steps up to 3 hours, 15-minute steps up to 8 hours, hourly steps up to 24 hours, and the residents who cannot be reached within 24 hours. Next to it, keep the exact sums that the Frankfurt measures need (the gravity sum with a 20-minute half-life, and the sum of residents times travel time), so those measures do not depend on the step width. The step widths are working values.
- **Why the curve:** the measures can then be chosen, added and changed after the run without repeating it. That is why the run does not have to wait for the owner to choose them. Whatever depends only on how many residents are within which travel time can be computed from the curve, for example the residents within any number of minutes, gravity with another half-life, the mean or median travel time, or the time needed to reach a given number of people.
- **Where the curve lives:** on the laptop. It is about 1,800 numbers per tile, so roughly 2 GB before compression for 292,000 tiles. That is an estimate, and step 3 measures it. The site gets only the scores of the measures it shows.
- **Measures shown first,** as in the Frankfurt map: gravity with a 20-minute half-life, population within 30 and within 45 minutes, population-weighted mean travel time. Across all of Germany the mean travel time behaves differently than inside one city. Put a few examples from the 500 tiles into the final report, so the owner can ask for other measures.
- **Where it runs:** on the laptop (`SPEC.md`, section 5). Work in blocks of tiles, so the run can be paused, resumed and, if the owner later decides so, finished somewhere else. Run it at low priority and leave some processor cores free. Start with the tiles where most people live.
- **Rough cost:** one calculation took 3 to 5 seconds natively on the cloud test machine. the owner's laptop needed up to 1.6 times as long as that machine for the same work in the browser. For 292,000 tiles that makes very roughly 400 to 650 hours of one processor core, so several days of background computing on the laptop. None of this is measured, and step 3 replaces it. A Saturday calculation takes about half as long as a weekday one, a Sunday calculation about two-thirds.
- **Faster ways,** to put into the report with their price, and not to start without the owner:
  - **GitHub's hosted build machines.** GitHub's documentation, read on 19 Dec 2026, says they are free for public repositories (`https://docs.github.com/en/billing/concepts/product-billing/github-actions`), with 6 hours per job, 20 jobs at once on the free plan and 256 jobs per workflow run (`https://docs.github.com/en/actions/reference/limits`). Read GitHub's current rules for Actions before proposing this, because a run of this size has to fit them.
  - **A rented machine.** It costs money, so it needs the owner's OK.

## 10. Measurements from 19 December 2026

### One whole-day calculation in the browser (Monday–Thursday, to one station)

| Device | First run | Later runs | Memory |
|---|---|---|---|
| Cloud test machine, Chrome, 2 cores | 6.6–9.8 s | 5.5–7.9 s | 373 MB |
| the owner's laptop, Chrome | 12.1–14.5 s | 8.7–10.2 s | 373 MB |
| the owner's phone, Chrome | 21.5–23.5 s | 18.9–20.7 s | 373 MB |

The download is 17.5 MB (one timetable plus stations). Unpacking takes about 1 second.

### The same calculation natively, on the cloud test machine

| Kind of day | Seconds per calculation |
|---|---|
| Weekday | 3.1–4.7 (mean 3.8) |
| Friday | 2.9 |
| Saturday | 1.8 |
| Sunday | 2.7 |

The browser engine gave the same value as the native one for 98.6% of station-hours. The rest differ because the browser test used the same weekday for yesterday, today and tomorrow.

### How the kinds of day differ from Tuesday

Share of journeys whose travel time changes by more than 10 minutes. Counted: journeys of up to 2 hours from within 30 km of 16 test places, weighted by residents.

| Day | Daytime (6–20 h) | Evening (20–24 h) |
|---|---|---|
| Wednesday | 0.1% | 4% |
| Friday | 0.2% | 8% |
| Saturday | 22% | 14% |
| Sunday | 41% | 16% |

### Check trips

Station to station, straight-line walking, timetable of Tuesday 15 Dec 2026, leaving between 8:00 and 9:00, average wait included.

| From | To | Minutes |
|---|---|---|
| Berlin Hbf | Frankfurt Hbf | 256 |
| Köln Hbf | Frankfurt Hbf | 81 |
| Oberursel Bahnhof | Frankfurt Hbf | 27 |
| München Hbf | Berlin Hbf | 260 |
| Leipzig Hbf | Berlin Hbf | 90 |

### The public test page

The test page of 19 December ran the starter engine on any device and showed the times. `starter/site/` is the same page.

## 11. Speed: what was tried, what to try

- **Tried, no gain:** reading ahead, which means touching the memory of later hops early. Laptop: 8.7 s plain against 9.0 to 9.6 s. Phone: 18.9 s plain against 18.9 to 19.6 s. WebAssembly has no way to fetch memory without waiting for it. The code is still in `engine.c` behind `set_read_ahead` and can be removed.
- **To try:** number trips by their starting time; keep each station's newest profile entries next to its header; run several workers on laptops; natively, use real prefetch instructions.
- **Caution:** the cloud test machine has a very large processor cache and flatters this engine. Judge speed on the laptop and the phone.

### 11.1 All countries always on: the yardstick and the map by regions (23 December 2026)

The yardstick is the feeling of the page when it had Germany alone. In this order: the map is there and moves at once; the area in view is coloured quickly, also after adding a place, switching or moving; nothing stutters. When the far parts are finished matters least.

*The owner's laptop* (Windows, Chrome 159, 12 cores, 32 GB, window 1920 x 945; repeat visits, from Berlin, Mon-Thu; three places are Berlin and two more; seconds; test page `docs/speed-test/all.html`):

| Page | Map | View coloured | Finished | Three places: view | One more place in view | Finished |
|---|---|---|---|---|---|---|
| Germany alone (frozen, 40a7821) | 2.1 | 6.0 | 9.9 | 7.0 | 10.2 | 15.2 |
| All 18 countries, before the faster loading | 5.4 | 14.4 | 21.4 | 15.0 | 21.4 | 41.4 |
| All 18 countries, with it (one run) | 5.5 | 11.8 | 18.6 | 12.6 | 19.5 | 40.9 |

In the runs of the last row the frozen page took 2.1-2.2 / 6.0-6.4 / 9.9-10.2, with three places finished after 15.2 and 18.8.

*The map by regions* (`web/regionmap.js`), measured on a cloud machine with 4 cores and no graphics card, 14 countries, a window of 1366 x 800 and an emulated phone of 390 x 844. These figures must not be compared with the table above; the frozen page takes 3.6 / 7.9 / 14.0 on that machine.

| Places | Map | View coloured | One more place in view | Finished | Highest memory of the page |
|---|---|---|---|---|---|
| Berlin, laptop size, repeat visit | 0.8 | 2.0 | | 2.2 | |
| Three, laptop size, repeat visit | 0.8-0.9 | 2.5-2.8 | 2.5-3.0 | 3.3-3.6 | 1,660-1,720 MB after a minute of jumps across Europe |
| 14, laptop size, repeat visit | 1.1 | 7.0 | 7.4 | 11.3 | 1,246 MB |
| 49, laptop size, repeat visit | 1.2 | 10.8 | 11.1 | 23.5 | 1,764 MB |
| 49, phone size, first visit | | 11 | | 27-30 | 1,315 MB |

*Long lists* (`web/listmap.js`, `web/listwork.js`). Above 12 places (6 on phones) only sums per tile are kept. Values are the same as with every place kept: compared for lists of 14 places and two longer ones, across the border between the two ways, both directions, with places taken out and weights changed, no difference. What is still slow is moving the map with 49 places: 8-10 seconds for a neighbouring area, about 20 for a far one, 0.4 where the tiles are there already. That is computing time, not waiting: in such a move all four cores are busy, about 17 processor seconds with the tiles and 13 with the search. A machine with more cores should be quicker; not tested.

*Tried and taken out again:*
- A heap over the stations of a tile in the engine's hourly mean, so that stations that never matter are not looked at: 2.5 times as fast on made-up data, the same values, but only 0-10 % on real tiles, within the scatter of the runs. Not worth a change to the engine.
- Working ahead on the surroundings and the finer tiles once the view is complete, for 49 places: the next moves still took 8-12 seconds, and the memory rose to 1,705 MB.

Not tested with long lists: other kinds of day and the Deutschlandticket, Firefox, Safari, a real phone, more than 14 countries.

## 12. The old Frankfurt map

- **Where:** the owner's private repository with the old Frankfurt pipeline, file `artifacts/map.html`.
- **State:** the last commit asked for travel times without the 90-minute cap, but that recompute never finished. The committed map still has the cap.
- **Use it for:** the walking step, the dayparts editor, the measures of the ranking.

## 13. Starter code

See `starter/README.md` for the files and commands. Its shortcuts, all to be replaced in step 1:

- straight-line walking instead of real paths;
- station to station instead of tile to tile;
- the "to the place" direction only;
- one weekday table used for yesterday, today and tomorrow;
- data wrapped as base64 text in JSON.

## 14. Neighbouring countries

What was found out before building, for all of Europe: `COUNTRY-RESEARCH.md`. How the data is built: `prep/README.md` and `walking/README.md`, "Neighbouring countries". What the page does: `web/README.md`, same heading.

### 14.1 Structure

Each country is a package with numbers of its own; each pair of neighbours has a small link (same stations, joined trips, walks across the border). The page puts Germany first and the countries in use behind it, each from its own offset on, and a station known to two countries goes by the earlier number. The worker writes the trips of all of them into one timetable table and appends the joined trips; the trips they replace stay in the table but can neither be boarded nor left. The engine is unchanged. With Germany alone the old code runs, with the old files.

- **Site files:** `countries.json` (small, asked for on every visit without the browser's cache; each country's outline is a file of its own, loaded only when a point without a tile lies within that country's bounds, or for kept places when countries are on) and `data/countries/`. `manifest.json` knows nothing of countries, so results and ready-made lists for Germany stay valid.
- **Results** carry the countries in use with the versions of their data and links in their name. A result without a country never passes as one with it, and adding a further country to the site invalidates nothing.
- **Unreadable list, link built for another German timetable, too many trips, a file that does not load:** the page runs with Germany alone and says so.

### 14.2 Sources, licences, ticket

| Country | Timetable | Licence | Kinds of day (Mon–Thu, Fri, Sat, Sun) | D-Ticket view |
|---|---|---|---|---|
| Luxembourg | Administration des transports publics | CC BY 4.0, checked | 13 Jan 2027, 15 Jan 2027, 19 Dec 2026, 20 Dec 2026 | everything second class inside the country (free, checked on guichet.public.lu), trains to and from Germany |
| Netherlands | OVapi | CC0, checked | 13, 15, 16, 17 Jan 2027 | regional trains from Germany as far as Venlo, Arnhem, Hengelo, Enschede |
| Denmark | Rejseplan | CC BY 4.0, read by the owner on the official page on 22 Dec 2026 | 13, 15, 16, 17 Jan 2027 | regional trains from Germany as far as Tønder |

The ticket sections abroad are those named in the tariff conditions of June 2025. Buses across a border follow regional rules that no list covers; they count up to the last stop in Germany.

**None of these dates is a public holiday** in the country concerned (the nearest are Christmas and 1 January). The Luxembourg feed changes its route numbers in January, so its Saturday and Sunday are the December ones Germany also uses. The Dutch feed starts on 21 December, so its weekend is the January one. School holidays are not covered, as in Germany; the Saturday of 19 December 2026 is the first day of them in Luxembourg [own knowledge].

**Rejseplan's conditions** (page read on 22 December 2026; static data also for commercial use): the data must not be changed so that it deviates from the original nor shown so that it can be misread; access may be closed if the servers are overloaded; the API is separate and not covered. So: Danish departure and arrival times stay exactly as published, only duplicate trips across the border are joined or dropped, the credit names Rejseplan and the licence and says that travel times are calculated from the data, and the file is downloaded only for a refresh. The API is not used.

**Residents:** Kontur Population (CC BY 4.0), see `walking/README.md`.

### 14.3 Limits, and the next step

- **Trips:** the engine holds 8,388,608 trips per kind of day (23 bits since 22 December 2026, 20 before; the three bits come from the ride field, and rides of 2 h 16 min or more, about 1,200 a day in Germany, stand in a list beside the table).
- **Stations:** the engine holds 1,048,576 (20 bits, `STATION_LIMIT` in `engine/engine.c`). Germany and the 14 other countries of the site have 550,009, with France and its additional set 685,730. Unlike the trips, the page does not check this number before it switches countries on. A ride still takes 12 bytes. `checks/wide_trips.mjs` shows that no value changed and that a timetable of 2 million trips gives the right ones. All of Europe has roughly 5 million trips a day [estimate]. `package_countries.py` prints how full the engine is with every country on.
- **Stations:** 1,048,576 (20 bits). Germany has 247,000 for 16 million rides; at that rate the limit comes at very roughly two thirds of Europe loaded at once.
- **Memory is what limits a choice now:** Friday takes 0.47 GB in the engine for Germany, 0.57 with the three countries, about 0.87 with four more of the size of the Netherlands.
- **All countries at once do not fit into a browser.** The likely later design is regions plus one shared table of long-distance trips, loading only what the places and the view need (`COUNTRY-RESEARCH.md`, section 10). What helps already: packages with own numbers, links as separate files, result names that list what went in, tiles found by their H3 id.
- **Not built, and what would have to change:** *Time zones:* all countries so far share Germany's clock; `time_zone` is in the index but nothing shifts by it. A country on another clock needs its times shifted to Germany's when the service day is built, and the page has to say whose hours it shows. *Files on several sites:* file names are relative to the page. *More than two sizes of tiles.*
- **Loading a country's timetable only when it is needed (not built; figures of 23 December 2026):**
  - *What it saves* with Germany, the Netherlands, Belgium and Czechia, on a Friday: these are 22.7 million rides, 16.1 of them German. While only Germany is looked at and no place lies abroad, the other three (29%) could wait: about 460 instead of 650 MB in the engine at 30 bytes a ride [estimate]. Once all four are in view it saves nothing. Germany stays in memory in every case, as places and trains abroad are reached through it.
  - *How many countries fit without it:* 1.5 GB hold 52 million rides, so Germany and about 16 countries of the average size of these three [estimate], in one engine on a laptop. Phones hold less; not measured.
  - *What a missing neighbour does to Germany's values:* they are never too short, only sometimes too long, as more trips can only help. Measured on a weekday at Germany's stations, with and without the Netherlands: the mean over the day differs by a minute or more at 0.3 to 1.0% of the stations for Berlin, Munich and Aachen, at 0.7 to 2.0% for Leer, but at 37 to 67% for Emmerich on the border. So a neighbour can wait only while the place is far from it, and even then a few values are off.
  - *When a result has to be calculated again:* when a country is added that it was calculated without (every place, all tiles, because values elsewhere can improve too). Not when a country leaves the view, when the view moves within loaded countries, or for weights and hours. A result's name lists the countries it was calculated with, as it does today.
- **Engines side by side:** each holds the whole timetable, so the page runs fewer when more is loaded: as many as fit into 1.5 GB at 30 bytes a ride (`web/settings.js`: `enginesMegabytes`, `engineBytesPerHop`). That is three for Germany, two with the three countries, one from about seven countries on. Browsers that report more than 8 GB get more (`engineLimitOf` in `web/calculations.js`): 3 GB together at 16 GB, 4.5 GB from 24 GB on (`enginesMegabytesAtMost`), on at most half the cores and at most six, so with every country (50 million rides with Great Britain, 1.16 GB an engine) two on 16 GB and three on 12 cores and 32 GB; Germany alone gets six there. Four were tried with eight places and 19 countries: 10.1 GB for all processes of the browser, against 8.3 GB with three and nearly the same time (47.7 and 44.9 s on 4 cores, one run each). Two engines load at once; the others start when the first place has its colours in view, because five or six loading at once made the first place wait (22 to 26 s instead of 14 on 4 cores, one run each). Measured with every country before Great Britain on 4 cores, middle of three: three places finished 20.0 -> 15.7 s after opening the page, seven places 33.2 -> 22.9, the first place unchanged; the page's processes took 4.4 GB instead of 3.3. Six engines with twelve places took 9.2 to 9.4 GB in one process and finished without an error; whether six pay on 12 cores was not measured. Tests: `checks/engine_limit.mjs`, `trials/tile-step/side_by_side.js`.
- **Countries without a border to Germany** are offered when a chain of links leads to them. Switching one on brings those in between along (Sweden brings Denmark), on the shortest chain; switching one off takes with it those that then hang on nothing. A country that no links lead to at all (Ireland) can be switched on by itself: it has its own trips, and nothing crosses to it.
- **One number per station:** all numbers that links call the same station, also through a third country, become the lowest of them, whatever the order of the links. When two links contradict each other, so that two stations of one country would become one although no single link says so, the later pair stays apart (`countries.stationsKeptApart`). Germany's stations always keep their own numbers, whatever is on: they are the lowest, and two of them are never made one. The ready-made lists rely on this. They also need Germany's own walking tables: `loadTiles` gives them as built; `addCountryTiles` returns a new object in which German tiles near a border have the neighbour's stations as well.

- **Tiles one size larger where nobody lives and nothing stops (not built):** where all seven tiles of a hexagon have no residents and no stop within about 800 m. In Sweden that saves 21% of the tiles, a second size only 1% more. In the finished countries it saves next to nothing: 222 of the Netherlands' 56,651 large tiles, 210 of Denmark's 72,359, none in Luxembourg. So the finished countries need no new files; the size can come for thinly settled countries alone, as an optional third group in `tiles.json`. What it takes: a third group in `walking/` and `package_countries.py`; `joinTiles`, `mergeInTreeOrder`, `buildLevels` and the search for the tile at a point must know a third size; the painting needs a third layer; `newStart` stays as it is, since such a tile never becomes small ones.

**Groups: trains through three countries or more.** Links are pairs, so a train through the Netherlands, Germany and Denmark is joined at each border by itself and would need a change that does not exist. A group is one more file per kind of day for a set of countries. It closes every partial version of such a train and adds the whole one; the page loads it only when all its countries are on. Format, read by `openJoinedTimetable` and packaged from `data/groups/<name>/`:

- `group.json`: `countries` (`["germany", "netherlands", "denmark"]`), `sources` (what a trip can be closed in: countries, links as pairs, smaller groups as lists of three or more: `["germany", ["germany", "netherlands"], ["germany", "netherlands", "belgium"]]`), `built_for` (per country `{"stations", "days"}` as in a link's `built-for.json`, and per link or smaller group, under its countries joined by hyphens in the order it names them, `{"days": {kind: content hash of link-<kind>.bin or group-<kind>.bin}}`). Packaging stops when one of them has changed.
- `group-<kind>.bin`, a container: `closed_source` (u1, position in `sources`) and `closed_trip` (i4, the trip's number in that country's, link's or group's file); then the whole trips in the streams of a link file (`trip_first_station` … `hop_deutschlandticket`, `mismatch_hop`, `mismatch_station`). Station numbers are the country's own, never negative, and three more streams name the country as a position in `countries`: `trip_first_country`, `hop_arrival_country`, `mismatch_country` (u1).
- **A train through four countries** (the European Sleeper: Belgium, the Netherlands, Germany, Czechia) needs the groups of three and one of four that closes the trips of those; otherwise it runs twice when all are on. `checks/countries_chains.mjs` tries this for all sixteen choices.

**Walks across water (23 December 2026).** Two rules, both only for countries other than Germany so far:

- *Walks to stations.* The tile files hold at most 65,535 seconds, and the engine takes that number as a walk of exactly 18.2 hours. `package_countries.py` leaves such entries out; a tile may then have no walk at all, which the engine accepts. Germany's files hold none (longest walk 48,600 s). Walks that join a tile to a path across the sea are corrected in the country's own files (`walking/pack_own_tables.py` on the branches the countries come from).
- *The walk straight from the place to a tile* (`lookForGaps` in `web/worker.js`) does not count when it crosses more than about 500 m without tiles (`widestGapOnFootMetres`). Once per place, the tiles within a day's walk are drawn into a grid of 125 m and rays go out in all directions until they meet no tile for too long. Compared with following 5,868 single lines in Estonia, Finland and Cyprus: none blocked wrongly, 331 (6%) let through that the single line would block, mostly narrow gaps along the coast. Cost: 8 to 33 ms per place. A walk through a country that is switched off counts as crossing water.

**To do with the next writing of Germany's ready-made lists:** apply the second rule inside Germany too (Lake Constance, Müritz, the islands), in `web/worker.js` and in `engine/list_results.c` alike. Until then both places and tiles inside Germany keep the old rule, because the lists were written with it. Results with countries that a browser has kept carry the number of the rule in their name (`WALK_RULE`), so old ones are not used.

**How many countries a device can hold (measured 23 December 2026, `checks/site/capacity_check.js`).** Chromium on a machine with 16 GB; other work was running, so the seconds are rough. "Browser" is the peak of the page's own process over a weekday and a Friday. "Places abroad": one place in every country on, so that a laptop loads their small tiles.

| Countries on besides Germany | Engine, Friday | Browser, laptop | with places abroad | Browser, phone size | with places abroad |
|---|---|---|---|---|---|
| none | 0.45 GB | 1.8 GB | 1.8 GB | 1.8 GB | 1.8 GB |
| Luxembourg, Netherlands, Belgium, Denmark | 0.61 GB | 2.1 GB | 3.6 GB | 2.1 GB | 2.3 GB |
| + Sweden | 0.68 GB | 2.6 GB | 4.9 GB | 2.7 GB | 3.1 GB |
| + Norway | 0.72 GB | 3.1 GB | 4.5 GB | 3.0 GB | 3.8 GB |
| + Finland | 0.77 GB | 3.6 GB | 5.3 GB | 3.4 GB | 4.4 GB |
| + Ireland, Estonia, Latvia | 0.82 GB | 3.9 GB | 6.2 GB | 3.7 GB | 4.7 GB |
| + Cyprus, Iceland (all twelve) | 0.83 GB | 4.1 GB | 6.7 GB | 3.8 GB | 5.0 GB |

- Nothing crashed, up to all twelve. With one place the map was coloured after 9 to 23 s in every step.
- **Tiles fill the memory, not trips:** about 0.85 GB for every million large tiles abroad with one place. The engine grows by less than 0.4 GB for all twelve. Sweden, Norway and Finland alone have two million tiles, so larger tiles for empty land (above) would help most.
- **At the limit** the page asks before it switches on a country that would probably need more than 3 GB (2.4 GB on a phone; 2.6 before, which let France and Sweden alone, 2.5 GB each, pass without a question), with a button to go on anyway (`expectedMegabytes` in `web/countries.js`). These two limits are chosen, not measured: what a real phone or a laptop with 8 GB holds is not known. A browser that reports more than 8 GB is not asked. The estimate is for one place in Germany; places abroad add to it. A link that names countries is asked about in the same way: until the visitor says so, only what was chosen before is on. After "Switch on anyway" the choice is kept and not asked about again. France with one place in Berlin takes 2.46 to 2.56 GB at phone size, 2.59 to 2.62 GB with its additional set; with a second place in Paris 2.8 to 3.0 GB.
- If the browser does close the page while it works, the next start is with Germany alone and says why (tried by `country_check.js`).

### 14.4 Compared with the official planners

**Luxembourg** (planner on mobiliteit.lu, 22 December 2026, for Wednesday 13 January 2027). Ten trips asked. For the two from far inside Germany (Koblenz, Köln) that planner has no answer, and "Perl" was read as another place, so seven count. Six have a connection that agrees to within the walk the planner adds at the ends (0 to 5 minutes): Luxembourg–Trier 07:33–08:23; Saarbrücken–Luxembourg 08:30, 09:30, 10:35; Bitburg–Luxembourg 07:34–09:15; Vianden–Bitburg 10:29–11:07; Echternach–Trier arriving 14:23; Trier–Luxembourg from 16:10 arriving 17:52 against 17:55. The seventh, Esch–Trier at 18:00, is quicker on the map (19:23 against 19:48) because of a three-minute change at Luxembourg. The map also knows German trains the planner does not offer (Trier 14:36 with a change at Igel). The comparison found one wrong train, which led to the rule on trips inside the other country (`prep/README.md`).

**The Netherlands** (planner on 9292.nl, 22 December 2026, for Wednesday 13 January 2027). Eleven trips asked. For Amsterdam–Köln and Coevorden–Emlichheim it has no answer, and "Osnabrück" was read as Aachen, so eight count: Heerlen–Aachen, Aachen–Maastricht, Enschede–Münster, Venlo–Mönchengladbach, Oberhausen–Arnhem, Groningen–Leer, Nijmegen–Kleve and Utrecht–Groningen. The trip compared arrives at the same minute in all eight.

Trains per crossing on Mon–Thu, both directions (German feed / Dutch feed / joined): Herzogenrath 64/64/65, Emmerich 57/56/66, Bad Bentheim 49/50/55, Laarwald 32/32/32, Gronau 74/0/74, Venlo 38/0/38, Nieuweschans 0/32/32. No crossing loses a train on any kind of day. The surplus at Emmerich and Bad Bentheim is the same ICE or night train held twice: the feeds differ by several minutes at some stops inside Germany and by more than the joining accepts, so both versions stay. That offers no connection that does not exist in one of the two feeds.

**The foreign feed inside Germany.** The Dutch feed runs the ICE to Berlin and München through, but leaves out stops far inside Germany (Wittenberge, Ludwigslust) and has points of its own for others (Hamburg, Bremen, Osnabrück). While the joining kept its version whole, 30,982 German tiles got slower from Emmerich, by up to 63 minutes. Since then each feed counts inside its own country and no tile gets slower (`checks/site/country_check.js` looks at this).

**Denmark.** Not compared with a planner: those that know both countries (rejseplanen.dk, bahn.de) refuse automated access. Instead 41 legs of our connections for seven trips (Hamburg–Aarhus, Hamburg–København, Kolding–Flensburg, Niebüll–Esbjerg, København–Odense, Aalborg–Odense, Flensburg–Sønderborg; 13 January 2027) were looked up in the published Danish file by a small script that shares no code with ours: 37 stand there with the same minutes, the other four are trips that only the German feed has in that form (two trains from Hamburg with its own stops, a long-distance bus). This shows that the times are right, not that no better connection is missed. At the border both feeds agree on all trains Niebüll–Tønder (22 on Mon–Thu, both directions). At Padborg the German feed has 13 trains on Mon–Thu and the Danish one 14; 23 stay, because the same EuroCity is held twice where the German version also stops in Flensburg and differs by some minutes. No crossing loses a train on any kind of day. The trips put together are the RailJet Prague–Copenhagen and, at the weekend, two EuroCity trains, all standing 4 to 12 minutes at the border.

**"D-Ticket only" abroad.** A tile's list holds the stations within 800 m, the 3 nearest served beyond and the nearest train station within 10 km; abroad often none of them is served with the ticket. `build_country.sh <country> ticket` finds, with one search from all covered stations at once, the 3 nearest covered ones per kind of day and the nearest covered train station for every tile. Only what the ordinary list lacks is stored, in two files per link (coarse, fine) that the worker loads only for "D-Ticket only": 0.6 and 2.9 MB for the Netherlands, 0.2 and 0.5 MB for Denmark, next to nothing for Luxembourg. From Frankfurt on a Friday 217,000 of 320,000 tiles in the Netherlands and Luxembourg have a value now (25,000 before); the rest is more than 24 hours away, or on an island without a covered station. No straight-line stand-in is used for such islands. In Germany 139 of 537,215 coarse tiles have no covered station in their list on some kind of day (133 on weekdays).
A train station more than 10 km away counts only where the list has no covered station at all. Without this limit 1,100 tiles in the north of Luxembourg were up to 61 minutes faster with the ticket than with "All connections", because there a walk of more than 10 km to a train beats the bus nearby. So the 10 km limit of the ordinary lists costs time in "All connections" there, and probably in thin areas of Germany too. To be looked at when the walking tables are built again.
A German trip that runs through a third country (Zittau to Liberec) counts with the ticket as it does with Germany alone. Until 22 Dec 2026 switching on Denmark took such sections out of the ticket and made 69 tiles near Zittau up to 11 minutes slower. What is left: four tiles beside the crossing at Kruså are up to 5 minutes slower with the ticket when Denmark is on, because the last stop of the Flensburg bus lies in Denmark and no longer counts.

**Bornholm** has no connection: its ferry goes to Ystad in Sweden, and the Danish timetable has no train or bus to Ystad. The Swedish timetable would close that gap.

**Change times.** The map allows 120 s for every change, in Germany and abroad; the German feed has no change times. Luxembourg's feed has (`transfers.txt`): 300 s at 2,684 of its 2,932 stops, other values at 11, and 237 marked as timed changes without a number. All entries are for changing at one stop, none between two stops. We do not use them. Trying 300 s in Luxembourg and 120 s in Germany on nine trips of that Wednesday (a separate small calculation, not the engine; the border drawn roughly) changed the first connection of two: Esch–Trier arrives 19:45 instead of 19:23, as in the planner, and Bitburg–Luxembourg 08:46 instead of 08:43. The Danish feed has change times too: mostly 240 or 120 s at one stop, and also times between stops. `prep/build_change_times.py` keeps every country's values in `data/<country>/built/change-times.bin`, which is not packaged for the site. Using them would need a change time per station in the engine; results for Germany alone would have to stay as they are.

In the Danish feed every platform or roadside pole is a stop of its own without a parent station: 37,235 stops with 22,853 names. As in the Dutch entry, stops of one name are merged within 200 m (400 m for trains); the published times stay as they are.

### 14.5 Change times (background; built on 22 December 2026, the rules in use are in 14.7)

- **The feeds' own values** are kept per country in `change-times.bin`: per pair of stations the smallest and largest value, "timed" without a number as 65535, and the entries for certain lines or trips apart. In Luxembourg 212 of the 237 timed entries hold between two named lines only; those are guaranteed connections and need a rule of their own, not a station value. Its 300 s stand at nearly every stop, bus stops too, so they look like a default of the publisher.
- **Germany's scheme** (starting point): bus or tram to bus or tram at one stop 2 to 3 minutes; underground or suburban rail involved about 4; train to train about 5, at large stations 7 to 8, at the very few largest about 10. The size of a station comes from the data (platforms, kinds of transport, trips a day), checked against minimum change times the railways publish where they can be read. When in doubt slightly too long: the map is meant as an upper limit.
- **No change time** for staying seated, for trains joined into one trip, and for the first boarding after the walk from the door. On a change by foot between two stations walk and change time must not count twice.
- **What the files lack for it:** the kind of transport of each trip is not in the packaged timetable (only in `trip-ids-<kind>.txt` of the build). The scheme needs it as one small stream per trip, and a change class as one byte per station. Both can be added as further streams of the existing containers, but they change the files' content hashes, so they go in together with the engine change.
- **What it costs:** the engine's core, a full recheck, and new ready-made lists (about 550 MB more in the repository's history each time), therefore one regeneration only.

### 14.6 Publishing before the ready-made lists are complete (built 22 December 2026)

- **Packaging** accepts an incomplete set and names in the manifest only what exists. The page calculates a view without a file, with a short note that it takes longer for now. Files made from older data are never shown as current.
- **Order of generation:** first the view a shared link opens by default for every list (from the places, Monday to Thursday, all connections), then the other views. Published in a few parts, not one commit per file, because every publish rebuilds the site.
- **Packing on all cores:** today one process packs all files one after another while most of the machine is idle.
- **Checks that measure time come first:** background generation gives way to them.

### 14.7 Choosing the dates and the change times of a country

For everyone who adds a country or loads a new timetable. Both work the same for all countries.

**Dates**

1. Load the timetable (`prep/load_feed.py`, `prep/prepare_country.py`).
2. Run `python3 -I prep/check_closures.py data/<country>/work/feed.duckdb --holidays <the country's public holidays, comma-separated>`. It compares the trains at every station with what is usual there, for every date, and prints the best dates of each kind of day.
3. For **buses and trams** take a day (Monday to Thursday), a Friday, a Saturday and a Sunday without public or school holidays, near the start of the timetable. If whole routes are missing on it, name a second date to fill them: `<date>+<fill_date>`.
4. For **trains** the same dates if the check shows less than 1% of the train calls missing on them. Otherwise other dates for the trains alone: `<date>/<train_date>` or `<date>+<fill_date>/<train_date>`. School holidays hardly matter for trains, but do for buses; closures hit trains only. With a train date, S-Bahn trains and the buses that stand in for a train follow it too, and nothing of them is filled in from another date: a diverted train never stands beside the normal one.
5. Put the dates into `days` in `countries.json` (Germany: the command in `prep/README.md`). Run the check again with the four train dates at the end. It fails above 1%, and lists the stations that are short; put the larger ones into the notes. Works that last as long as the timetable look like the usual state; the check cannot see them.

The dates of two neighbours need not be the same.

**Change times** (`prep/change_scheme.py` holds the numbers, `prep/set_change_times.py` applies them; `build_country.sh <country> timetable` does it)

A change = the getting-off part of the first vehicle + the boarding part of the second.

| Kind of vehicle | Part | Extra for trains at a large / one of the largest stations |
|---|---|---|
| Bus, tram, ferry, everything else | 1.5 min | |
| Underground, S-Bahn | 2 min | |
| Train | 2.5 min | 1 / 1.5 min |

- So bus to bus takes 3, bus to train 4, train to train 5, at a large station 7, at one of the largest 8 minutes. On foot between two stations: the two parts plus the walk, or plus the extras where they are longer than the walk. Free: staying seated, trains joined into one trip, the first boarding.
- **Large:** at least 8 platforms used by trains and 150 trains on a Monday to Thursday; **largest:** 14 and 500. Counted from the timetable, S-Bahn left out. The script prints both lists: read them. A closure on the train date shows here first.
- **The country's own values** (transfers.txt) rank above the table: `prep/build_change_times.py` reads them, half goes to each part, rounded up to 15 seconds, without an extra. Luxembourg's 5 minutes hold at bus stops too. A value below 60 seconds (some feeds write 0 everywhere) is not used; the script says how many there are. In use below 2 minutes: 128 Danish stops with 1 minute, first of all the tram in Odense, and one bus stop in Luxembourg. Values for certain pairs of lines (guaranteed connections) are not used.
- **To check for a new country:** whether lines called S and a number are S-Bahn there; only then add it to `SUBURBAN_LINE` (Dutch "S48" is an ordinary local train). And whether platforms are given at all: without them no station counts as large.
- **When in doubt** slightly too long is better than too short.

### 14.8 Additional sets: timetables that may not be mixed with a country's others

Built on 23 December 2026 for Paris and Lyon (Licence Mobilités beside ODbL), for any other special licence too. The two are published in separate files and meet only in the visitor's browser.

- **Switch:** `"additional_sets": ["<key>"]` in the country's entry of `countries.json` (repository folder). Take the name out and package again: the set, and nothing else, is off the site. In the page it has no box; it is on whenever its country is.
- **Files:** folder `set-<key>/` in the country's folder. `stations.bin` and `service-day-<kind>.bin` as for a country, with `trip_source` (u8, position in `sources`) for every trip; `walks-coarse.bin` and `walks-split.bin` (`tiles`, `access_offsets`, `access_stations`, `access_seconds`: tile numbers of the country's own files); `footpaths.bin` if there is one; `walks-<country>.bin` if there is one (real walks between its stops and those of the country: streams as in `footpaths.bin`, targets are the country's numbers, each pair once for both ways); `set.json` with sources, licences, notices and the files of the country it was `built_for` (tiles, and `stations` where it has `walks-<country>.bin`). `package_set` in `package_countries.py` checks them and writes the entry under `sets` in the site's index. No tiles, no residents, no link with another country, no ready-made lists.
- **In the page:** `describeCountries` (`web/countries.js`) gives `parts` (countries, with tiles), `sets`, and `feeds` (both: everything with stations and trips). Whoever goes through stations or trips uses `feeds`, whoever goes through tiles uses `parts`. The stations of sets stand behind those of all countries.
- **Not worked out: changes on foot between a set's stops and stops of other countries.** Around Paris and Lyon there are hardly any; a set close to a border would need them.
- **Changes on foot between a set and its country:** the real walks of `walks-<country>.bin`; a pair that is not listed has no walk within the limit. Only without that file the page estimates them: 30 seconds plus 1.2 times the straight line at 4.8 km/h, up to 500 m of path (383 m in a straight line); 0 seconds at the very same point. Not worked out: walks from a set to stops of Germany or of a neighbour of its country.
- **Why these numbers:** measured on 23 December 2026 on the published walks on real paths of all 15 live countries: 652,678 pairs of served stops up to 500 m apart in a straight line; a pair without a published walk counts as longer than 500 m. Real walks have a fixed part: the median detour is 28 seconds at 50 to 100 m and 63 at 300 to 350 m. Against 1.25 without a fixed part: walks that come out too short 29% instead of 48%, by more than 30 seconds 12% instead of 22%; walks given that are really longer than 500 m or not there 13% instead of 15%; on average 16 seconds too long instead of 3 too short; real walks left out 17% instead of 12%. Similar in every country. No rule from the straight line can see a railway or a river in between: only real paths can.
- **Trains in both:** harmless, the two copies run at the same second and stand 0 m apart. A train that a link joins across a border stays whole in the country's file.
- **A set that does not load:** the page goes on without it and says so, with "Try again". The next visit tries again by itself. Names of kept results carry key and version of the set, so nothing is mixed up.

**Checked with a stand-in** (Amsterdam and Utrecht cut out of the Netherlands: 2,371 stops, 28,589 trips on a weekday; `checks/additional_set_standin.py`, never published):

- *Exact:* with the real walks between the stops of the two, the whole country and the country with its set give the same value for every tile and hour: 7 places, both directions; weekday, Saturday and Sunday with the large tiles, weekday with the small tiles: 0 of 1.2 billion values differ. The same with D-Ticket only (weekday, large tiles), but no trip of the stand-in counts for that ticket, so this shows only that a set does not disturb the country. Not run: Friday, and the small tiles on other days.
- *What the straight line changes* (weekday, large tiles): of 1,362 walks by the rule and 1,417 real ones, 1,242 are in both lists: 550 equal, most of them stops that stand in both, 242 shorter and 450 longer by the rule, on average 7 seconds longer. To Amsterdam, Dam 60,089 of the 592,492 tiles change by a minute or more over the day, nearly all of them slower; from there and for the five places outside Utrecht at most 2,408. Utrecht Kanaleneiland is the exception, nearly every tile gets faster: leaving from there up to 24 minutes in the hourly mean at night. That night gain comes from a single walk: Utrecht Centraal to Jaarbeurszijde, on the other side of the railway, takes 334 seconds in reality and 154 by the rule.
- *Memory and seconds* (measured with the first rule for walks, 1.25 without the fixed seconds; Berlin and Utrecht as places, two runs each, cloud machine with 4 cores, a phone's screen but not a phone's speed):

| | Coloured after | Everything done | Engine, weekday / Friday | Browser at most |
|---|---|---|---|---|
| Laptop, whole country | 9 s | 20–22 s | 428 / 501 MB | 2,852–2,885 MB |
| Laptop, country with set | 10 s | 22–23 s | 428 / 501 MB | 2,883–2,952 MB |
| Laptop, set left out | 9–10 s | 21 s | 418 / 487 MB | 2,912–2,939 MB |
| Phone, whole country | 9–11 s | 19–24 s | 428 / 501 MB | 2,121–2,143 MB |
| Phone, country with set | 9 s | 19 s | 428 / 501 MB | 2,055–2,103 MB |
| Phone, set left out | 10 s | 19–22 s | 418 / 487 MB | 2,026–2,041 MB |

So keeping a set apart costs nothing that can be told from the spread of the runs; its trips cost what they would cost in the country's file.

**Checked with the real set** (Paris and Lyon beside France, `claude/country-france` at be96f70, 23 December 2026: 19,381 stops, 164,643 weekday trips; 6.1 MB with the small tiles, 3.9 MB with the large ones; France without a link to Germany):

- *Exact:* `checks/additional_set_whole.py` merges France and the set into one country in Python, for this machine only, with the 2,501 real walks between the two from the set's file. What the page puts together gives the same value for every tile and hour: 7 places, both directions, all four kinds of day, large and small tiles: 0 of 7.4 billion values differ. The same held before for the walks by the rule (France at cf5486c). This checks the joining, not the timetables themselves.
- *Mean minutes over a weekday, with the set and without:* Paris Châtelet to La Défense 21 and 26, to Charles de Gaulle airport 54 and 71, to Meaux 68 and 117; Lyon Bellecour to Part-Dieu 22 and 37, to Vénissieux 28 and 120; Paris Châtelet to Lyon Bellecour 219 and 295.
- *In the browser* (laptop and phone size): one box, both notices, links to databases and licences, dates, the ODbL credit of the walks, each file the page loaded missing or broken.
- *Memory and seconds* (Berlin and Paris as places, two runs each, cloud machine with 4 cores, a phone's screen but not a phone's speed; the merged country measured with France at cf5486c):

| | Coloured after | Everything done | Engine, weekday / Friday | Browser at most |
|---|---|---|---|---|
| Laptop, merged country | 14–16 s | 31–33 s | 587 / 709 MB | 4,045–4,056 MB |
| Laptop, France with set | 15–16 s | 29–30 s | 587 / 709 MB | 4,174–4,209 MB |
| Laptop, set left out | 13–15 s | 26–28 s | 516 / 622 MB | 4,111–4,136 MB |
| Phone, merged country | 11–13 s | 22–24 s | 586 / 709 MB | 3,026–3,060 MB |
| Phone, France with set | 13 s | 22–24 s | 586 / 709 MB | 2,989–3,007 MB |
| Phone, set left out | 11–12 s | 20–21 s | 516 / 622 MB | 2,778–2,872 MB |

The set adds about 70 to 90 MB to the engine. France itself is what weighs: with it the browser takes 3 to 4 GB. No real phone was tried.

### Memory at the end of a search (23 December 2026)

Highest memory of the page's process in WebKit on Linux, treated as a phone, Berlin, Hamburg and Munich as places, start view. Three runs each, middle value; sampled about ten times a second. No real iPhone was tried.

| | Opening | Then "to" | Then Friday |
|---|---|---|---|
| Before | 1,343 MB | 1,599 MB | 1,640 MB |
| Now | 1,229 MB | 1,387 MB | 1,423 MB |

"Before" is taken from the runs of two neighbouring states (4fbfb38a and 1757ce92), five in all. The page without any place takes about 730 MB there.

That was with one point per pixel. An iPhone has three, and then everything is higher (window 447 by 806 points; middle of the runs that went through):

| Three points per pixel | Opening | Then "to" | Then Friday |
|---|---|---|---|
| Before (4, 4 and 3 runs) | 1,538 MB | 1,809 MB | 1,957 MB |
| Now (40, 40 and 14 runs, most with measuring lines) | 1,446 MB | 1,614 MB | 1,634 MB |

Drawing the map with two points instead of three saved 0 to 100 MB in two runs, too little for less sharp writing. So with three places the page stays above 1.5 GB at an iPhone's sharpness; the coarse tiles outside the view are the next thing to look at.

- *A fault of WebKit found on the way:* now and then a search ended with 22 of 47 regions, without any error. `isNow` in `aroundSets` (regionsearch.js) returned false although every value it reads said true: WebKit had gone on with the former value of a variable. The page then never finished. Seen in about every third run on Linux, only in WebKit; the state published until 23 December left 25 regions out in 2 of 6 runs. The variable is now a field of an object, and regions left at the end are asked for in any case: none missing in 20 runs of six searches each.
- *Two or twelve at once:* all tables above are with two packed at once per worker. That made the first colours after a switch later (Chromium, phone size, three places, five rounds each, middle values; WebKit, three points per pixel, page process, three to six runs):

| | Without this work | Two | Twelve |
|---|---|---|---|
| First colours after "from" | 0.88 s | 1.06 s | 0.92 s |
| First colours after "to" | 1.13 s | 1.17 s | 1.12 s |
| View complete after "to" | 15.2 s | 16.1 s | 15.3 s |
| Highest memory, opening | 1,535 MB | 1,410 MB | 1,465 MB |
| Highest memory, then "to" | 1,723 MB | 1,562 MB | 1,615 MB |

So it is twelve: about two thirds of the saving, and no time lost.
- *The raw times in the short form (24 December 2026, web/shorttimes.js):* the helpers hand over the times at the stations as bytes, the same code the packing used before compressing, and the page keeps them so. Every station begins anew, so the page puts the stations of a tile region together without reading them, and packing only compresses. At the moment of the peak the page holds 10 to 20 MB of raw times instead of 100 to 150. **The peak itself fell far less** (WebKit, three points per pixel, three places, 5 runs against 4: opening 1,465 to 1,423 MB, then "to" 1,615 to 1,592 MB, within the scatter): other memory sets it now. First colours and complete view as before (Chromium, phone size, five rounds). Kept searches keep their format, and long lists still use plain numbers.
- *Coarsest tiles:* they have no limit of their own any more (`coarseMegabytes`), on phones and laptops, so those of all countries always fit however many there are. Only the careful way (next paragraph) holds 20 MB of them. Not measured yet with more countries than today.
- *After the browser has ended the page (Safari, iPhones):* `web/startguard.js` stands inline in the head of the published `index.html`, before everything else that runs, in place of the older script there. A page ended while it calculated starts again the careful way (`isCareful` in regionmap.js: one engine, one tile worker, less kept, no quiet loading) with the same places and one sentence. Only if that one is ended too does the visitor go on in `classic/`. A careful visit that calculated to the end leads back to the usual way; ended twice within a week, the page stays careful for 30 days after the last time. A page that loads itself anew (`location.reload()`, the loader of index.html) takes its mark away first and is no closure. Highest memory in WebKit with three places, 447 wide: opening 1,262 to 1,411 MB (3 runs) instead of 1,434 to 1,468 (3), then "to" 1,313 and 1,337 (2) instead of 1,524 to 1,579 (3); three places took 33 to 40 s to finish. The values are the same. Checks: `closed_page_check.js` (a mark as it would be left, Chromium) and `webkit_closed_page_check.py` (the page's process is really ended, storage as in Safari; in Ubuntu also `gir1.2-gtk-3.0`). Not tested: a real iPhone, and whether the careful way is enough there.
- *Which devices get the small limits (web/device.js, one rule for all):* phones however they are held, iPads, and devices that report 4 GB or less. Before, the width of the window decided, so a phone opened sideways got the limits of a laptop, and iPads always did. In WebKit, 447 wide, three places, the laptop's limits take 1,618 to 1,729 MB opening and 1,817 to 1,826 after "to", the phone's 1,454 to 1,488 and 1,519 to 1,565 (3 runs each, with the medium tiles). Check: `device_check.js`, simulated in Chromium; no real iPad or iPhone. Android tablets with more than 4 GB keep the large limits.
- *Medium tiles ahead (loadMedium):* once everything in view is done, the medium tiles of all countries come quietly, nearest first; of regions out of view a small form stays (glimpses, 6 bytes a tile). Slow line (6 Mbit/s, Wi-Fi told, phone size, 60 s of quiet, one run each): a jump to another city shows 50,000 to 71,000 tiles after about 20 ms instead of 8,000 to 22,000; that detail took 1 to 2 s before. A place not fetched yet (Spain) starts as before. Time until the finest tiles are there: 2.1/2.2/6.6/2.9/1.7 s against 2.7/1.7/7.8/2.0/1.9 s, so no clear difference. *Since 25 December 2026 only where the page has measured a slow line (`wantsMedium`, under `slowLineBytesPerSecond`).* On a fast line (50 Mbit/s, one place, a jump to Munich a minute after opening, median of 3 runs) they made nothing quicker: nine tenths of the final colours after 1.39 s with them and 1.16 s without on a laptop, 1.03 and 1.11 s at phone size.
- *Portions and a small memory (25 December 2026):* on a slow line, or while its speed is not known, the regions of the places come first and the rest goes to the workers in portions (trials/places-first, 7d346512). Asking stops early then, and what still waited its turn counted as not seen: the careful way (20 MB) let go of up to 16 parts the view still needed and worked them out again; on a busy machine that took 152 and 165 s instead of about 30. All parts of the view count as seen now (`look`): none let go in 5 runs, 30 to 34 s. The gain on a slow line (1 MB/s) stays, highest memory of the page: laptop with 3 places 1,561 to 1,175 MB, with 12 3,405 to 1,586, phone size with 3 1,294 to 1,003, with 12 unchanged (2 runs each).
- *Standstill (web/standstill.js):* the last safety net: a calculation is open, nothing heard for 8 s and every worker says it is idle, twice: new workers, open work again. trials/standstill/README.md.

- *What made the peak:* at the end of a search all its times were packed at once, 24 copies on their way, and the raw times stayed until the last one was back. Now twelve per worker (see the last paragraph of this section), ordered by the parts of the timetable, and each part goes once everything in it is packed.
- *An engine never shrinks.* London and around (region 30) needs 154 MB on a weekday and 201 MB on a Friday, region 37 78 and 115 MB, nearly all others 20 to 70. A helper above 100 MB is replaced after its region. Ending the worker gives the memory back at once; letting go of the engine alone did not in WebKit.
- *Keeping a search* for later visits waits 1.5 seconds on a phone: before, it fell into the second in which the raw times were not given back yet.
- *What it costs* (Chromium, phone size, three places, one round of four switches): first colours 1.1 instead of 1.0 s, everything done 17.4 instead of 15.8 s.
- *Tried and left out:* one helper instead of two (1,271 and 1,366 MB, but everything done after 26 instead of 16 s); three instead of six searches in memory (about 100 MB less, but going back to the direction before takes 0.7 instead of 0.1 s to the first colours and 6 to 8 s instead of less than one to the end); packed times as Blobs (the memory only moves to the browser's network process).

## Workers that never come, and a calculation that stands still

- *Cause:* the search replaces its helpers when they have grown large or had a rest (8 to 12 times for two places) and loads `regionhelper.js` again each time. The browser tells nothing when that never arrives, and an error can come before the first question. The page then waited for good, without a word.
- *Repair (web/sureworker.js):* every worker says `{ isHere: true }` once its program runs; what is sent to it waits until then. Otherwise it is started again after 8, 15 and 25 s, each time under an address of its own (Chromium lets a second request for the same address wait about 20 s for the first); then the visitor gets "Try again", which keeps places and colours.
- *Last safety net (web/standstill.js):* a calculation is open, nothing heard for 12 s and every worker says three times that it is idle, or nobody has answered anything for 90 s: new workers, and what is open begins again.
- *What counts as idle (web/progress.js):* a worker that has finished no step since the last question and has none open that is younger than 20 s. Whether it answers says nothing: with a list of 49 places the search works for up to a minute in many short steps, and a first version of the net, never published, cut that off on a busy machine.
- *WebKit* takes the program of a worker from its cache when the server allows it: for one place set of the check the server saw no request of a worker at all. There the gap needs a cache that was emptied.
- *Not done:* keeping the helper's program in memory, so that no new helper needs the network. The modules name each other and find their data by their own address; as temporary addresses (Blobs) they would have to be rewritten.
