# The live page on 25 December: "Arrive by" and the list of towns

## "Arrive by" stopped or crashed (repaired)

**What a visitor saw.** With "Arrive by", WebKit (Safari's engine) stopped with "Something went wrong"; in Chromium the whole tab could crash.

**Cause.** The set Paris/Lyon was added twice in a tile worker that began late: messages to a worker that is not there yet are kept, not copied, and the page
added the set to the same index meanwhile. At the stop, region 539 had 17,855 walks instead of 17,836, and the 19 extra ones pointed behind the list of stations.

| State | Test | Result |
|---|---|---|
| b9909d18 | Chromium, usual start: after the steps that stop WebKit, against a fresh browser (Sunday, "Arrive by", 24 hours) | 456 values with three places and 152 with one, two runs each: all identical |
| b9909d18 | Chromium, tile workers late, page opened, map not moved | 16 of 16 fine (1.5 s; laptop and phone) |
| b9909d18 | the same, map moved closer | 3 s: crashed 3 of 3; 1.5 s and 0.7 s: 1 of 1 each; 0.3 s: fine, 1 run |
| b9909d18 | the same with held messages copied (own copy of the page) | fine, 1 run, 545 tiles identical |
| b9909d18 | "Leave at", tile workers late, from Mainz, Paris, Lyon | 545 tiles x 24 hours each identical |
| 4565c6bb | Chromium, 1.5 s late, ten cases with and without moving the map | laptop 10 of 10, 390x844 10 of 10 |
| 4565c6bb | Chromium, 3 s late against usual, "Arrive by", from Mainz and Paris | 545 tiles x 24 hours each identical |
| 4565c6bb | WebKitGTK 2.52.6, the failing steps | Sunday by hand 3 of 3, opened again 2 of 2; Friday 1 of 1 each; 390x844 Sunday 1 of 1 each |
| 4565c6bb | WebKit against Chromium, "Arrive by", three places | 975 values x 24 hours identical, twice |
| 60458757 | Chromium, 1.5 s late, ten cases, laptop | 10 of 10 |

An earlier note said the page before the new design had the same fault. That was wrong: the state tested then already was the new design.

Not tested: real iPhones and Macs, "Arrive by" with a list of places.

## Towns as a list (60458757)

- Towns of their own are called "part of" a neighbour: Offenbach (Frankfurt), Ludwigshafen (Mannheim), Gelsenkirchen (Essen), Neuss (Dusseldorf), Herne (Bochum),
  Neu-Ulm (Ulm), Raunheim (Rüsselsheim). 1,474 of the first 5,752 rows from Mainz say "part of"; real parts of towns are among them, not counted.
- "How many" changes only what is copied, not the list.
- Fine: 390, 1366 and 320 px; copying 10, 50 and all; at 390 px three places with "Arrive by" (averages added up by hand for two towns); two stars and the places are still there after loading the page again.

## The site checks (branch state e9b2e200, page trial/) and the live page by hand (60458757)

14 of 19 runs passed: words phone and laptop, trials 390, printing, towns as a list, newdesign 320 (first, settings), 390 (first, arrive, links, list), 844 (all), 1280 (first, arrive, links).

The other five fail because of the check, not the page, as far as I can see. The three newdesign and trials runs failed again when repeated:

- hear, phone and laptop: the button now lies in a panel under "⋯". By hand on the live page it plays and says the time at both sizes.
- newdesign 1280 list: it waits for an opened setting; on the laptop all settings are open already. By hand the 49 places are there.
- newdesign 320 arrive: it wants more than 50 values in its grid and finds 43; the average does change with "Arrive by".
- trials 1280: a made-up idea of the check looks the same with and without it; the page registers no idea.

**Places hidden at the start on phones.** Stored places, no stored view: a place can lie under the colour key or the settings. 390x844: Mainz (with Kassel, Göttingen),
Munich (with Hamburg). 320x568: at least one place hidden in all three groups tried. The button for all places brings them out. Laptop: none hidden.

## A visitor from before the new design (5d72ba38)

The old page was used by hand, then the live state answered at the same address (Chromium): two saved lists (weights 2, 0.5, 3; one renamed place), three places on the map (one renamed), Sunday, limits.

| Old page | Then the new page | Lists, names, weights, order, points, day | Limits |
|---|---|---|---|
| 67edbf7f, key `travel-times-v1` | laptop | same; both lists open correctly | none set |
| 67edbf7f, key `travel-times-v1` | 390 px wide | same; both lists open correctly | that of one place kept; that of all kept in the same tab |
| 1002500a, key `germany-travel-times-v1` | laptop | same; both lists open correctly | that of all starts at "all" again |

In a new tab the limit of all starts at "all"; the code does so on purpose, in the old page as well.

## Scripts

They need Playwright and a folder with the page at its root (`docs` of a state).

- `same_numbers.cjs <folder> sunday` – the values after the failing steps against a fresh browser
- `late_helper.cjs <folder> <milliseconds>` – values with the tile workers late against a usual start
- `extent.cjs`, `moves.cjs <folder> <milliseconds> [WxH]` – which places, days and moves of the map crash
- `seq2live.py`, `wkvalues.py` – the steps and the values in WebKit or Firefox by WebDriver
- `part.cjs <folder>` – reads the list of towns; `visit.cjs <folder> <folder for pictures>` – three places, stars, loading again
- `hear.cjs <folder> <folder for pictures>` – Hear the map by hand; `cover.cjs <folder>` – places hidden at the start
- `returning.cjs <old folder> <new folder> <key> [WxH]` – the returning visitor (with `swap.js`)
