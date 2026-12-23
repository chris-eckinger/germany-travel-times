# Trips whose calendar ends at New Year

State: 23 December 2026. The map shows days in January. Some calendars in the files end around 31 December although the line runs on, so these trips were missing. They are now shown with their December times, but only where January has no successor, so nothing runs twice.

## Before and after

`calendar_end.py` counts trips that end without a successor. "Missing" are those that are neither a timetable for the holidays nor a line with a new timetable. Each figure: Monday to Thursday / Friday / Saturday / Sunday.

| | Missing before | Missing after | Trips added | Stations |
|---|---|---|---|---|
| Finland | 77 / 42 / 2 / 16 | 16 / 2 / 2 / 13 | 61 / 56 / 15 / 11 | 49,149 to 49,216 |
| Estonia | 4 / 4 / 4 / 3 | 0 / 0 / 0 / 0 | 4 / 4 / 4 / 3 | 9,035, same |
| Latvia (cleared files) | 13 / 11 / 8 / 8 | 9 / 7 / 4 / 4 | 4 / 4 / 4 / 4 | 6,386 to 6,395 |
| Lithuania | 349 / 344 / 132 / 50 | 0 / 0 / 16 / 16 | 366 / 362 / 234 / 65 | 10,972 to 11,276 |

What is still "missing" was looked at and left out on purpose (below). In Lithuania more was added than counted as missing, because Jonava and four lines of Kėdainiai were taken whole. The check of the independent tester (`calendar_end.mjs`, Finland, Monday to Thursday) went from 88 trips without a counterpart to 35. Most of these 35 have a new timetable. Kuusamo 04:30, Kajaani 06:00 and Utajärvi 14:20 to Oulu are in, and so is the stop Hiittinen.

The tester's check still lists two Finferries trips, 09:45 and 10:15: they run in December only. The operator's timetable of January to March has other times, and those are shown.

## Left out on purpose

| Line | Why |
|---|---|
| Finland: airport and station buses of Eskelinen and Rundgren in Lapland | follow flights and trains, a new timetable every month; January was not out |
| Finland: FlixBus Vaasa–Warsaw | FlixBus's other lines run until June in the same file, so this end looks meant; not confirmed by the operator |
| Finland: one extra trip of Savonlinja, one holiday train of VR | only for the holidays |
| Latvia: 3 Valga–Valka | trial across the border, ends with 2026; not decided whether it goes on |
| Latvia: two lines of VTU Valmiera; Lithuania: Vilnius district 108, 110, 118, Ukmergė M 1 | run on in January at other times |

The reason and the page read for every operator stand in `year_end.json`. For many small operators no page speaks of January; there the reason is "no notice of an end found".

## Added for the next update: lines that end before Christmas

The table above looks only at calendars that end from 29 December on. Some end with the autumn term, from 18 December. They are named one by one in `year_end.json` (`"by_name"`), so that they can go as soon as the file has their new timetable. The figures of the table are from before this step.

| Line | Trips carried on |
|---|---|
| Finland: 540A around Rääkkylä | 6 |
| Finland: 82K, 83, 84, 85, 86 around Vehmersalmi and Riistavesi (Kuopio) | 14 |
| Finland: 68UB Hämeenlinna–Uskila–Valkeakoski | 8 |
| Estonia: 6541 and 6291 on Hiiumaa | 2 |
| Latvia: E7 Ikla–Salacgrīva | 4 |

- All but E7 run Monday to Friday. Only for Kuopio a page says that the winter timetable runs until June; for the others no timetable of January was found.
- Finland's file begins on 22 December, so an ordinary week before it cannot be looked at. The calendars themselves say Monday to Friday.
- **Not carried on:** Finland's 400 Rovaniemi–Ylitornio and 730 Ivalo–Näätämö. Both run on in January at about the same times under a line without a number; the December trips would show the same bus twice.

## Added for the next update: lines that run on another weekday only

Our weekday is Thursday 7 January. Some small lines do not run on Thursdays, and a place has no other way out. They take the trips of 11, 12 or 13 January (`"line_days"` in `countries.json`, rules in `prep/line_days.py`, search with `checks/other_days.py`). `merge_sources.py` follows the entries; `prep/select_service_days.py` must not be given them as well.

| Country | Lines | Among them |
|---|---|---|
| Finland | 11 | five ship routes: Haapasaari off Kotka, Nauvo transverse, Houtskär, Tunnhamn and Vänö, Berghamn |
| Estonia | 10 | four ferry routes to Abruka and Vilsandi, bus 11 to Haeska |
| Latvia | 17 | regional buses only |

- **Where a line runs on our day as well**, its trips stay and only those that serve the place are added. A trip of our day that is the same tour goes, so that nothing runs twice: 3 in Finland, 1 in Estonia, 30 in Latvia.
- **Trips on request with fixed times count as scheduled.**
- **Left out:** Pallastunturi. Valga county in Estonia keeps its own December days, so its line 76C (Wednesday only) does not fit the rule.

Checked on the finished days, against the published ones:

- No station loses its last departure or arrival on any kind of day. On Monday to Thursday 341 stations in Finland, 41 in Estonia and 49 in Latvia have service for the first time (lines that end before Christmas included).
- `check_trips.py`: every added trip is in the published file on its date. The trips it does not find are those with mended times or with the ships' check-in.
- `wrong_stations_live.py`: 0 open in all three. In Latvia that mends one ride of line 7699 (Vecarāji to Sārnate, 9.7 km in 2 minutes); times there move by up to five minutes, those at both ends of the line stay.
- Published stations keep their numbers; 226, 8 and 10 new ones stand behind them. `keep_numbers.py` stops if one would move.

**Walks with the missing stops** (`walking/missing_stops.sh`, ten rounds). Residents in tiles 10 minutes or more too slow against another tile plus the way there, for an average place, on the new days:

| | before | after | walks in the files |
|---|---|---|---|
| Finland | 223,000 | 18,000 | 6,562,107 |
| Estonia | 73,000 | 1,200 | 891,130 |
| Latvia | 212,000 | 3,500 | 1,512,576 |

- **One Finnish trip left out**: line 65A of Härmän Liikenne, 08:35, with stops up to 534 km apart in 3 minutes. Every other trip is as before. Three published stops that only it served keep their number, but nothing calls there. `checks/impossible_rides.py` (common branch): none in all three.
- **Ferry stops in Finland** (`walking/harbour_walks.py`): Kivimo, Saverkeit (Houtskari), Högsar, Vartsala (mainland), Kotka and Puutossalmi/Soisalo get real walks to the nearest stops on land, 1.1 to 2.2 km. Nothing to do in Estonia and Latvia.
- **The timetable was built with `prep/` of 84793bc**, plus the repair scripts that came later. With the shared tools of the published state 8d2cfcd platforms are joined into stations in another way: 72 published stations would lose their service.
- **Nothing thinned yet**; that comes at the end for all countries.
- **Run twice.** The first time the step did not get the option for small islands (`--island-component-nodes 10`) and joined some tiles to the paths elsewhere than the tables do. `build.sh` passes it on now. The residents above are lower than in the first run on both sides, because that run also measured with the wrong joining.
- **Every walk of the published build is still there**, and none is longer.
- `walking/check_tables.py`: no problems in all three.
- `walking/check_sea_walks.py` names 175 added walks in Finland, 55 in Estonia and 15 in Latvia. Looked at one by one with the node each tile is joined to: 193 go around a bay on land. At 52 the way from the tile to its path crosses water or a land border: within 500 m, which the packing allows for every walk, or, where it is farther, at the land border.
- `check_against_plain_search.py`: 120 tiles with 803 walks and 120 stations with 302 changes on foot, no difference.

**Against the published state 8d2cfcd:**

- `prep/check_update.py`: nothing to look at in all three.
- `slower_tiles.js`, 19 runs: none slower in Estonia and Latvia. In Finland 4 of 8 runs have 11 to 34 slower tiles, at most 0.5 minutes, around the bus Tampere to Rauma, whose minutes between two stated times are shared out anew.
- `country_check.js`: passed for all three, laptop and phone.

**Still to do:** the links to the neighbours. Those in `country-data/*/link-*` belong to the published files, not to these.

## What stays the same

- **No published trip is gone**, on any kind of day. `check_trips.py` finds every trip of the finished files in the published ones.
- **Station numbers.** Every old station keeps its number, place and name. New stops stand at the end (`keep_numbers.py`).
- **Walks.** A new stop would push older ones out of a tile's list of the nearest. The old ones stay as well (`keep_walks.py`, for the links `keep_link_walks.py`), so no walk is lost.
- Tiles, residents and `border-strip.bin` are unchanged.

## Links

Made again for the new files: `estonia/link-finland`, `latvia/link-estonia`, `lithuania/link-latvia`, and `sweden/link-finland`, which lies in this branch under `country-data/sweden/`. The old links do not fit the new files. **Take the countries and these four links together.** `link-report.txt` is the same as before in all four.

Checked on the published version 8a52ab0 with the join of Finland (f398d01):

- `countries_doubles.py` (four kinds of day), `countries_lost.py` and `countries_changes.mjs`: 0.
- `countries_walks.py`, four pairs: no walk shorter than the straight line.
- `countries_join`: Sweden, Finland, Estonia, Latvia and Lithuania with Germany, identical hop by hop on all four kinds of day.
- `slower_tiles.js`, 12 runs from or to eight places, over the four kinds of day: no tile slower than before.
- `country_check.js` for all four countries, laptop and phone: passed.

Not checked: the added trips of small operators against a timetable of January, because none was found.

## To build again

1. `merge_sources.py ... --without-year-end` into a database of its own, `calendar_end.py` with it and the new files, then `year_end.py`. It stops at an operator that `year_end.json` does not know.
2. `build.sh <country>`. It needs `built/station-ids.txt` of the published build in `data/<country>/` to keep the numbers (kept as `work/published-ids.txt`), `work/walk_before` (a copy of or link to the published `work/walk`) to keep the walks, and the shared tools for the repairs (`prep/repair_built.py`) and for the walks chosen by line (`walking/walks_by_line.sh`, `walking/add_timetable_walks.py`).
3. After `pack`: `walking/keep_earlier_walks.py` and `keep_footpaths.py` with the published files, so that no walk is lost.
4. Join, then `keep_link_walks.py` for each link.
